local _ENV = Dora
local Scene = {}
Scene.__index = Scene
local sin, cos, sqrt, rad, deg = math.sin, math.cos, math.sqrt, math.rad, math.deg
local min, max = math.min, math.max
local function lerp(a, b, k)
	return a + (b - a) * k
end
local function clamp(x, a, b)
	return max(a, min(b, x))
end
local names = { "moling", "moyu", "yu" }
local slots = json.decode(Content:load("Assets/Slots.json"))
-- Paired roughness and metallic values. The raw branch restores the GLB values exactly.
local fabrics = {
	hair = { 0.49, 0.025 },
	locks = { 0.44, 0.035 },
	satin = { 0.49, 0.03 },
	brocade = { 0.77, 0.015 },
	chiffon = { 0.85, 0 },
	metal = { 0.38, 0.72 },
	ruby = { 0.31, 0.08 },
	gem = { 0.27, 0.12 },
	skin = { 0.84, 0 },
}
local function model(key)
	local node = assert(Model3D("Assets/" .. key .. ".glb"), key)
	Director.entry:addChild(node)
	return node
end

function Scene.new()
	local self = setmetatable({ people = {}, pool = {}, fx = {}, shoulder = 1, zoom = 0, extension = 1 }, Scene)
	local view = Director.entry
	Director.clearColor = Color(0xffefc5bb)
	View.nearPlaneDistance = 0.055
	View.farPlaneDistance = 480
	self.cam = Camera3D()
	Director:pushCamera(self.cam)
	self.world = model("Frontier")
	self.landmarks = model("Landmarks")
	assert(self.landmarks:play("orbit", true) > 0)
	self.sky = model("Sky")
	assert(view:setEnvironmentMap("Assets/Dusk.png"))
	view:setEnvironmentIntensity(0.62, 0.30, 1)
	view:setFog(Color3(0xebc9d7), 0.011, 9, 0.015, 0, Color3(0xffddbd), 0.12, 0.79)
	local sun = DirectionalLight3D()
	sun.angleX = -46
	sun.angleY = -34
	sun.color = Color3(0xffebdc)
	sun.intensity = 3.15
	sun.castShadow = true
	sun.shadowDistance = 22
	sun.shadowBias = 0.0014
	sun.shadowNormalBias = 0.012
	sun.shadowSoftness = 1.35
	view.shadowMapSize = 2048
	view:addChild(sun)
	local fill = DirectionalLight3D()
	fill.angleX = -28
	fill.angleY = 148
	fill.color = Color3(0xc0ceff)
	fill.intensity = 1.15
	view:addChild(fill)
	local bounce = PointLight3D()
	bounce.range = 4.8
	bounce.color = Color3(0xffeee2)
	view:addChild(bounce)
	self.sun, self.fill, self.bounce = sun, fill, bounce
	return self
end

function Scene:actor(key, raw)
	local a = self.people[key]
	if not a then
		local m = model(key)
		m.updateWhenVisible = true
		-- Keep the authored hair tracks. Adding another solver for these bones
		-- whips the ponytail around when the party moves between beacons.
		a = { m = m, defaults = {} }
		self.people[key] = a
		assert(#slots[key] == m.materialCount, "Unexpected material count: " .. key)
		for i, slot in ipairs(slots[key]) do
			local mat = m:getMaterial(i - 1)
			a.defaults[i] = { mat.roughness, mat.metallic }
		end
	end
	if a.raw ~= raw then
		for i, name in ipairs(slots[key]) do
			local v = (not raw and fabrics[name]) or a.defaults[i]
			local mat = a.m:getMaterial(i - 1)
			mat.roughness, mat.metallic = v[1], v[2]
		end
		a.raw = raw
	end
	a.used = true
	a.m.visible = true
	return a
end

local function animate(a, clip, aim, speed, expression)
	local m = a.m
	if a.clip ~= clip then
		assert(m:play(clip, true, a.clip and 0.16 or 0) > 0, clip)
		a.clip = clip
	end
	if aim ~= a.aim then
		if aim then
			m:playLayer(1, "aim", true, 0.12)
			m:setLayerMask(1, "Chest", true)
		elseif a.aim then
			m:stopLayer(1, 0.16)
		end
		a.aim = aim
	end
	if a.expression ~= expression then
		m:clearMorphWeights()
		if expression then
			m:setMorphWeight(expression, 1)
		end
		a.expression = expression
	end
	if expression == "Speak" then
		local t = (m.elapsed * 1.26) % 1
		local function syllable(at, w)
			return math.exp(-((t - at) / w) ^ 2)
		end
		m:setMorphWeight(
			"Speak",
			min(1, 0.08 + 0.71 * syllable(0.145, 0.091) + 0.89 * syllable(0.41, 0.12) + 0.56 * syllable(0.721, 0.092))
		)
	end
	m.speed = speed
end

-- Reuse transient visuals across frames. Each instance owns its material.
function Scene:effect(key, x, y, z, sx, sy, sz, color)
	local pool = self.pool[key]
	if not pool then
		pool = { n = 0 }
		self.pool[key] = pool
	end
	pool.n = pool.n + 1
	if not pool[pool.n] then
		pool[pool.n] = model(key)
	end
	local m = pool[pool.n]
	m.visible = true
	m.position = Vec3(x, y, z)
	m.scale = Vec3(sx, sy, sz)
	local mat = m:getMaterial(0)
	mat.baseColor = Color(color)
	mat.alphaMode = color < 0xff000000 and 2 or 0
	return m
end

function Scene:ring(p, r, color, y)
	return self:effect("Ring", p.x, y or 0.076, p.z, r, 1, r, color)
end

function Scene:events(list)
	for _, e in ipairs(list) do
		if e.type == "shot" or e.type == "pulse" or e.type == "hit" then
			self.fx[#self.fx + 1] = { e = e, t = 0, duration = e.type == "shot" and 0.105 or 0.42 }
		end
	end
end

local hues =
	{ heal = 0x69ffbe, damage = 0xfdb760, enemy = 0xff4365, shield = 0x82efff, dodge = 0xbfa4ff, warp = 0x75ffef }
function Scene:effects(dt)
	for i = #self.fx, 1, -1 do
		local f = self.fx[i]
		local e, t = f.e, f.t / f.duration
		f.t = f.t + dt
		if t >= 1 then
			table.remove(self.fx, i)
		elseif e.type == "shot" then
			local a, b = e.from, e.to
			local x, y, z = b.x - a.x, b.y - a.y, b.z - a.z
			local line = self:effect(
				"Trace",
				(a.x + b.x) / 2,
				(a.y + b.y) / 2,
				(a.z + b.z) / 2,
				1,
				1,
				sqrt(x * x + y * y + z * z),
				e.ally and 0xff73ffef or 0xffffd48a
			)
			line.angleY = deg(math.atan(x, z))
			line.angleX = -deg(math.atan(y, sqrt(x * x + z * z)))
		elseif e.type == "pulse" then
			self:ring(
				e.at,
				max(0.1, e.radius * (1 - (1 - t) ^ 3)),
				math.floor((1 - t) * 244) * 0x1000000 + hues[e.kind],
				0.13
			)
		else
			local p = e.at
			self:effect(
				"Light",
				p.x,
				p.y + 0.28 * t,
				p.z,
				1 - t,
				2 * (1 - t),
				1 - t,
				e.crit and 0xffff9849 or 0xffd4ffec
			)
		end
	end
end

function Scene:reset()
	self.fx = {}
	self.zoom, self.extension, self.shoulder = 0, 1, 1
	for _, a in pairs(self.people) do
		a.angle = nil
	end
end

-- Sample the orbit both before simulation (input ray) and after it (render).
-- Only the final placement commits camera collision recovery.
function Scene:orbit(s, dt, aim)
	self.zoom = lerp(self.zoom, aim and 1 or 0, 1 - math.exp(-17 * dt))
	self.extension = lerp(self.extension, 1, 1 - math.exp(-12 * dt))
	self.shoulder = lerp(self.shoulder, s.shoulder, 1 - math.exp(-16 * dt))
	local u, v = sin(s.yaw), cos(s.yaw)
	local c, b = cos(s.pitch), sin(s.pitch)
	local d = { x = u * c, y = b, z = -v * c }
	local side, up, back = 0.43 * self.shoulder, 0.09 * self.zoom, 3.28 - 1.93 * self.zoom
	local len = sqrt(side * side + up * up + back * back)
	local offset = { x = (v * side - u * b * up - d.x * back) / len, y = (c * up - b * back) / len, z = (
		u * side
		+ v * b * up
		- d.z * back
	) / len }
	self.fov = 48 - 12 * self.zoom
	self.dir = d
	self.sideX, self.sideZ = v, u
	self.offset, self.len = offset, len
end

function Scene:origin(g, commit)
	local p = g.player
	local target = { x = p.x, y = 1.09 + 0.51 * self.zoom, z = p.z }
	local off, len = self.offset, self.len
	local hit = g.space:ray(target, off, len + 0.14, 0.12)
	local dist = min(self.extension * len, max(0.08, hit - 0.14))
	local t = clamp((dist - 0.7) / 2.45, 0, 1)
	if commit then
		self.extension = dist / len
	end
	return { x = p.x + off.x * dist, y = target.y + off.y * dist + 0.49 * (1 - self.zoom) * (1 - t * t * (3 - 2 * t)), z = p.z
		+ off.z * dist }
end

function Scene:project(p, height, w, h)
	local a, d = self.eye, self.dir
	local x, y, z = p.x - a.x, height - a.y, p.z - a.z
	local depth = x * d.x + y * d.y + z * d.z
	if depth < 0.08 then
		return
	end
	local scale = h / (2 * math.tan(rad(self.fov) / 2) * depth)
	local rx, rz = self.sideX, self.sideZ
	return w / 2 + (x * rx + z * rz) * scale,
		h / 2 - (-x * rz * d.y + y * (rx * -d.z + rz * d.x) + z * rx * d.y) * scale
end

function Scene:team(s, item, dt, main)
	local a = self:actor(names[item.hero + 1], s.raw)
	local m = a.m
	local desired = math.pi - item.yaw
	local delta = desired - (a.angle or desired)
	a.angle = (a.angle or desired) + math.atan(sin(delta), cos(delta)) * (1 - math.exp(-20 * dt))
	m.position = Vec3(item.x, 0.012, item.z)
	m.angleX = lerp(m.angleX, (item.dodge or 0) > 0 and 26 or 0, 1 - math.exp(-17 * dt))
	m.angleY = deg(a.angle)
	local moving = item.speed > 0.35
	local aimed = main and s.aim or false
	local clip = moving and "run" or (aimed and "aim" or "idle")
	animate(a, clip, aimed and moving, moving and clamp(item.speed / 5.7, 0.76, 1.56) or 1, aimed and "Focus" or nil)
	self:effect("Disk", item.x, 0.038, item.z, 0.35, 1, 0.23, 0x45211a32)
end

function Scene:play(s, dt)
	local g = s.game
	local a, d = self:origin(g, true), self.dir
	self.eye = a
	View.fieldOfView = self.fov
	self.cam:lookAt(Vec3(a.x, a.y, a.z), Vec3(a.x + d.x, a.y + d.y, a.z + d.z))
	self.sky.position = Vec3(a.x, 0, a.z)
	self.bounce.position =
		Vec3(g.player.x - 0.9 * self.sideX - 1.3 * d.x, 2.5, g.player.z - 0.9 * self.sideZ - 1.3 * d.z)
	self.bounce.intensity = 6.25
	self:team(s, g.player, dt, true)
	if g.partner.hp > 0 then
		self:team(s, g.partner, dt, false)
	end
	local tutor = self:actor("tutor", s.raw)
	tutor.m.position = Vec3(0, 0.012, 16)
	tutor.m.angleY = 0
	animate(tutor, "idle", false, 1, nil)
	for _, e in ipairs(g.enemies) do
		local k = e.height / 2.2
		local key = e.kind == "guardian" and "guardian" or "warden"
		local pool = self.pool[key] or { n = 0 }
		self.pool[key] = pool
		pool.n = pool.n + 1
		local m = pool[pool.n] or model(key)
		pool[pool.n] = m
		m.visible = true
		m.scale = Vec3(k, k, k)
		m.position = Vec3(e.x, 0.048 + k * (1.12 + 0.074 * sin(g.time * 3.5 + e.id) - e.hit * 0.4), e.z)
		m.angleY = 180 - deg(e.yaw)
		m.angleX = e.windup > 0 and -14 or 5
		if e.windup > 0 then
			local t = e.target
			local r = e.range * (1 - e.windup / e.duration)
			self:ring(t, e.range, 0xffff3554)
			self:effect("Disk", t.x, 0.07, t.z, max(0.01, r), 1, max(0.01, r), 0x80ff2340)
		end
	end
	if g.stage == "valley" or g.stage == "capture" then
		self:ring(s.rules.LOCATIONS.valley, s.rules.CAPTURE_RADIUS, 0xff64ffef)
	end
	for _, f in ipairs(g.fields) do
		self:ring(f, f.radius, 0xff000000 + hues[f.kind])
	end
	local point = s.book.current
	if point then
		local crystal =
			self:effect("Light", point.x, 1.22 + 0.085 * sin(g.time * 2), point.z, 1.65, 3.2, 1.65, 0xffffce74)
		crystal.angleY = deg(g.time)
		self:ring(point, 0.62, 0xfff8da88)
	end
	self:effects(dt)
end

function Scene:portrait(s)
	local home = s.mode == "home"
	local key = s.hero == 0 and "moling-hd" or names[s.hero + 1]
	local a = self:actor(key, s.raw)
	local m = a.m
	self.portraitModel = m
	self.sky.position = Vec3(0, 0, 22)
	self.bounce.position = Vec3(-0.13, 2.04, 23.63)
	self.bounce.intensity = 6.1
	local z = home and 2.14 or s.distance
	local y = home and 1.17 or s.height
	local x = home and -0.47 or 0
	local pitch = home and 0 or s.elevation
	View.fieldOfView = home and 37 or 33
	self.cam:lookAt(Vec3(x, y + sin(pitch) * z, 22 + cos(pitch) * z), Vec3(x, y, 22))
	m.position = Vec3(0, 0.048, 22)
	m.angleY = home and -14 or s.angle
	animate(a, home and "idle" or s.clip, false, 1, not home and s.expression or nil)
	if s.seek then
		m.elapsed = m.duration * s.seek
		s.seek = nil
	end
	if s.freeze and not home then
		m:pause()
	elseif m.paused then
		m:resume()
	end
end

function Scene:render(s, dt)
	local clear = s.mode == "studio" and s.plain
	-- Supersample up to 4K. Keep the UI pass at the panel's native resolution.
	local size = App.bufferSize
	local resolution = (s.mode ~= "play" or s.high) and min(1, max(0.5, size.width / 3840, size.height / 2160)) or 1
	if math.abs(View.scale - resolution) > 0.0001 then
		View.scale = resolution
	end
	self.sun.intensity = clear and 1.22 or 3.15
	self.fill.intensity = clear and 1.55 or 1.15
	self.world.visible = not clear
	self.landmarks.visible = not clear
	self.sky.visible = not clear
	Director.clearColor = Color(clear and 0xff413d55 or 0xffefc5bb)
	for _, p in pairs(self.pool) do
		p.n = 0
	end
	for _, a in pairs(self.people) do
		a.used = false
	end
	if s.mode == "play" then
		self:play(s, dt)
	else
		self:portrait(s)
	end
	for _, a in pairs(self.people) do
		a.m.visible = a.used
		if a.used and s.panel then
			a.m:pause()
		end
		if a.used and s.mode == "play" and not s.panel and a.m.paused then
			a.m:resume()
		end
	end
	for _, p in pairs(self.pool) do
		for i = p.n + 1, #p do
			p[i].visible = false
		end
	end
end

return Scene
