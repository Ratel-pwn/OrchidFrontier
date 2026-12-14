import * as T from 'three'
import { faceMap, fringeMap } from './faceMap'
import { inkShell } from './outline'

// Keep the engine's skinning, morph, light uniforms, PBR terms, fog and sRGB
// conversion. These ramps operate on linear colors before tone mapping.
const surface = /* glsl */ `
  vec3 eyeDir = normalize(vViewPosition);
  #if NUM_DIR_LIGHTS > 0
    vec3 keyDir = directionalLights[0].direction;
    vec3 keyColor = directionalLights[0].color;
  #else
    vec3 keyDir = vec3(0., .6, .8);
    vec3 keyColor = vec3(0.);
  #endif
  #if NUM_DIR_LIGHTS > 1
    vec3 fillDir = directionalLights[1].direction;
    vec3 fillColor = directionalLights[1].color;
  #else
    vec3 fillDir = vec3(0., 1., 0.);
    vec3 fillColor = vec3(0.);
  #endif
  float gain = clamp(keyColor.r * .56, 0., 1.15);
  float nl = dot(normal, keyDir);
  float nv = saturate(dot(normal, eyeDir));
  float nh = saturate(dot(normal, normalize(eyeDir + keyDir)));
  float back = saturate(dot(normal, fillDir)) * min(1., .41 * fillColor.b);
  float lightBand = gain * (.70 * smoothstep(-.12, .085, nl) + .30 * smoothstep(.0, .85, nl));
  float rim = (1.-smoothstep(.03, .50, nv));
  vec3 warm = vec3(1., .48, .33) * gain * smoothstep(.03,.75,nl);
  vec3 cool = vec3(.31, .46, 1.) * back;
  vec3 edge = rim * (warm + cool);
  vec3 pigment = diffuseColor.rgb;
`

const face = /* glsl */ `
  // Express the actual key in the deformed skin basis. A nod or a turn
  // changes the light relative to the head even when the actor root is still.
  vec3 local = normalize(keyDir * mat3(vRight, cross(vFront, vRight), vFront));
  vec2 p = vRest.xy;
  float head = smoothstep(1513.,1522.,p.y);
  float front = smoothstep(19., 46., vRest.z) * head;
  float turn = degrees(atan(abs(local.x), local.z + .0001));
  float side = -smoothstep(-.12,.12,local.x)*2.+1.;
  vec2 uv = vec2((p.x*side+112.)/224., (p.y-1504.)/160.);
  vec4 d = (texture2D(uFace,uv)-.5)*128.;
  float sd = mix(-17., d.r, saturate(turn/24.));
  sd = mix(sd,d.g,saturate((turn-24.)/31.));
  sd = mix(sd,d.b,saturate((turn-55.)/29.));
  sd = mix(sd,d.a,saturate((turn-84.)/32.));
  sd = mix(sd,45.,saturate((turn-116.)/29.));
  float softness = 2.1 + .55 * fwidth(sd);
  float shadow = smoothstep(-softness,softness,sd);
  vec2 shadowUV = (p + local.xy * vec2(10.,13.) + vec2(112.,-1540.))/vec2(224.,160.);
  float fringe = textureLod(uFringe,shadowUV,1.7).a * smoothstep(1575.,1594.,p.y);
  // A short, tapered shadow under the nose and a reflected point on the tip.
  float tilt = clamp(local.x,-.9,.9);
  vec2 nose = vec2(p.x + 4.2 * tilt,p.y-1562.2-tilt*p.x*.28);
  float noseShade = 1.-smoothstep(.50,1.13,length(nose/vec2(5.2,2.45)));
  // Foreshorten a tapered stroke on the lit plane of the nose. Keep it
  // below the inner corners and tuck it into the silhouette on a turn.
  float h = (p.y-1566.)/13.;
  float noseWidth = 2.10 * (1.-smoothstep(.24,1.,h)) * smoothstep(-.07,.26,h);
  float ridge = abs(p.x-tilt*(4.2-1.75*h)) - noseWidth;
  float aa = .26 + .65*fwidth(p.x);
  float glint = (1.-smoothstep(-aa,aa,ridge))*smoothstep(0.,.25,noseWidth);
  glint *= smoothstep(.1,.68,dot(vFront,eyeDir)) * (1.-shadow*.86);
  // A hairline of warm bounce just below the lower lid.
  float underEye = length(vec2((abs(p.x)-33.)/10.,(p.y-1586.-.14*(abs(p.x)-33.))/.71));
  float bounce = 1.-smoothstep(.32,1.05,underEye);
  vec3 faceTone = mix(vec3(.994,.972,1.01),vec3(.76,.53,.63),shadow);
  faceTone *= mix(vec3(1.),vec3(.89,.79,.78),fringe * (1.-shadow*.5));
  faceTone *= mix(vec3(1.),vec3(.97,.86,.83),noseShade);
  faceTone *= mix(.82,1.,gain);
  float neck = smoothstep(1449.,1517.,p.y)*(1.-head);
  vec3 skinTone = mix(vec3(.66,.49,.62),vec3(1.,.98,1.),lightBand);
  float chinShade = smoothstep(1494.,1502.,p.y+tilt*p.x*.73) * neck;
  skinTone *= mix(vec3(1.),vec3(.86,.70,.78),neck);
  skinTone *= mix(vec3(1.),vec3(.75,.58,.65),chinShade);
  vec3 body = mix(pigment * skinTone, totalDiffuse, .20);
  // Broad, smooth bounce on the cheeks instead of following the eye sockets.
  vec3 cheekNormal = normalize(vec3(p.x*.010, (p.y-1581.)*.0058, .85));
  float plane = dot(cheekNormal,local);
  faceTone *= mix(vec3(.88,.83,.89),vec3(1.,1.,1.),smoothstep(-.25,.88,plane));
  faceTone *= mix(vec3(1.),vec3(.94,.86,.87),smoothstep(50.,84.,abs(p.x)));
  vec3 cheek = pigment * faceTone + (glint * vec3(.125,.152,.117) + bounce*vec3(.115,.062,.042))*gain;
  outgoingLight = mix(body,cheek,front) + edge * .28 + totalSpecular * .16;
`

const hair = /* glsl */ `
  vec3 lavender = mix(vec3(.58,.50,.75),vec3(1.29,1.10,1.34),lightBand);
  #ifdef USE_MAP
    // Colour and occlusion come from the painted model. Keep the fibres
    // subordinate to the lock underneath, even in grazing light.
    pigment=mix(vColor.rgb,pigment*1.55,.37);
  #endif
  vec3 fiber = pigment * (lavender + back * vec3(.073,.089,.16));
  fiber = mix(fiber,totalDiffuse,.12);
  // A broken highlight runs across the crown, with a narrower companion
  // ridge. Strand UVs follow each lock down to the tip.
  #ifdef USE_MAP
    float strand = vMapUv.x;
    float comb = sin(26.*strand + vMapUv.y*7.) + .42*sin(54.*strand);
    float grain = .75 + .25 * comb;
  #else
    float comb = 0.;
    float grain = .65;
  #endif
  float crown = vRest.y - 1658. + .0016*vRest.x*vRest.x - 2.2*comb;
  float sheen = 1.-smoothstep(2.5,9.5,abs(crown));
  float line = 1.-smoothstep(0.,2.3,abs(crown+13.));
  float shine = pow(nh,17.) * gain;
  float gloss = (.034 + .050*sheen + .047*line) * shine * grain;
  gloss += (.033*sheen+.019*line)*lightBand*grain*nv;
  #ifdef USE_MAP
    float bristle = strand+.028*sin(vMapUv.y*8.+vRest.x*.04);
    float breakUp = .5+.5*sin(36.*bristle+vMapUv.y*3.8);
    float flash = smoothstep(.66,.91,breakUp)*(1.-smoothstep(.4,4.7,abs(crown+.4-3.8*comb)));
    gloss += flash*gain*nv*.235;
    fiber *= .93+.073*sin(69.*bristle+vMapUv.y*5.)+.11*breakUp;
  #endif
  fiber += vec3(1.,.79,.92)*gloss;
  fiber *= mix(.78,1.,smoothstep(.04,.35,nv));
  // Use the whole head as a second normal for broad sunset light. This
  // avoids a separate bright rim on every lock and follows head rotation.
  vec3 crownDir = normalize(vRest - vec3(0.,1604.,-9.));
  vec3 radial = mat3(vRight, cross(vFront,vRight), vFront) * crownDir;
  float facing = dot(radial,eyeDir);
  float outer = 1.-smoothstep(-.03,.42,facing);
  float sunset = smoothstep(.18,.65,dot(radial,keyDir)) * gain;
  vec3 bounce = vec3(1.,.46,.31)*sunset + vec3(.17,.19,.49)*back;
  float shape = mix(.66,1.,smoothstep(-.3,.7,dot(radial,keyDir)));
  fiber *= mix(1.,shape,smoothstep(1450.,1520.,vRest.y));
  fiber += bounce * outer * (.14+.32*rim) * smoothstep(1450.,1520.,vRest.y);
  outgoingLight = fiber + edge * .16 + totalSpecular * .14;
`

const textile = /* glsl */ `
  vec3 silk = mix(vec3(.45,.39,.64),vec3(1.10,.98,1.21),lightBand);
  vec3 cloth = mix(pigment * silk, totalDiffuse, .26);
  #ifdef USE_MAP
    cloth = mix(cloth, vColor.rgb*silk,.29);
  #endif
  float lobe = gain*(.024 * pow(nh,9.) + .033 * smoothstep(.925,.982,nh));
  cloth += vec3(.91,.74,1.) * lobe + vec3(.027,.033,.091)*back*back;
  cloth *= mix(.55,1.,smoothstep(.02,.35,nv));
  outgoingLight = cloth + edge * .25 + totalSpecular * .55 + totalEmissiveRadiance*.125;
`

const finishes: Record<string, string> = {
  skin: face,
  hair,
  locks: hair,
  satin: textile,
  chiffon: textile + '\ndiffuseColor.a += rim*.15;',
  brocade: textile,
  // Vertex pigment already contains iris rings, pupil, shading and lid ink.
  ink: 'outgoingLight = pigment * vec3(.97,.915,1.02) * (.91 + .09 * gain);',
  metal: `
    float sparkle = smoothstep(.945,.976,nh) * gain;
    outgoingLight = totalDiffuse * .72 + pigment*.29 + totalSpecular*.69
      + vec3(.62,.50,.46) * sparkle + edge * .37;
  `,
  gem: `
    float sparkle = pow(nh,54.) * gain;
    outgoingLight = pigment*(.44+.72*lightBand+.52*rim) + totalDiffuse*.38
      + totalSpecular*.74 + totalEmissiveRadiance + sparkle + edge*.53;
  `,
  glass: `
    float glaze = smoothstep(.94,.998,nh) + .72 * rim;
    outgoingLight = pigment*.78+edge*.92+glaze*vec3(.81,.78,.95) + totalSpecular*.53;
    diffuseColor.a = .16+.32*rim+.43*glaze;
  `,
}
finishes.ruby = finishes.gem

const basis = 'varying vec3 vRight, vFront;'
const rest = 'varying vec3 vRest;'

// The gallery lamp sits inside the flask. Limit its contribution at the
// fingertips and let it graze the chin, eyelids and near side of the hair.
const reflectedVial = /* glsl */ `
  #if NUM_POINT_LIGHTS > 0
    vec3 toVial = pointLights[0].position + vViewPosition;
    float distSq = max(.0001, dot(toVial,toVial));
    float catchLight = smoothstep(-.16,.85,dot(normal, toVial*inversesqrt(distSq)));
    float pool = (1.-smoothstep(.09,.32,distSq))/(.052+distSq);
    outgoingLight += pointLights[0].color * pool * (.24 + 2.7*catchLight + 2.3*rim);
  #endif
`

export { inkShell }
export function shadeMoling(model: T.Object3D, hd: boolean) {
  const fringe = fringeMap(model)
  const seen = new Set<T.Material>()
  model.traverse((o) => {
    if (!(o instanceof T.SkinnedMesh)) return
    const m = o.material
    if (!(m instanceof T.MeshStandardMaterial)) return
    o.castShadow = m.name !== 'glass' && m.name !== 'chiffon'
    o.frustumCulled = false
    if (seen.has(m)) return
    seen.add(m)
    if (m.map) m.map.anisotropy = 4
    if (m.emissiveMap) m.emissiveMap.anisotropy = 4
    if (m.name === 'glass' || m.name === 'chiffon') m.depthWrite = false
    const finish = finishes[m.name]
    if (!finish) return
    const skin = m.name === 'skin'
    const coords = skin || finish === hair
    m.customProgramCacheKey = () => 'moling-npr-' + m.name
    m.onBeforeCompile = (shader) => {
      if (coords) {
        const varyings = rest + basis + '\n'
        shader.vertexShader =
          varyings +
          shader.vertexShader.replace(
            '#include <skinnormal_vertex>',
            `
          #include <skinnormal_vertex>
          vRest = position * 1000.;
          mat3 frame = normalMatrix * mat3(skinMatrix);
          vRight = normalize(frame[0]);
          vFront = normalize(frame[2]);`,
          )
        shader.fragmentShader = varyings + shader.fragmentShader
      }
      if (skin) {
        shader.uniforms.uFace = { value: faceMap() }
        shader.uniforms.uFringe = { value: fringe }
        shader.fragmentShader = 'uniform sampler2D uFace, uFringe;\n' + shader.fragmentShader
      }
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        surface + finish + (hd && m.name !== 'ink' ? reflectedVial : '') + '\n#include <opaque_fragment>',
      )
    }
  })
  model.userData.molingQuality = hd ? 'gallery' : 'field'
}
