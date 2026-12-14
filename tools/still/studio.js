import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.01,12)
const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
const div=document.getElementById('stage')
div.append(renderer.domElement)
const controls=new OrbitControls(cam,renderer.domElement)
controls.minZoom=.6;controls.maxZoom=9
controls.addEventListener('change',draw)
const state={key:new T.Vector3(-.46,.67,.76).normalize(),clay:false}
const objects=[],textures=new Map()
function shade(m,idx){
 const hair=['hair','locks'].includes(m.name)
 const metal=m.name==='metal',skin=m.name==='skin',flat=['ink','light'].includes(m.name)
 const gem=['gem','ruby','glass'].includes(m.name),silk=m.name==='chiffon'
 const mat=new T.ShaderMaterial({
 side:m.name==='glass'?T.FrontSide:T.DoubleSide,transparent:silk||m.name==='glass',depthWrite:!silk&&m.name!=='glass',
 vertexColors:true,
 uniforms:{map:{value:m.map},sun:{value:state.key},clay:{value:state.clay}},
 defines:{CHIFFON:+silk,STUDY:1,HAS_MAP:+!!m.map,HAIR:+hair,METAL:+metal,SKIN:+skin,FLAT:+flat,GEM:+gem,GLASS:+(m.name==='glass'),BROCADE:+(m.name==='brocade')},
 vertexShader:`varying vec3 vn,vc; varying vec2 vt;
 void main(){vn=normalMatrix*normal; vc=color.rgb;vt=uv;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
 fragmentShader:`varying vec3 vn,vc;varying vec2 vt;
 uniform sampler2D map;uniform vec3 sun;uniform bool clay;
 void main(){
 vec3 n=normalize(vn); if(!gl_FrontFacing)n=-n;
 float l=dot(n,sun),rim=pow(1.-abs(n.z),3.);
 vec3 h=normalize(sun+vec3(0,0,1));float s=max(0.,dot(n,h));
 vec3 c=vc;
 #if HAS_MAP
 vec3 woven=texture2D(map,vt).rgb;
 #if HAIR
 #if STUDY
 c*=mix(vec3(1.),woven*1.62,.30);
 #else
 c*=mix(vec3(.57),woven,.75)*1.28;
 #endif
 #else
 c*=woven*1.32;
 #endif
 #endif
 vec3 cool=vec3(.64,.58,.73),warm=vec3(1.13,1.03,.99);
 float q=smoothstep(-.08,.13,l)*.49+.51*clamp(l*.69+.42,0.,1.);
 float alpha=1.;
 if(clay){
 c=vec3(.58,.504,.484)*(.36+.68*max(l,0.))+.084*pow(s,20.)+.048*rim;
 }else{
 #if SKIN
 c*=mix(vec3(.71,.51,.61),vec3(1.035,.99,.995),.23*smoothstep(-.24,.06,l)+.77*smoothstep(-.56,.58,l));
 c+=vec3(.066,.032,.017)*pow(s,57.);
 #elif HAIR
 #if STUDY
 c*=mix(vec3(.57,.52,.70),vec3(1.17,1.07,1.15),.5*smoothstep(-.25,.06,l)+.50*max(l,0.));
 float fibre=sin(73.*vt.x+sin(vt.y*10.))*sin(37.*vt.x+vt.y*3.);
 float edge=pow(clamp(dot(n,normalize(vec3(-1.,.39,-.03))),0.,1.),3.);
 float streak=.5+.5*sin(19.*vt.x+1.9*sin(5.*vt.y));
 float gloss=pow(max(0.,1.-abs(n.y-.31-.104*streak)),8.);
 c*=1.+.063*fibre;
 c+=vec3(.26,.17,.24)*gloss*(.13+.47*streak+.2*fibre)*max(.15,q);
 c+=vec3(1.,.68,.82)*(.38*edge+.018*max(fibre,0.));
 c+=vec3(.56,.42,.60)*(.12*rim+.013*pow(s,18.));
 #else
 c*=mix(cool,warm,q);
 float band=pow(max(0.,1.-abs(n.y-.35-.042*sin(vt.x*24.))),18.);
 c+=vec3(.241,.215,.30)*(band*.56+.49*pow(s,12.)+.15*rim);
 #endif
 #elif CHIFFON
 c*=mix(vec3(.62,.53,.79),vec3(1.08,1.01,1.10),q); alpha=.59+.23*rim;
 #elif METAL
 float glint=smoothstep(.79,.85,n.y)*.6+.61*pow(s,36.)+.31*pow(max(0.,-n.x),11.);
 c*=mix(vec3(.27,.21,.32),vec3(1.24,1.09,1.06),q);
 c+=vec3(.54,.42,.35)*glint;
 #elif GEM
 c*=.74+.42*q;
 c+=vec3(.94,.9,1.)*(pow(s,63.)+.28*rim);
 #if GLASS
 float shine=pow(max(0.,1.-abs(n.y-.34)),12.)*.66+pow(max(0.,1.-abs(n.x+.48)),15.)*smoothstep(-.23,.4,n.y);
 c+=vec3(.81,.78,.94)*shine;
 alpha=.21+.52*rim+.27*shine;
 #endif
 #elif FLAT
 c*=1.;
 #else
 #if BROCADE
 c*=mix(vec3(.52,.43,.71),warm,.42*smoothstep(-.09,.15,l)+.58*clamp(.28+.81*l,0.,1.));
 c+=vec3(.061,.036,.083)*pow(s,19.)+vec3(.034,.019,.037)*rim;
 #else
 c*=mix(cool,warm,q); c+=vec3(.061,.046,.084)*pow(s,21.);
 #endif
 #endif
 c+=vec3(.36,.21,.14)*smoothstep(.21,1.,dot(n,normalize(vec3(-.7,.54,-.7))))*rim;
 }
 gl_FragColor=vec4(c,alpha);
 #include <colorspace_fragment>
 }`})
 mat.name=m.name
 return mat
}
function draw(){if(objects.length)renderer.render(scene,cam)}
function size(){
 let w=div.clientWidth,h=div.clientHeight
 renderer.setPixelRatio(Math.min(2,devicePixelRatio))
 renderer.setSize(w,h)
 cam.right=cam.top*w/h;cam.left=-cam.right
 cam.updateProjectionMatrix();draw()
}
new ResizeObserver(size).observe(div)
async function load(bytes,idx){
 const b=atob(bytes),array=new Uint8Array(b.length)
 for(let j=0;j<b.length;j++)array[j]=b.charCodeAt(j)
 const stream=new Blob([array]).stream().pipeThrough(new DecompressionStream('gzip'))
 const gltf=await new GLTFLoader().parseAsync(await new Response(stream).arrayBuffer(),'')
 const o=gltf.scene
 o.traverse(n=>{
    if(!n.isMesh)return
    if(n.isSkinnedMesh){
      // Freeze the bind pose without the separately weighted hand flask and closed lids.
      let a=n.geometry.attributes,ii=n.geometry.index.array,t=[]
      const hidden=n.skeleton.bones.map(v=>v.name==='Vial'||v.name.startsWith('Lid'))
      for(let i=0;i<ii.length;i+=3)if(!hidden[a.skinIndex.getX(ii[i])])t.push(ii[i],ii[i+1],ii[i+2])
      n.geometry.setIndex(t)
    }
    if(!textures.has(n.material))textures.set(n.material,shade(n.material,idx))
    n.material=textures.get(n.material)
 })
 const outlines=[]
 o.traverse(n=>{
   if(!n.isMesh||!['hair','locks','skin','satin','brocade'].includes(n.material.name))return
   const skin=n.material.name==='skin'
   const mat=new T.ShaderMaterial({side:T.BackSide,
    vertexShader:`void main(){vec3 norm=normalMatrix*normal;vec4 pos=modelViewMatrix*vec4(position,1.);
     pos.xy+=norm.xy*${skin?'.0007':'.000245'};pos.z-=.00094;
     gl_Position=projectionMatrix*pos;}`,
    fragmentShader:`void main(){gl_FragColor=vec4(${skin?'0.536,.268,.29':'0.395,.272,.419'},1.);}`})
   const line=new T.Mesh(n.geometry,mat)
   line.name=n.name+'_Edge'
   outlines.push([n,line])
 })
 for(const [n,line] of outlines)n.add(line)
 objects[idx]=o;scene.add(o);o.visible=idx===0
}
function look(key='portrait',angle=0,idx=0,clay=false,centerX=0,centerZ=0,elevation=0){
 objects.forEach((o,i)=>o.visible=i===idx)
 textures.forEach(m=>m.uniforms.clay.value=clay)
 objects[idx].traverse(n=>{if(n.name.endsWith("_Edge"))n.visible=!clay})
 let [y,h]=Array.isArray(key)?key:CONFIG.views[key]
 const a=angle*Math.PI/180
 cam.zoom=1;cam.top=h/2000;cam.bottom=-cam.top
 controls.target.set(centerX*.001,y/1000,centerZ*.001)
 const tilt=elevation*Math.PI/180
 cam.position.copy(controls.target).add(new T.Vector3(Math.sin(a)*4*Math.cos(tilt),Math.sin(tilt)*4,Math.cos(a)*4*Math.cos(tilt)))
 cam.lookAt(controls.target)
 controls.update();size()
}
window.ready=(async()=>{
 await load(MODELS[0],0)
 if(MODELS[1])await load(MODELS[1],1)
 window.look=look
 window.mask=(isolated,plain=false,idx=0)=>{
  objects[idx].traverse(n=>{if(n.isMesh&&!n.name.endsWith("_Edge"))n.visible=!isolated||(plain?/^01_/:/^(01|02|04)_/).test(n.name)})
  draw()
 }
 window.selectParts=(idx,pattern)=>{
   objects[idx].traverse(n=>{if(n.isMesh&&!n.name.endsWith('_Edge'))n.visible=pattern.test(n.name)})
   draw()
 }
 window.tuck=(idx,tucked)=>{
    objects[idx].traverse(n=>{if(n.isMesh&&!n.name.endsWith('_Edge')&&/^(06|07|08|09|10|11)_/.test(n.name))n.visible=!tucked})
    draw()
 }
 window.relief=v=>{state.key.set(v,.65,.7).normalize();draw()}
 look()
})()
