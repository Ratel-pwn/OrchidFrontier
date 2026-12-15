local _ENV = Dora
local session = require("OrchidGame").new()
local root = Node()
Director.ui:addChild(root)
root:schedule(function(dt)
	session:step(math.min(dt, 0.075))
	return false
end)
root:slot("Cleanup", function()
	session:close()
end)
