local Selection = game:GetService("Selection")

local Properties = requireModule("core/Properties")
local Model = requireModule("core/Model")

local UI = {}

local themePresets = {
	slate = {
		colors = {
			background = { type = "Color3", hex = "#1f2937", r = 31, g = 41, b = 55 },
			surface = { type = "Color3", hex = "#111827", r = 17, g = 24, b = 39 },
			accent = { type = "Color3", hex = "#38bdf8", r = 56, g = 189, b = 248 },
			text = { type = "Color3", hex = "#f9fafb", r = 249, g = 250, b = 251 },
			muted = { type = "Color3", hex = "#9ca3af", r = 156, g = 163, b = 175 },
		},
		spacing = { sm = 8, md = 16, lg = 24 },
		radii = { sm = 8, md = 12, lg = 18 },
	},
	ocean = {
		colors = {
			background = { type = "Color3", hex = "#082f49", r = 8, g = 47, b = 73 },
			surface = { type = "Color3", hex = "#0f172a", r = 15, g = 23, b = 42 },
			accent = { type = "Color3", hex = "#22d3ee", r = 34, g = 211, b = 238 },
			text = { type = "Color3", hex = "#ecfeff", r = 236, g = 254, b = 255 },
			muted = { type = "Color3", hex = "#7dd3fc", r = 125, g = 211, b = 252 },
		},
		spacing = { sm = 8, md = 16, lg = 24 },
		radii = { sm = 8, md = 12, lg = 18 },
	},
	sunrise = {
		colors = {
			background = { type = "Color3", hex = "#431407", r = 67, g = 20, b = 7 },
			surface = { type = "Color3", hex = "#7c2d12", r = 124, g = 45, b = 18 },
			accent = { type = "Color3", hex = "#fb923c", r = 251, g = 146, b = 60 },
			text = { type = "Color3", hex = "#ffedd5", r = 255, g = 237, b = 213 },
			muted = { type = "Color3", hex = "#fdba74", r = 253, g = 186, b = 116 },
		},
		spacing = { sm = 8, md = 16, lg = 24 },
		radii = { sm = 8, md = 12, lg = 18 },
	},
	forest = {
		colors = {
			background = { type = "Color3", hex = "#052e16", r = 5, g = 46, b = 22 },
			surface = { type = "Color3", hex = "#14532d", r = 20, g = 83, b = 45 },
			accent = { type = "Color3", hex = "#4ade80", r = 74, g = 222, b = 128 },
			text = { type = "Color3", hex = "#f0fdf4", r = 240, g = 253, b = 244 },
			muted = { type = "Color3", hex = "#86efac", r = 134, g = 239, b = 172 },
		},
		spacing = { sm = 8, md = 16, lg = 24 },
		radii = { sm = 8, md = 12, lg = 18 },
	},
	mono = {
		colors = {
			background = { type = "Color3", hex = "#111111", r = 17, g = 17, b = 17 },
			surface = { type = "Color3", hex = "#222222", r = 34, g = 34, b = 34 },
			accent = { type = "Color3", hex = "#f5f5f5", r = 245, g = 245, b = 245 },
			text = { type = "Color3", hex = "#fafafa", r = 250, g = 250, b = 250 },
			muted = { type = "Color3", hex = "#a3a3a3", r = 163, g = 163, b = 163 },
		},
		spacing = { sm = 8, md = 16, lg = 24 },
		radii = { sm = 8, md = 12, lg = 18 },
	},
}

local function themeFor(name, overrideTokens)
	local base = themePresets[name or "slate"] or themePresets.slate
	if overrideTokens == nil then
		return base
	end

	local merged = {
		colors = {},
		spacing = {},
		radii = {},
	}

	for key, value in pairs(base.colors or {}) do
		merged.colors[key] = value
	end
	for key, value in pairs(base.spacing or {}) do
		merged.spacing[key] = value
	end
	for key, value in pairs(base.radii or {}) do
		merged.radii[key] = value
	end

	for bucketName, bucketValue in pairs(overrideTokens) do
		if merged[bucketName] ~= nil then
			for key, value in pairs(bucketValue) do
				merged[bucketName][key] = value
			end
		end
	end

	return merged
end

function UI.buildTheme(name, overrideTokens)
	return themeFor(name, overrideTokens)
end

local function make(instanceClass, name, parent, properties)
	local instance = Instance.new(instanceClass)
	instance.Name = name
	instance.Parent = parent
	Properties.applyProperties(instance, properties)
	return instance
end

local function addCorner(target, radius)
	local corner = make("UICorner", "Corner", target, {
		CornerRadius = { type = "UDim", scale = 0, offset = radius },
	})
	return corner
end

local function addPadding(target, padding)
	return make("UIPadding", "Padding", target, {
		PaddingTop = { type = "UDim", scale = 0, offset = padding },
		PaddingBottom = { type = "UDim", scale = 0, offset = padding },
		PaddingLeft = { type = "UDim", scale = 0, offset = padding },
		PaddingRight = { type = "UDim", scale = 0, offset = padding },
	})
end

local function buildCard(parent, name, theme)
	local card = make("Frame", name, parent, {
		BackgroundColor3 = theme.colors.surface,
		BackgroundTransparency = 0.08,
		Size = { type = "UDim2", xScale = 1, xOffset = 0, yScale = 0, yOffset = 96 },
	})
	addCorner(card, theme.radii.md)
	addPadding(card, theme.spacing.md)
	return card
end

local function buildButton(parent, name, text, theme)
	local button = make("TextButton", name, parent, {
		BackgroundColor3 = theme.colors.accent,
		TextColor3 = theme.colors.background,
		Font = { type = "Enum", enumType = "Font", value = "GothamBold" },
		Text = text,
		Size = { type = "UDim2", xScale = 1, xOffset = 0, yScale = 0, yOffset = 44 },
		TextScaled = true,
		AutoButtonColor = true,
	})
	addCorner(button, theme.radii.sm)
	return button
end

local function defaultScreenParent(parent)
	if parent then
		return parent
	end
	return game:GetService("StarterGui")
end

function UI.createScreen(state, name, parent, themeName, includeRootFrame)
	local theme = themeFor(themeName)
	local screen = make("ScreenGui", name, defaultScreenParent(parent), {
		IgnoreGuiInset = true,
		ResetOnSpawn = false,
		DisplayOrder = 10,
	})

	local root = screen
	if includeRootFrame ~= false then
		root = make("Frame", "Root", screen, {
			AnchorPoint = { type = "Vector2", x = 0.5, y = 0.5 },
			Position = { type = "UDim2", xScale = 0.5, xOffset = 0, yScale = 0.5, yOffset = 0 },
			Size = { type = "UDim2", xScale = 0.9, xOffset = 0, yScale = 0.9, yOffset = 0 },
			BackgroundColor3 = theme.colors.background,
			BackgroundTransparency = 0.1,
		})
		addCorner(root, theme.radii.lg)
		addPadding(root, theme.spacing.lg)
	end

	return {
		screen = Model.serializeInstance(state, screen),
		root = root ~= screen and Model.serializeInstance(state, root) or nil,
	}
end

function UI.createComponent(state, parent, spec)
	local theme = themeFor("slate", spec.tokens)
	local componentType = spec.type
	local name = spec.name or "Component"
	local instance

	if componentType == "button" then
		instance = buildButton(parent, name, spec.text or "Button", theme)
	elseif componentType == "label" then
		instance = make("TextLabel", name, parent, {
			BackgroundTransparency = 1,
			TextColor3 = theme.colors.text,
			Text = spec.text or "Label",
			Font = { type = "Enum", enumType = "Font", value = "GothamSemibold" },
			TextScaled = true,
			Size = { type = "UDim2", xScale = 1, xOffset = 0, yScale = 0, yOffset = 32 },
		})
	elseif componentType == "modal" then
		instance = buildCard(parent, name, theme)
		instance.Size = UDim2.new(0.4, 0, 0.4, 0)
		instance.AnchorPoint = Vector2.new(0.5, 0.5)
		instance.Position = UDim2.new(0.5, 0, 0.5, 0)
	elseif componentType == "scroll" then
		instance = make("ScrollingFrame", name, parent, {
			BackgroundColor3 = theme.colors.surface,
			AutomaticCanvasSize = { type = "Enum", enumType = "AutomaticSize", value = "Y" },
			CanvasSize = { type = "UDim2", xScale = 0, xOffset = 0, yScale = 0, yOffset = 0 },
			Size = { type = "UDim2", xScale = 1, xOffset = 0, yScale = 1, yOffset = 0 },
		})
		addCorner(instance, theme.radii.md)
		addPadding(instance, theme.spacing.md)
	elseif componentType == "inventory_slot" or componentType == "shop_item" or componentType == "card" then
		instance = buildCard(parent, name, theme)
	elseif componentType == "settings_row" then
		instance = buildCard(parent, name, theme)
		instance.Size = UDim2.new(1, 0, 0, 72)
	else
		instance = buildCard(parent, name, theme)
	end

	Properties.applyProperties(instance, spec.properties or {})
	return Model.serializeInstance(state, instance)
end

function UI.updateLayout(target, layout)
	local existing
	for _, child in ipairs(target:GetChildren()) do
		if layout.kind == "list" and child:IsA("UIListLayout") then
			existing = child
		elseif layout.kind == "grid" and child:IsA("UIGridLayout") then
			existing = child
		elseif layout.kind == "page" and child:IsA("UIPageLayout") then
			existing = child
		elseif layout.kind == "padding" and child:IsA("UIPadding") then
			existing = child
		elseif layout.kind == "aspect" and child:IsA("UIAspectRatioConstraint") then
			existing = child
		elseif layout.kind == "scale" and child:IsA("UIScale") then
			existing = child
		end
	end

	if existing == nil then
		local className = "UIListLayout"
		if layout.kind == "grid" then
			className = "UIGridLayout"
		elseif layout.kind == "page" then
			className = "UIPageLayout"
		elseif layout.kind == "padding" then
			className = "UIPadding"
		elseif layout.kind == "aspect" then
			className = "UIAspectRatioConstraint"
		elseif layout.kind == "scale" then
			className = "UIScale"
		end

		existing = Instance.new(className)
		existing.Name = className
		existing.Parent = target
	end

	Properties.applyProperties(existing, layout.properties or {})
	return existing
end

local function applyThemeToInstance(instance, theme)
	if instance:IsA("GuiObject") then
		if instance:IsA("TextLabel") or instance:IsA("TextButton") or instance:IsA("TextBox") then
			pcall(function()
				instance.TextColor3 = Properties.deserializeValue(theme.colors.text)
			end)
		end

		pcall(function()
			instance.BackgroundColor3 = Properties.deserializeValue(theme.colors.surface)
		end)
	end
end

function UI.applyThemeRecursive(target, theme)
	applyThemeToInstance(target, theme)
	for _, descendant in ipairs(target:GetDescendants()) do
		applyThemeToInstance(descendant, theme)
	end
end

local function createHeader(parent, theme, titleText, subtitleText)
	local container = make("Frame", "Header", parent, {
		BackgroundTransparency = 1,
		Size = { type = "UDim2", xScale = 1, xOffset = 0, yScale = 0, yOffset = 96 },
	})
	local title = make("TextLabel", "Title", container, {
		BackgroundTransparency = 1,
		Text = titleText,
		TextColor3 = theme.colors.text,
		TextScaled = true,
		Font = { type = "Enum", enumType = "Font", value = "GothamBold" },
		Size = { type = "UDim2", xScale = 1, xOffset = 0, yScale = 0, yOffset = 48 },
	})
	local subtitle = make("TextLabel", "Subtitle", container, {
		BackgroundTransparency = 1,
		Text = subtitleText,
		TextColor3 = theme.colors.muted,
		TextWrapped = true,
		Font = { type = "Enum", enumType = "Font", value = "Gotham" },
		Size = { type = "UDim2", xScale = 1, xOffset = 0, yScale = 0, yOffset = 40 },
		Position = { type = "UDim2", xScale = 0, xOffset = 0, yScale = 0, yOffset = 48 },
	})
	return { container = container, title = title, subtitle = subtitle }
end

local function createVerticalStack(parent, spacing)
	local layout = Instance.new("UIListLayout")
	layout.Padding = UDim.new(0, spacing)
	layout.HorizontalAlignment = Enum.HorizontalAlignment.Left
	layout.VerticalAlignment = Enum.VerticalAlignment.Top
	layout.FillDirection = Enum.FillDirection.Vertical
	layout.Parent = parent
	return layout
end

function UI.generateHudScaffold(state, parent, name, themeName)
	local theme = themeFor(themeName)
	local result = UI.createScreen(state, name, parent, themeName, true)
	local screen = Model.resolveTarget(state, result.screen)
	local root = Model.resolveTarget(state, result.root)
	createHeader(root, theme, "Gameplay HUD", "Anchors for status, actions, and notifications.")

	local topBar = buildCard(root, "TopBar", theme)
	topBar.Size = UDim2.new(1, 0, 0, 72)
	local leftRail = buildCard(root, "LeftRail", theme)
	leftRail.Size = UDim2.new(0, 220, 1, -200)
	leftRail.Position = UDim2.new(0, 0, 0, 120)
	local actionTray = buildCard(root, "ActionTray", theme)
	actionTray.Size = UDim2.new(0.5, 0, 0, 88)
	actionTray.AnchorPoint = Vector2.new(0.5, 1)
	actionTray.Position = UDim2.new(0.5, 0, 1, 0)
	local notifications = buildCard(root, "Notifications", theme)
	notifications.Size = UDim2.new(0, 300, 0.5, 0)
	notifications.AnchorPoint = Vector2.new(1, 0)
	notifications.Position = UDim2.new(1, 0, 0, 120)

	return {
		screen = result.screen,
		root = result.root,
	}
end

function UI.generateShopUi(state, parent, name, themeName)
	local theme = themeFor(themeName)
	local result = UI.createScreen(state, name, parent, themeName, true)
	local root = Model.resolveTarget(state, result.root)
	createHeader(root, theme, "Item Shop", "Featured offers, preview, and buy flow.")

	local content = make("Frame", "Content", root, {
		BackgroundTransparency = 1,
		Position = { type = "UDim2", xScale = 0, xOffset = 0, yScale = 0, yOffset = 120 },
		Size = { type = "UDim2", xScale = 1, xOffset = 0, yScale = 1, yOffset = -120 },
	})

	local items = make("ScrollingFrame", "ItemsList", content, {
		BackgroundColor3 = theme.colors.surface,
		Size = { type = "UDim2", xScale = 0.58, xOffset = 0, yScale = 1, yOffset = 0 },
		AutomaticCanvasSize = { type = "Enum", enumType = "AutomaticSize", value = "Y" },
	})
	addCorner(items, theme.radii.md)
	addPadding(items, theme.spacing.md)
	createVerticalStack(items, theme.spacing.md)

	local preview = buildCard(content, "PreviewPanel", theme)
	preview.Size = UDim2.new(0.38, 0, 1, 0)
	preview.Position = UDim2.new(0.62, 0, 0, 0)
	buildButton(preview, "PurchaseButton", "Purchase", theme)

	for index = 1, 6 do
		buildCard(items, "Item" .. index, theme)
	end

	return {
		screen = result.screen,
		root = result.root,
	}
end

function UI.generateInventoryUi(state, parent, name, themeName)
	local theme = themeFor(themeName)
	local result = UI.createScreen(state, name, parent, themeName, true)
	local root = Model.resolveTarget(state, result.root)
	createHeader(root, theme, "Inventory", "Slots, details, and quick filtering.")

	local grid = buildCard(root, "InventoryGrid", theme)
	grid.Position = UDim2.new(0, 0, 0, 120)
	grid.Size = UDim2.new(0.62, 0, 1, -120)
	UI.updateLayout(grid, {
		kind = "grid",
		properties = {
			CellPadding = { type = "UDim2", xScale = 0, xOffset = theme.spacing.md, yScale = 0, yOffset = theme.spacing.md },
			CellSize = { type = "UDim2", xScale = 0, xOffset = 120, yScale = 0, yOffset = 120 },
		},
	})

	local details = buildCard(root, "DetailsPanel", theme)
	details.Position = UDim2.new(0.66, 0, 0, 120)
	details.Size = UDim2.new(0.34, 0, 1, -120)
	buildButton(details, "EquipButton", "Equip", theme)

	for index = 1, 12 do
		buildCard(grid, "Slot" .. index, theme)
	end

	return {
		screen = result.screen,
		root = result.root,
	}
end

function UI.generateSettingsUi(state, parent, name, themeName)
	local theme = themeFor(themeName)
	local result = UI.createScreen(state, name, parent, themeName, true)
	local root = Model.resolveTarget(state, result.root)
	createHeader(root, theme, "Settings", "Common toggles and slider rows.")

	local list = make("ScrollingFrame", "SettingsList", root, {
		BackgroundColor3 = theme.colors.surface,
		Position = { type = "UDim2", xScale = 0, xOffset = 0, yScale = 0, yOffset = 120 },
		Size = { type = "UDim2", xScale = 1, xOffset = 0, yScale = 1, yOffset = -120 },
		AutomaticCanvasSize = { type = "Enum", enumType = "AutomaticSize", value = "Y" },
	})
	addCorner(list, theme.radii.md)
	addPadding(list, theme.spacing.md)
	createVerticalStack(list, theme.spacing.md)

	for _, settingName in ipairs({ "Music", "SFX", "Fullscreen", "Notifications" }) do
		local row = buildCard(list, settingName .. "Row", theme)
		row.Size = UDim2.new(1, 0, 0, 72)
	end

	return {
		screen = result.screen,
		root = result.root,
	}
end

function UI.validateResponsiveness(state, target, strict)
	local issues = {}

	local function push(severity, message, instance)
		table.insert(issues, {
			severity = severity,
			message = message,
			target = Model.serializeInstance(state, instance),
		})
	end

	for _, instance in ipairs(target:GetDescendants()) do
		if instance:IsA("GuiObject") then
			if instance.Size.X.Offset > 200 and instance.Size.X.Scale == 0 then
				push("warning", "Large fixed X offset without scale can break on different screens.", instance)
			end
			if instance.Size.Y.Offset > 120 and instance.Size.Y.Scale == 0 and strict then
				push("warning", "Large fixed Y offset without scale can break on short screens.", instance)
			end
			if instance.AnchorPoint == Vector2.new(0, 0) and instance.Position.X.Scale > 0.4 and instance.Position.Y.Scale > 0.4 then
				push("info", "Centered-looking UI element is still using the default AnchorPoint.", instance)
			end
			if instance:IsA("TextLabel") and not instance.TextWrapped and not instance.TextScaled then
				push("warning", "TextLabel is neither wrapped nor scaled.", instance)
			end
		end

		if instance:IsA("ScrollingFrame") and instance.AutomaticCanvasSize == Enum.AutomaticSize.None then
			push("warning", "ScrollingFrame does not use AutomaticCanvasSize.", instance)
		end
	end

	return issues
end

function UI.normalizeNaming(state, root, includeDescendants)
	local renamed = {}
	local function normalize(instance)
		local baseName = instance.ClassName
		if instance:IsA("TextButton") then
			baseName = "PrimaryButton"
		elseif instance:IsA("TextLabel") then
			baseName = "Label"
		elseif instance:IsA("ImageLabel") then
			baseName = "Image"
		elseif instance:IsA("ScrollingFrame") then
			baseName = "ScrollArea"
		end

		instance.Name = baseName
		table.insert(renamed, Model.serializeInstance(state, instance))
	end

	if includeDescendants then
		normalize(root)
		for _, descendant in ipairs(root:GetDescendants()) do
			if descendant:IsA("GuiObject") then
				normalize(descendant)
			end
		end
	else
		normalize(root)
	end

	return renamed
end

function UI.convertSelectionToComponent(state, name, parent, componentClass)
	local selection = Selection:Get()
	if #selection == 0 then
		error("Nothing is selected in Studio.")
	end

	local container = Instance.new(componentClass or "Frame")
	container.Name = name
	container.Parent = parent or selection[1].Parent

	for _, instance in ipairs(selection) do
		instance.Parent = container
	end

	return Model.serializeInstance(state, container)
end

return UI
