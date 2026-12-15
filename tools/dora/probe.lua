-- Isolated standalone test entry. Never copy into the playable project.
local _ENV = Dora
local root = Content.assetPath
Content:insertSearchPath(1, [[PROJECT_PATH]])
local report = { token = "RUN_TOKEN", version = App.version, images = {}, stages = {} }
local function log(message)
	report.status = message
	Content:save(root .. "/result.json", json.encode(report))
end
local function distance(a, b)
	return math.sqrt((a.x - b.x) ^ 2 + (a.z - b.z) ^ 2)
end
thread(function()
	local ok, err = xpcall(function()
		log("boot")
		local s = require("OrchidGame").new(root)
		local function show(name)
			for i = 1, 5 do
				s:step(1 / 60, {})
				sleep(0.02)
			end
			assert(Director.entry.stats.drawCalls > 10)
			log(name)
			App:saveScreenshot(root .. "/" .. name)
			report.images[#report.images + 1] = name
			sleep(0.12)
		end
		s.hasSave = false
		show("title")
		sleep(0.45)
		s:action("studio")
		s:action("view", 3)
		s:action("face", "Smile")
		s:step(0.016, {})
		local m = s.scene.portraitModel
		assert(m:getMorphWeight("Smile") > 0.95, "Smile morph not applied")
		assert(m.materialCount == 12 and m.animationCount == 4)
		s:action("seek", 0.125)
		s:action("hide")
		show("portrait")
		assert(m.paused and math.abs(m:getMaterial(2).roughness - 0.49) < 0.001)
		local elapsed = m.elapsed
		assert(math.abs(elapsed / m.duration - 0.125) < 0.001, "check animation seek")
		s:action("raw")
		show("original")
		assert(math.abs(m:getMaterial(2).roughness - 0.64) < 0.001 and m.elapsed == elapsed)
		s:action("raw")
		s:action("hide")
		s:action("view", 2)
		s:action("clip", "inspect")
		show("studio")
		for i = 1, 2 do
			s:action("hero", i)
			s:action("clip", "run")
			s:step(0.016, {})
			assert(s.scene.portraitModel.playing)
		end
		s:action("home")
		s:action("roam")
		local input = s:input(0.016)
		assert(type(input.forward) == "number")
		for _, id in ipairs({ "market", "valley", "ruins", "academy" }) do
			s:action("travel", id)
			assert(distance(s.game.player, s.rules.VISTAS[id]) < 0.01)
			show(id)
		end
		for _, page in ipairs({ "map", "squad", "journal", "orders", "gear", "guide", "pause" }) do
			s:action(page)
			show(page)
		end
		s:action("back")
		s:action("hero", 1)
		s:step(0.02, { q = true })
		assert(#s.game.fields == 1)
		for i = 1, 94 do
			s:simulate(0.1, {})
		end
		assert(#s.game.fields == 0, "expired field")
		s:action("restart")
		s:action("contract", s.data.contracts[1].id)
		s:action("home")
		s:action("continue")
		assert(s.game and s.book.active, "empty journal save")
		local id = s.book.active.id
		assert(s.book:collect(s.book.current))
		s:action("home")
		s:action("continue")
		assert(s.book:progress(id) == 1, "journal progress")
		s:action("contract", id)
		s:action("equip", 2)
		assert(s.game.gear[1] == 1)
		s:action("equip", 1)
		s:action("order", "hold")
		assert(s.game.partner.order == "hold")
		s:action("order", "follow")
		s:action("restart")
		local g = s.game
		local p = g.player
		local step = 1 / 30
		local function tick(input)
			s:simulate(step, input)
			if s.message and string.find(s.message, "重整") then
				error("unexpected respawn")
			end
			-- Advance transient animation time even on fast-forwarded frames.
			s.scene:effects(step)
			for _, pool in pairs(s.scene.pool) do
				pool.n = 0
			end
		end
		local function stage(name)
			assert(g.stage == name, "expected " .. name .. ", got " .. g.stage)
			report.stages[#report.stages + 1] = name
			log(name)
		end
		local function walk(x, z)
			for i = 1, 500 do
				if (x - p.x) ^ 2 + (z - p.z) ^ 2 < 0.32 ^ 2 then
					return
				end
				s.yaw = math.atan(x - p.x, p.z - z)
				s.pitch = -0.07
				tick({ forward = 1, sprint = true })
			end
			error("Blocked route " .. x .. "," .. z)
		end
		local function face(target, y)
			local r = distance(p, target)
			s.yaw = math.atan(target.x - p.x, p.z - target.z) - math.asin(math.min(0.95, 0.43 / math.max(0.01, r)))
			s.pitch = math.atan(y - (1.09 + 0.60 * s.scene.zoom), math.max(0.15, r))
		end
		local function fight(untilStage)
			for i = 1, 1800 do
				if g.stage == untilStage then
					break
				end
				local nearest, dist = nil, math.huge
				for _, e in ipairs(g.enemies) do
					local d = distance(p, e)
					if d < dist then
						nearest, dist = e, d
					end
				end
				local input = {}
				if nearest then
					local boss = nearest.kind == "guardian"
					face(nearest, boss and 2.8 or 1.35)
					input = { fire = true, e = p.eCd == 0 and dist < 20, q = p.qCd == 0 and dist < 14 }
					if boss and nearest.windup > 0 and nearest.windup < 0.24 and p.dodgeCd == 0 then
						input.dodge = true
						input.right = nearest.x > p.x and 1 or -1
					end
				end
				tick(input)
				if i % 50 == 0 then
					sleep(0.001)
				end
				if nearest and nearest.kind == "guardian" and nearest.windup > 0 and not report.warning then
					report.warning = true
					s.scene:render(s, step)
					s.ui:paint(s)
					sleep(0.09)
					App:saveScreenshot(root .. "/boss")
					report.images[#report.images + 1] = "boss"
					sleep(0.14)
				end
			end
			stage(untilStage)
		end
		report.boxes = #s.data.boxes
		stage("intro")
		show("field")
		local deltas = {}
		local previous = App.runningTime
		for i = 1, 100 do
			s:step(1 / 60, { forward = 1, sprint = true })
			coroutine.yield(false)
			local now = App.runningTime
			if i > 10 then
				deltas[#deltas + 1] = now - previous
			end
			previous = now
		end
		table.sort(deltas)
		report.run = {
			medianMs = deltas[45] * 1000,
			p95Ms = deltas[86] * 1000,
			calls = Director.entry.stats.drawCalls,
			width = App.bufferSize.width,
			height = App.bufferSize.height,
		}
		assert(p.z < 12)
		s:action("restart")
		g, p = s.game, s.game.player
		local heading = p.yaw
		s.yaw = math.pi
		show("orbit")
		assert(p.yaw == heading and math.abs(p.viewYaw - math.pi) < 0.01)
		s.yaw = 0
		s:step(0.032, { forward = 1, aim = true })
		assert(s.scene.people.moling.clip == "run")
		walk(0, 18)
		tick({ interact = true })
		stage("valley")
		walk(14, 14)
		tick({ interact = true })
		assert(g.training.phase == "target")
		face(s.rules.TARGET, 1.45)
		tick({ fire = true })
		assert(g.training.phase == "demo")
		for i = 1, 10 do
			tick({})
		end
		tick({ fire = true })
		tick({ interact = true })
		assert(g.training.learned == "shot")
		walk(1.5, 9)
		walk(1.5, -54)
		assert(g.combat and not g:teleport("academy"))
		fight("capture")
		assert(g.kills == 3 and g.training.triggers > 0)
		fight("ruins")
		assert(g.capture == 100 and g.kills == 7)
		walk(2, -61)
		walk(42, -61)
		fight("boss")
		fight("return")
		assert(g.kills == 11 and #g.unlocked == 4)
		s:action("travel", "academy")
		walk(0, 18)
		tick({ interact = true })
		stage("complete")
		assert(g.victories == 1 and s.panel == "reward")
		show("complete")
		s:action("home")
		s:action("continue")
		assert(s.game and s.game.victories == 1 and s.game.training.learned == "shot")
		s:close()
		report.kills = g.kills
		report.passed = true
		log("OK")
	end, debug.traceback)
	if not ok then
		log(tostring(err))
	end
	sleep(0.55)
	App:shutdown()
end)
