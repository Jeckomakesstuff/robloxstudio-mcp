local Generated = requireModule("core/Generated")
local Logger = requireModule("core/Logger")
local Http = requireModule("core/Http")
local Runtime = requireModule("core/Runtime")
local Handlers = requireModule("commands/Handlers")
local StatusWidget = requireModule("ui/StatusWidget")

local toolbar = plugin:CreateToolbar("Roblox Studio MCP")
local toolbarButton = toolbar:CreateButton(
	"RobloxStudioMcp",
	"Toggle Roblox Studio MCP connection status",
	"rbxasset://textures/StudioSharedUI/toolbar_icon.png"
)

local logger = Logger.new(250)

local state = {
	logger = logger,
	serverUrl = plugin:GetSetting("ServerUrl") or Generated.defaultServerUrl,
	installationId = plugin:GetSetting("InstallationId"),
	sessionId = nil,
	connected = false,
	compatibilityMessage = nil,
	lastError = nil,
	instanceCache = {},
	heartbeatIntervalMs = 2000,
	pollIntervalMs = 500,
	protocolVersion = Generated.protocolVersion,
	pluginVersion = Generated.pluginVersion,
}

if not state.installationId then
	state.installationId = game:GetService("HttpService"):GenerateGUID(false)
	plugin:SetSetting("InstallationId", state.installationId)
end

local widgetController

local function updateWidget()
	if widgetController then
		local selectionSummary = Handlers.getSelectionSummary(state)
		widgetController.update({
			connected = state.connected,
			sessionId = state.sessionId,
			serverUrl = state.serverUrl,
			lastError = state.lastError,
			protocolVersion = state.protocolVersion,
			pluginVersion = state.pluginVersion,
			selectionCount = selectionSummary.count,
		})
	end
end

local function resetConnection(message)
	state.connected = false
	state.sessionId = nil
	state.lastError = message
	logger:push("warning", message)
	updateWidget()
end

local function registerWithServer()
	local ok, response = Http.requestJson(state, "POST", "/plugin/register", {
		installationId = state.installationId,
		pluginVersion = state.pluginVersion,
		protocolVersion = state.protocolVersion,
		capabilities = { "inspect", "edit", "ui", "scripts", "runtime" },
		placeInfo = Handlers.handle(state, "get_place_info", {}),
	})

	if not ok or not response.ok then
		resetConnection(response.error and response.error.message or "Failed to register with the local server.")
		return false
	end

	state.sessionId = response.sessionId
	state.connected = response.compatible
	state.compatibilityMessage = response.compatibilityMessage
	state.heartbeatIntervalMs = response.heartbeatIntervalMs or state.heartbeatIntervalMs
	state.pollIntervalMs = response.pollIntervalMs or state.pollIntervalMs
	state.lastError = response.compatible and nil or response.compatibilityMessage
	logger:push("info", "Registered with local Roblox Studio MCP server.")
	updateWidget()
	return response.compatible
end

local function postResult(commandId, payload)
	local ok, response = Http.requestJson(
		state,
		"POST",
		"/plugin/commands/" .. commandId .. "/result",
		payload
	)

	if not ok then
		resetConnection(response.error and response.error.message or "Failed to post command result.")
	end
end

local function heartbeatLoop()
	while true do
		if state.sessionId then
			local ok, response = Http.requestJson(state, "POST", "/plugin/heartbeat", {
				sessionId = state.sessionId,
				installationId = state.installationId,
				placeInfo = Handlers.handle(state, "get_place_info", {}),
				selection = Handlers.getSelectionSummary(state),
				recentLogs = Runtime.takeRecentLogs(state, 25),
			})

			if ok and response.ok and response.status == "active" then
				state.connected = true
				state.lastError = nil
			else
				resetConnection(response.error and response.error.message or "Heartbeat failed.")
			end

			updateWidget()
		end

		task.wait((state.heartbeatIntervalMs or 2000) / 1000)
	end
end

local function pollLoop()
	while true do
		if state.sessionId then
			local ok, response = Http.requestJson(state, "POST", "/plugin/poll", {
				sessionId = state.sessionId,
				installationId = state.installationId,
				maxCommands = 1,
			})

			if ok and response.ok then
				for _, command in ipairs(response.commands or {}) do
					local startedAt = os.clock()
					local success, result = pcall(function()
						return Handlers.handle(state, command.toolName, command.args or {})
					end)

					postResult(command.commandId, {
						sessionId = state.sessionId,
						installationId = state.installationId,
						commandId = command.commandId,
						ok = success,
						data = success and result or nil,
						error = success and nil or {
							code = "plugin_execution_failed",
							message = tostring(result),
						},
						durationMs = math.floor((os.clock() - startedAt) * 1000),
						finishedAt = DateTime.now():ToIsoDate(),
					})
				end
			elseif state.sessionId then
				resetConnection(response.error and response.error.message or "Polling failed.")
			end
		else
			registerWithServer()
		end

		task.wait((state.pollIntervalMs or 500) / 1000)
	end
end

widgetController = StatusWidget.create(plugin, state, function()
	state.sessionId = nil
	state.connected = false
	state.lastError = nil
	registerWithServer()
end)

toolbarButton.Click:Connect(function()
	widgetController.widget.Enabled = not widgetController.widget.Enabled
end)

Runtime.start(state)
updateWidget()

task.spawn(heartbeatLoop)
task.spawn(pollLoop)

logger:push("info", "Roblox Studio MCP plugin started.")
