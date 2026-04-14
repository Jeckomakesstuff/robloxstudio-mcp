local StatusWidget = {}

local function makeLabel(parent, name, position, size, textSize)
	local label = Instance.new("TextLabel")
	label.Name = name
	label.Parent = parent
	label.BackgroundTransparency = 1
	label.Position = position
	label.Size = size
	label.Font = Enum.Font.Gotham
	label.TextColor3 = Color3.fromRGB(232, 236, 241)
	label.TextSize = textSize or 14
	label.TextXAlignment = Enum.TextXAlignment.Left
	label.TextYAlignment = Enum.TextYAlignment.Top
	label.TextWrapped = true
	return label
end

function StatusWidget.create(plugin, state, onReconnect)
	local widgetInfo = DockWidgetPluginGuiInfo.new(
		Enum.InitialDockState.Right,
		true,
		false,
		340,
		320,
		280,
		240
	)

	local widget = plugin:CreateDockWidgetPluginGui("RobloxStudioMcpStatus", widgetInfo)
	widget.Title = "Roblox Studio MCP"

	local root = Instance.new("Frame")
	root.Name = "Root"
	root.Parent = widget
	root.BackgroundColor3 = Color3.fromRGB(17, 24, 39)
	root.Size = UDim2.fromScale(1, 1)

	local padding = Instance.new("UIPadding")
	padding.Parent = root
	padding.PaddingTop = UDim.new(0, 16)
	padding.PaddingBottom = UDim.new(0, 16)
	padding.PaddingLeft = UDim.new(0, 16)
	padding.PaddingRight = UDim.new(0, 16)

	local title = makeLabel(root, "Title", UDim2.fromOffset(0, 0), UDim2.new(1, 0, 0, 24), 18)
	title.Font = Enum.Font.GothamBold
	title.Text = "Live Studio bridge"

	local status = makeLabel(root, "Status", UDim2.fromOffset(0, 36), UDim2.new(1, 0, 0, 48), 14)
	local server = makeLabel(root, "Server", UDim2.fromOffset(0, 88), UDim2.new(1, 0, 0, 44), 13)
	local details = makeLabel(root, "Details", UDim2.fromOffset(0, 136), UDim2.new(1, 0, 0, 80), 13)
	local errorLabel = makeLabel(root, "Error", UDim2.fromOffset(0, 220), UDim2.new(1, 0, 0, 56), 13)
	errorLabel.TextColor3 = Color3.fromRGB(252, 165, 165)

	local reconnectButton = Instance.new("TextButton")
	reconnectButton.Name = "ReconnectButton"
	reconnectButton.Parent = root
	reconnectButton.Size = UDim2.new(1, 0, 0, 36)
	reconnectButton.Position = UDim2.new(0, 0, 1, -36)
	reconnectButton.Font = Enum.Font.GothamSemibold
	reconnectButton.TextSize = 14
	reconnectButton.Text = "Reconnect to Local Server"
	reconnectButton.TextColor3 = Color3.fromRGB(15, 23, 42)
	reconnectButton.BackgroundColor3 = Color3.fromRGB(56, 189, 248)

	local corner = Instance.new("UICorner")
	corner.Parent = reconnectButton
	corner.CornerRadius = UDim.new(0, 10)

	reconnectButton.Activated:Connect(function()
		onReconnect()
	end)

	return {
		widget = widget,
		update = function(snapshot)
			status.Text = string.format(
				"Status: %s\nSession: %s",
				snapshot.connected and "Connected" or "Disconnected",
				snapshot.sessionId or "none"
			)
			server.Text = "Server: " .. tostring(snapshot.serverUrl)
			details.Text = string.format(
				"Plugin version: %s\nProtocol: %s\nSelection count: %s",
				tostring(snapshot.pluginVersion or "0.1.0"),
				tostring(snapshot.protocolVersion or "unknown"),
				tostring(snapshot.selectionCount or 0)
			)
			errorLabel.Text = snapshot.lastError and ("Last error: " .. snapshot.lastError) or "Last error: none"
			reconnectButton.Visible = not snapshot.connected
		end,
	}
end

return StatusWidget
