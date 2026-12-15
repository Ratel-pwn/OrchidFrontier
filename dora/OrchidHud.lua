local _ENV = Dora
local Hud = {}
Hud.__index = Hud
local gold, white, jade, muted = 0xffdfa1, 0xfff9ed, 0x83f5dc, 0xbabbd0
local dark, ink = 0xea1b1c32, 0xff27283e
local names = { follow = "跟随", focus = "集火", hold = "驻守" }
local function round(n)
	return math.floor(n + 0.5)
end
local function timer(n)
	return n > 0 and ("  " .. math.ceil(n) .. "s") or ""
end
local function flag(x)
	return x and "开" or "关"
end
function Hud.new()
	local node = Node()
	Director.ui:addChild(node)
	local map = assert(Sprite("Assets/Atlas.png"))
	node:addChild(map)
	local inkLayer = DrawNode()
	node:addChild(inkLayer)
	return setmetatable({ node = node, art = inkLayer, labels = {}, atlas = map }, Hud)
end
function Hud:poly(points, c)
	local q = {}
	for i = 1, #points, 2 do
		q[#q + 1] = Vec2(points[i], -points[i + 1])
	end
	self.art:drawPolygon(q, Color(c))
end
function Hud:box(x, y, w, h, c)
	if w > 0 and h > 0 then
		self:poly({ x, y, x + w, y, x + w, y + h, x, y + h }, c)
	end
end
function Hud:diamond(x, y, r, c)
	self:poly({ x, y - r, x + r, y, x, y + r, x - r, y }, c)
end
function Hud:bar(x, y, w, f, c, h)
	self:box(x, y, w, h or 6, 0xc7272235)
	self:box(x, y, w * math.max(0, math.min(1, f)), h or 6, c)
end
function Hud:text(x, y, size, str, color, anchor)
	local group = self.labels[size] or { count = 0 }
	self.labels[size] = group
	group.count = group.count + 1
	local label = group[group.count]
	if not label then
		label = assert(Label("sarasa-mono-sc-regular", size))
		self.node:addChild(label)
		group[group.count] = label
	end
	label.visible = true
	label.anchor = Vec2(anchor or 0, 0.5)
	label.position = Vec2(x, -y)
	if label.text ~= str then
		label.text = str
	end
	label.color3 = Color3(color or white)
end
function Hud:button(x, y, w, h, label, id, arg, active)
	local hot = self.mx >= x and self.mx <= x + w and self.my >= y and self.my <= y + h
	if hot then
		self.hover = true
		if self.pressed then
			self.click = { id, arg }
		end
	end
	self:poly(
		{ x + 8, y, x + w, y, x + w, y + h - 8, x + w - 8, y + h, x, y + h, x, y + 8 },
		hot and 0xffffe7b4 or active and 0xfff0cd94 or 0xe531314c
	)
	self:box(x + 9, y + h - 1, w - 19, 1, 0x7becd7ac)
	self:text(x + w / 2, y + h / 2, 19, label, (hot or active) and 0x252136 or white, 0.5)
end
function Hud:home(s)
	local x = math.max(260, self.w * 0.207)
	local l = x - 188
	for i = 0, 42 do
		self:box(i * 16, 0, 16, self.h, math.floor(217 * (1 - (i / 43) ^ 2)) * 0x1000000 + 0x161328)
	end
	self:box(x - 134, 192, 112, 1, 0xb4ffe7b0)
	self:box(x + 22, 192, 112, 1, 0xb4ffe7b0)
	self:diamond(x, 192, 13, 0xffffdfaa)
	self:diamond(x, 192, 8, 0xff31223b)
	self:diamond(x, 192, 4, 0xffa6f4d9)
	self:text(x, 265, 72, "灵数奇缘", white, 0.5)
	self:text(x, 340, 28, "幽 兰 边 境", gold, 0.5)
	self:button(
		l + 30,
		452,
		316,
		57,
		s.hasSave and "继续巡查      Enter" or "开启巡查      Enter",
		s.hasSave and "continue" or "new",
		nil,
		true
	)
	self:button(l + 30, 527, 316, 54, "自由巡览        F", "roam")
	self:button(l + 30, 599, 316, 54, "角色鉴赏        G", "studio")
	if s.hasSave then
		self:button(l + 30, 671, 316, 50, "重新开始", "new")
	end
end
function Hud:studio(s)
	local w = self.w
	self:box(28, 30, 275, 196, dark)
	self:box(28, 30, 275, 2, 0xffe0bc89)
	self:text(51, 67, 17, "角色鉴赏   /   0" .. (s.hero + 1), gold)
	local hero = s.rules.HEROES[s.hero + 1]
	self:text(49, 115, 36, hero.name)
	self:text(147, 118, 18, hero.role, jade)
	for i, v in ipairs(s.rules.HEROES) do
		self:button(45 + (i - 1) * 82, 160, 76, 44, v.name, "hero", i - 1, s.hero == i - 1)
	end
	self:box(w - 296, 30, 268, 529, dark)
	local x = w - 277
	self:text(x, 66, 20, "镜头", gold)
	for i, v in ipairs({ "全身", "半身", "面部" }) do
		self:button(x + (i - 1) * 79, 94, 72, 40, v, "view", i, s.framing == i)
	end
	for i, v in ipairs({ "正面", "侧面", "背面" }) do
		self:button(x + (i - 1) * 79, 144, 72, 40, v, "angle", (i - 1) * 90)
	end
	self:text(x, 222, 20, "动作", gold)
	for i, v in ipairs({ "idle", "run", "aim", "inspect" }) do
		self:button(
			x + ((i - 1) % 2) * 118,
			249 + math.floor((i - 1) / 2) * 48,
			112,
			40,
			({ "待机", "奔跑", "瞄准", "观察" })[i],
			"clip",
			v,
			s.clip == v
		)
	end
	if s.hero == 0 then
		self:text(x, 374, 20, "表情", gold)
		for i, v in ipairs({ "neutral", "Smile", "Focus", "Speak", "Surprise", "Concern" }) do
			self:button(
				x + ((i - 1) % 3) * 79,
				400 + math.floor((i - 1) / 3) * 48,
				72,
				40,
				({ "自然", "微笑", "专注", "说话", "惊讶", "担忧" })[i],
				"face",
				v,
				(s.expression or "neutral") == v
			)
		end
	end
	self:text(x, 524, 16, s.freeze and "空格  继续播放" or "空格  定格动作", muted)
	self:button(28, 251, 275, 49, s.raw and "T   原始材质" or "T   调校材质", "raw", nil, true)
	self:button(28, 314, 275, 48, s.freeze and "继续播放" or "定格动作", "freeze")
	self:button(28, 376, 275, 48, s.plain and "L   切换至学院" or "L   切换至纯色背景", "plain")
	local m = s.scene.portraitModel
	local track = w / 2 - 220
	self:bar(track, self.h - 119, 440, m.elapsed / m.duration, 0xffffd798, 5)
	self:diamond(track + 440 * m.elapsed / m.duration, self.h - 117, 8, 0xffffd798)
	if self.mx >= track and self.mx <= track + 440 and math.abs(self.my - self.h + 117) < 16 then
		self.hover = true
		if self.down then
			self.click = { "seek", (self.mx - track) / 440 }
		end
	end
	self:button(28, self.h - 85, 167, 48, "返回   Esc", "back")
	self:box(w / 2 - 300, self.h - 79, 600, 41, 0xcf1b192f)
	self:text(
		w / 2,
		self.h - 59,
		17,
		"拖动旋转  ·  右键平移  ·  滚轮缩放  ·  H 隐藏界面",
		white,
		0.5
	)
end

function Hud:play(s)
	local w, h = self.w, self.h
	local g, b = s.game, s.book
	local p, a = g.player, g.partner
	local hero = s.rules.HEROES[p.hero + 1]
	local target = s:goal()
	local dx, dz = target.x - p.x, target.z - p.z
	local distance = math.sqrt(dx * dx + dz * dz)
	self:box(30, 31, 374, 125, 0xd51a192f)
	self:box(30, 31, 4, 125, 0xffedce91)
	self:diamond(55, 58, 6, 0xff8be9d3)
	self:text(73, 58, 18, g.location .. "   /   " .. (g.stage == "roam" and "巡览" or "巡查"), jade)
	self:text(52, 94, 24, target.title)
	self:text(385, 94, 18, round(distance) .. " m", gold, 1)
	self:text(52, 132, 16, target.detail, muted)
	self:box(w - 326, 31, 294, 42, 0xc719192d)
	self:text(w - 179, 52, 17, "M 地图   J 委托   Tab 菜单", white, 0.5)
	self:box(31, h - 135, 324, 103, 0xd61c1c34)
	self:text(50, h - 107, 22, hero.name, white)
	self:text(
		337,
		h - 105,
		17,
		math.ceil(p.hp) .. " / " .. p.maxHp .. (p.shield > 0 and "  +" .. math.ceil(p.shield) or ""),
		jade,
		1
	)
	self:bar(50, h - 82, 282, p.hp / p.maxHp, 0xff79e7c2, 8)
	self:bar(50, h - 67, 282, p.stamina / 100, 0xfff8d38c, 3)
	self:text(50, h - 49, 15, s.rules.HEROES[a.hero + 1].name .. "  ·  " .. names[a.order] .. timer(a.revive), muted)
	self:bar(210, h - 51, 122, a.hp / a.maxHp, 0xffa6baf7, 4)
	self:box(w - 414, h - 114, 382, 82, 0xd61c1c34)
	self:text(w - 390, h - 89, 19, "E " .. hero.e .. timer(p.eCd), p.eCd > 0 and muted or jade)
	self:text(w - 200, h - 89, 19, "Q " .. hero.q .. timer(p.qCd), p.qCd > 0 and muted or gold)
	self:text(w - 390, h - 56, 17, p.reload > 0 and "装填中" or ("R   " .. p.ammo .. " / " .. g.stats.maxAmmo))
	self:text(w - 51, h - 56, 15, s.raw and "T  原始材质" or "T  调校材质", muted, 1)
	if g.stage ~= "roam" or s.track or b.current then
		local x, y = s.scene:project(target, 2.65, w, h)
		if not x or x < 20 or x > w - 20 or y < 18 then
			local side = dx * math.cos(s.yaw) + dz * math.sin(s.yaw)
			x, y = side < 0 and 38 or w - 38, h / 2
		end
		y = math.min(y, h - 160)
		self:diamond(x, y, 13, 0xff362637)
		self:diamond(x, y, 10, 0xffffeab1)
		self:diamond(x, y, 6, 0xff4f3554)
	end
	for _, e in ipairs(g.enemies) do
		local x, y = s.scene:project(e, e.height + 0.34, w, h)
		if x and y > 110 and (e.x - p.x) ^ 2 + (e.z - p.z) ^ 2 < 32 * 32 then
			self:bar(x - 48, y, 96, e.hp / e.maxHp, 0xffff746b, 6)
		end
	end
	if g.stage == "capture" then
		self:bar(w / 2 - 142, 63, 284, g.capture / 100, 0xff7fffe6, 8)
	end
	if s.aim or g.combat or g.training.phase == "target" then
		self:diamond(w / 2, h / 2, 4, 0xff31273e)
		self:diamond(w / 2, h / 2, 2.6, 0xffffffff)
		for _, v in ipairs({ -1, 1 }) do
			self:box(w / 2 + v * 12 - 3, h / 2 - 1, 6, 2, 0xffffffff)
			self:box(w / 2 - 1, h / 2 + v * 12 - 3, 2, 6, 0xffffffff)
		end
	end
	local msg = g.prompt
	if msg == "" and g.training.phase == "idle" and b:near(p) then
		msg = "采集记忆"
	end
	if msg ~= "" then
		self:box(w / 2 - 150, h * 0.71, 300, 47, dark)
		self:text(w / 2, h * 0.71 + 23, 19, "F    " .. msg, gold, 0.5)
	end
end

function Hud:panel(s)
	local w, h = self.w, self.h
	local g, t = s.game, s.panel
	local x, y = w / 2 - 490, h / 2 - 315
	local titles = {
		map = "边境地图",
		gear = "装备调校",
		orders = "伙伴指令",
		journal = "勘察委托",
		squad = "小队编成",
		pause = "巡查手册",
		guide = "操作指南",
		reward = "巡查完成",
		confirm = "重新开始",
	}
	if t ~= "map" then
		self:box(0, 0, w, h, 0x850e0d1d)
	end
	self:box(x, y, 980, 630, t == "map" and 0x4511162b or 0xfa1b1d33)
	if t == "map" then
		self:box(x + 462, y, 518, 630, 0xf71b1d33)
	end
	self:box(x, y, 980, 2, 0xffd4b379)
	self:text(x + (t == "map" and 500 or 44), y + 56, 32, titles[t], gold)
	self:button(x + 804, y + 32, 140, 45, "返回  Esc", "back")
	if t == "confirm" or t == "reward" then
		self:text(
			w / 2,
			y + 249,
			28,
			t == "confirm" and "新的巡查将覆盖原有巡查进度。" or "中继台重新上线，欢迎归队。",
			white,
			0.5
		)
		self:button(
			w / 2 - 140,
			y + 345,
			280,
			58,
			t == "confirm" and "确认重新开始" or "领取巡查勋章",
			t == "confirm" and "restart" or "back",
			nil,
			true
		)
	elseif t == "map" then
		self.atlas.visible = true
		self.atlas.position = Vec2(x + 231, -(y + 315))
		self.atlas.scaleX, self.atlas.scaleY = 0.7, 0.7
		local function pin(p, c, r)
			self:diamond(x + (p.x + 41) * 3.5, y + 42 + (p.z + 108) * 3.5, r, c)
		end
		for i, id in ipairs({ "academy", "market", "valley", "ruins", "training" }) do
			local p = s.rules.LOCATIONS[id] or { name = "训练场", x = 14, z = 14 }
			local unlocked = false
			for _, val in ipairs(g.unlocked) do
				if val == id then
					unlocked = true
				end
			end
			local top = y + 114 + (i - 1) * 84
			pin(p, 0xffffd98d, 8)
			self:text(x + 500, top + 22, 20, p.name)
			self:button(x + 660, top, 113, 44, "追踪", "track", id)
			if unlocked then
				self:button(x + 790, top, 130, 44, "传送", "travel", id, true)
			elseif id ~= "training" then
				self:text(x + 855, top + 22, 17, "未抵达", muted, 0.5)
			end
		end
		pin(g.player, 0xff64ffe3, 11)
		self:text(x + 500, y + 559, 17, "碧色为小队位置，金色为地标。", jade)
	elseif t == "pause" then
		for i, k in ipairs({ "map", "squad", "gear", "orders", "journal", "guide" }) do
			self:button(
				x + 45 + ((i - 1) % 3) * 303,
				y + 128 + math.floor((i - 1) / 3) * 92,
				280,
				68,
				titles[k] .. "    " .. ({ "M", "C", "B", "V", "J", "F1" })[i],
				k
			)
		end
		self:button(x + 45, y + 357, 180, 46, "音乐  " .. flag(s.music), "music")
		self:button(x + 247, y + 357, 180, 46, "音效  " .. flag(s.volume), "sound")
		self:text(x + 467, y + 381, 19, "视角灵敏度", muted)
		for i, v in ipairs({ 0.65, 1, 1.45 }) do
			self:button(
				x + 589 + (i - 1) * 103,
				y + 357,
				90,
				46,
				({ "低", "中", "高" })[i],
				"sensitivity",
				v,
				s.sensitivity == v
			)
		end
		self:text(
			x + 45,
			y + 459,
			17,
			g.stage == "roam" and "自由巡览不会覆盖巡查进度。"
				or "巡查进度按已抵达的信标保存。",
			muted
		)
		self:button(x + 665, y + 438, 269, 44, "超采样  " .. flag(s.high), "quality")
		self:button(x + 45, y + 513, 269, 60, "回到标题", "home")
		self:button(x + 665, y + 513, 269, 60, "继续旅程", "back", nil, true)
	elseif t == "squad" or t == "gear" or t == "orders" then
		local top = y + 134
		if t == "gear" then
			for i, slot in ipairs(s.rules.GEAR) do
				self:button(x + 46 + (i - 1) * 205, top, 182, 46, slot.name, "slot", i, i == s.gearSlot)
			end
			top = top + 91
		end
		for i = 1, 3 do
			local yy = top + (i - 1) * 105
			if t == "gear" then
				local v = s.rules.GEAR[s.gearSlot].options[i]
				self:button(x + 46, yy, 202, 59, v.name, "equip", i, g.gear[s.gearSlot] == i - 1)
				self:text(x + 290, yy + 29, 20, v.desc)
			elseif t == "squad" then
				local v = s.rules.HEROES[i]
				self:button(x + 46, yy, 202, 59, v.name .. " · " .. v.role, "hero", i - 1, g.player.hero == i - 1)
				self:text(x + 290, yy + 13, 17, "E  " .. v.eDesc)
				self:text(x + 290, yy + 47, 17, "Q  " .. v.qDesc, jade)
			else
				local order = ({ "follow", "focus", "hold" })[i]
				self:button(x + 46, yy, 202, 59, names[order], "order", order, g.partner.order == order)
				self:text(
					x + 290,
					yy + 29,
					20,
					({ "在小队附近行动", "优先应对你标记的目标", "停留在当前位置警戒" })[i]
				)
			end
		end
		if t == "orders" then
			self:text(
				x + 46,
				y + 508,
				18,
				"训练场战术   "
					.. (s.rules.LESSONS[g.training.learned] or "尚未部署")
					.. "     触发 "
					.. g.training.triggers
					.. " 次",
				jade
			)
		end
	elseif t == "journal" then
		for i, c in ipairs(s.data.contracts) do
			local yy = y + 142 + (i - 1) * 208
			local active = s.book.active and s.book.active.id == c.id
			self:text(x + 46, yy, 25, c.title .. "    " .. s.book:progress(c.id) .. " / " .. #c.points, gold)
			self:text(x + 46, yy + 50, 17, c.summary)
			if s.book:done(c.id) then
				local mid = utf8.offset(c.story, 47)
				self:text(x + 46, yy + 103, 17, mid and c.story:sub(1, mid - 1) or c.story, jade)
				if mid then
					self:text(x + 46, yy + 132, 17, c.story:sub(mid), jade)
				end
			else
				self:button(
					x + 46,
					yy + 95,
					200,
					46,
					active and "取消追踪" or "追踪委托",
					"contract",
					c.id,
					active
				)
			end
		end
	elseif t == "guide" then
		for i, str in ipairs({
			"W A S D   移动      Shift   奔跑      空格   闪避",
			"移动鼠标环视，站立时可绕角色观察。X 切换肩位。",
			"左键攻击    右键瞄准    R 装填    E 战技    Q 终结技",
			"F 交互与采集    1 / 2 / 3 切换角色    V 伙伴指令",
			"M 地图与传送    C 小队    B 装备    J 委托",
			"T 切换原始和调校材质    H 显隐界面    Esc 返回",
		}) do
			self:text(x + 55, y + 143 + (i - 1) * 67, 21, str, i % 2 == 1 and white or jade)
		end
	end
end
function Hud:paint(s)
	-- UI is composed after View's offscreen pass, in the display buffer's coordinates.
	local v, size = App.bufferSize, App.visualSize
	local scale = math.min(v.height / 900, v.width / 1200)
	self.w, self.h = v.width / scale, v.height / scale
	self.node.scaleX, self.node.scaleY = scale, scale
	self.node.position = Vec2(-v.width / 2, v.height / 2)
	self.mx, self.my = Mouse.position.x / size.width * self.w, Mouse.position.y / size.height * self.h
	self.pressed = Mouse.leftButtonPressed and not self.down
	self.down = Mouse.leftButtonPressed
	self.hover = false
	self.atlas.visible = false
	self.art:clear()
	for _, group in pairs(self.labels) do
		group.count = 0
	end
	if s.panel then
		self:panel(s)
	elseif not s.hidden then
		self[s.mode](self, s)
	end
	if not s.hidden and s.message and s.untilTime > s.clock and not s.panel then
		local width = math.min(self.w - 70, utf8.len(s.message) * 18 + 65)
		self:box((self.w - width) / 2, 170, width, 45, dark)
		self:text(self.w / 2, 192, 18, s.message, white, 0.5)
	end
	for _, group in pairs(self.labels) do
		for i = group.count + 1, #group do
			group[i].visible = false
		end
	end
end
return Hud
