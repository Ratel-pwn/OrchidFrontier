local _ENV = Dora
local Rules = require("OrchidRules")
local Scene = require("OrchidScene")
local Hud = require("OrchidHud")
local Game = {}
Game.__index = Game

local function key(k)
	return Keyboard:isKeyDown(k)
end
local function held(k)
	return Keyboard:isKeyPressed(k)
end
local function axis(a, b)
	return (held(a) and 1 or 0) - (held(b) and 1 or 0)
end
local function clamp(v, a, b)
	return math.min(b, math.max(a, v))
end
local function near(a, b)
	return (a.x - b.x) ^ 2 + (a.z - b.z) ^ 2 < 4.84
end

function Game.new(testDir)
	local self = setmetatable({
		rules = Rules,
		data = json.decode(Content:load("Assets/Data.json")),
		mode = "home",
		yaw = 0,
		pitch = -0.07,
		shoulder = 1,
		raw = false,
		hero = 0,
		clip = "idle",
		angle = 0,
		height = 1.31,
		distance = 1.87,
		elevation = 0,
		gearSlot = 1,
		clock = 0,
		volume = true,
		music = true,
		sensitivity = 1,
		qa = testDir ~= nil,
		high = true,
		path = (testDir or Content.writablePath) .. "/OrchidFrontier-v1.json",
	}, Game)
	self.scene = Scene.new()
	self.ui = Hud.new()
	self:musicState()
	self.hasSave = Content:exist(self.path)
	return self
end

function Game:musicState()
	if self.score then
		Audio:stop(self.score)
		self.score = nil
	end
	if not self.qa and self.music then
		self.score = Audio:play("Assets/Lanterns.wav", true)
	end
end
function Game:sound(id)
	if not self.qa and self.volume then
		Audio:play("Assets/" .. id .. ".wav")
	end
end
function Game:close()
	View.scale = 1
	if self.score then
		Audio:stop(self.score)
		self.score = nil
	end
	if not self.qa then
		Mouse.relativeMode = false
	end
end
function Game:notice(msg)
	self.message = msg
	self.untilTime = self.clock + 3.1
end
function Game:save()
	if not self.game or self.game.stage == "roam" then
		return
	end
	local payload = json.encode({ game = self.game:save(), book = self.book:save() })
	if Content:save(self.path, payload) then
		self.hasSave = true
	else
		self:notice("无法写入巡查进度")
	end
end
function Game:resetView(site)
	self.yaw = self.game.player.viewYaw
	self.pitch = site and self.game.stage == "roam" and Rules.VISTAS[site].pitch or -0.07
	self.shoulder = 1
	self.scene:reset()
end
function Game:start(kind)
	local g = Rules.newGame(self.data.boxes, kind == "roam")
	local book = Rules.newBook(self.data.contracts)
	if kind == "continue" then
		local ok, valid = pcall(function()
			local record = json.decode(Content:load(self.path))
			-- Empty Lua arrays and empty dictionaries have the same representation.
			local collected = record.book.collected
			if type(collected) == "table" and not next(collected) then
				collected[self.data.contracts[1].id] = {}
			end
			return g:load(record.game) and book:load(record.book)
		end)
		if not ok or not valid then
			self:notice("存档无法读取，已保留原文件")
			return
		end
	end
	self.mode, self.panel, self.track, self.hidden = "play", nil, nil, false
	self.game, self.book = g, book
	self.message = nil
	self:resetView()
	self.ignoreClick = true
	self:save()
end

local menus = { map = true, gear = true, squad = true, orders = true, journal = true, guide = true, pause = true }
function Game:action(id, arg)
	local g = self.game
	if id == "new" and self.hasSave then
		self.panel = "confirm"
	elseif id == "restart" or id == "new" or id == "continue" or id == "roam" then
		self:start(id)
	elseif id == "home" then
		self:save()
		self.mode, self.panel, self.game, self.hero, self.hidden, self.message = "home", nil, nil, 0, false, nil
		self.freeze = false
		self.scene:reset()
	elseif id == "studio" then
		self.mode, self.panel, self.angle, self.freeze, self.hidden = "studio", nil, 0, false, false
		self.hero, self.clip, self.expression, self.plain = 0, "idle", nil, true
		self:action("view", 2)
	elseif id == "back" then
		if self.panel then
			self.panel = nil
			self.ignoreClick = true
		elseif self.mode == "play" then
			self.panel = "pause"
			self.hidden = false
		elseif self.mode == "studio" then
			self:action("home")
		end
	elseif menus[id] then
		self.panel = self.panel ~= id and id or nil
		self.hidden = false
		self.ignoreClick = true
	elseif id == "raw" then
		self.raw = not self.raw
	elseif id == "plain" then
		self.plain = not self.plain
	elseif id == "seek" then
		self.seek = arg
		self.freeze = true
	elseif id == "hide" then
		self.hidden = not self.hidden
	elseif id == "freeze" then
		self.freeze = not self.freeze
	elseif id == "hero" then
		if self.mode == "studio" then
			self.hero = arg
			self.expression = nil
		else
			g:switchHero(arg)
			self.panel = nil
			self.ignoreClick = true
		end
	elseif id == "view" then
		local presets = { { 0.92, 3.47 }, { 1.31, 1.87 }, { 1.585, 0.75 } }
		self.height, self.distance, self.elevation = presets[arg][1], presets[arg][2], 0
		self.framing = arg
	elseif id == "angle" then
		self.angle = arg
	elseif id == "clip" then
		self.clip = arg
		self.freeze = false
	elseif id == "face" then
		self.expression = arg ~= "neutral" and arg or nil
	elseif id == "travel" then
		if g:teleport(arg) then
			self:resetView(arg)
			self.track = nil
		end
		self.panel = nil
		self.ignoreClick = true
	elseif id == "track" then
		self.track = arg == "training" and { x = 14, z = 14, name = "训练场" } or Rules.LOCATIONS[arg]
		self.panel = nil
		self.ignoreClick = true
	elseif id == "slot" then
		self.gearSlot = arg
	elseif id == "equip" then
		g:equip(self.gearSlot - 1, arg - 1)
		self:save()
	elseif id == "order" then
		g:order(arg)
		self.panel = nil
		self.ignoreClick = true
	elseif id == "contract" then
		if self.book.active and self.book.active.id == arg then
			self.book:cancel()
		else
			self.book:select(arg)
		end
		self.track = nil
		self:save()
	elseif id == "music" then
		self.music = not self.music
		self:musicState()
	elseif id == "quality" then
		self.high = not self.high
	elseif id == "sound" then
		self.volume = not self.volume
	elseif id == "sensitivity" then
		self.sensitivity = arg
	end
end

local shortcuts = {
	{ "Escape", "back" },
	{ "Tab", "pause" },
	{ "P", "pause" },
	{ "M", "map" },
	{ "B", "gear" },
	{ "V", "orders" },
	{ "C", "squad" },
	{ "J", "journal" },
	{ "F1", "guide" },
}
function Game:input(dt)
	if self.ui.click then
		local a = self.ui.click
		self.ui.click = nil
		if a[1] ~= "seek" then
			self:sound("Bell")
		end
		self:action(a[1], a[2])
	end
	if self.mode == "play" then
		for _, pair in ipairs(shortcuts) do
			if key(pair[1]) then
				self:action(pair[2])
				break
			end
		end
	elseif key("Escape") then
		self:action("back")
	elseif self.mode == "home" then
		if self.panel then
			if key("Return") then
				self:start("new")
			end
		elseif key("Return") then
			self:start(self.hasSave and "continue" or "new")
		elseif key("G") then
			self:action("studio")
		elseif key("F") then
			self:start("roam")
		end
	end
	local play = self.mode == "play" and not self.panel
	if not self.qa and Mouse.relativeMode ~= play then
		Mouse.relativeMode = play
		self.ignoreClick = true
	end
	if not Mouse.leftButtonPressed then
		self.ignoreClick = false
	end
	if self.panel or self.mode == "home" then
		return {}
	end
	for i = 1, 3 do
		if key(tostring(i)) then
			self:action("hero", i - 1)
		end
	end
	if key("T") then
		self:action("raw")
	end
	if key("H") then
		self:action("hide")
	end
	local dx, dy = Mouse.delta.x, Mouse.delta.y
	if self.mode == "studio" then
		if key("Space") then
			self:action("freeze")
		end
		if key("L") then
			self:action("plain")
		end
		if Mouse.leftButtonPressed and not self.ui.hover then
			self.angle = self.angle + 0.39 * dx
			self.elevation = clamp(self.elevation + 0.004 * dy, -1.25, 1.25)
		end
		if Mouse.rightButtonPressed then
			self.height = clamp(self.height + dy * 0.0025, 0.15, 1.91)
		end
		self.distance = clamp(self.distance * math.exp(-Mouse.wheel.y * 0.11), 0.46, 4.9)
		return {}
	end
	if key("X") then
		self.shoulder = -self.shoulder
	end
	self.yaw = self.yaw + dx * 0.00265 * self.sensitivity + axis("Right", "Left") * dt * 2
	self.pitch = clamp(self.pitch - dy * 0.00225 * self.sensitivity + axis("Up", "Down") * dt, -1.19, 1.13)
	local shift = held("LShift") or held("RShift")
	if shift and not self.shift then
		self.shift = self.clock
	end
	local tapped = self.shift and not shift and self.clock - self.shift < 0.185
	if not shift then
		self.shift = nil
	end
	return {
		forward = axis("W", "S"),
		right = axis("D", "A"),
		aim = Mouse.rightButtonPressed,
		fire = Mouse.leftButtonPressed and not self.ignoreClick,
		sprint = shift,
		dodge = key("Space") or tapped,
		reload = key("R"),
		e = key("E"),
		q = key("Q"),
		interact = key("F"),
	}
end

function Game:goal()
	local g, b = self.game, self.book
	if g.training.phase ~= "idle" then
		return g.objective
	end
	if self.track then
		return { x = self.track.x, z = self.track.z, title = self.track.name, detail = "抵达后恢复任务追踪" }
	end
	if b.current then
		return { x = b.current.x, z = b.current.z, title = b.active.title, detail = "勘察 · " .. b.current.name }
	end
	return g.objective
end

function Game:simulate(dt, input)
	local g, b = self.game, self.book
	if input.interact and g.prompt == "" and g.training.phase == "idle" and b:near(g.player) then
		self:notice(b:collect(g.player))
		input.interact = false
		self:sound("Bell")
		self:save()
	end
	self.aim = input.aim or input.fire
	self.scene:orbit(self, dt, input.aim)
	input.yaw = self.yaw
	input.origin = function(p)
		return self.scene:origin(g, false)
	end
	input.direction = self.scene.dir
	g:update(dt, input)
	if self.track and near(g.player, self.track) then
		self.track = nil
	end
	for _, e in ipairs(g.events) do
		if e.type == "notice" then
			self:notice(e.text)
		elseif e.type == "save" then
			self:save()
		elseif e.type == "respawn" then
			self:resetView()
		elseif e.type == "shot" and not e.ally then
			self:sound("Flash")
		elseif e.type == "hurt" then
			self:sound("Impact")
		elseif e.type == "reward" then
			self:sound("Bell")
			self.panel = "reward"
		elseif e.type == "pulse" and e.kind ~= "enemy" then
			self:sound("Pulse")
		end
	end
	self.scene:events(g.events)
	g.events = {}
end

function Game:step(dt, scripted)
	self.clock = self.clock + dt
	local input = scripted or self:input(dt)
	if self.mode == "play" and not self.panel then
		self:simulate(dt, input)
	end
	self.scene:render(self, self.panel and 0 or dt)
	self.ui:paint(self)
end
return Game
