local RunService = game:GetService("RunService")
local Selection = game:GetService("Selection")
local CollectionService = game:GetService("CollectionService")
local HttpService = game:GetService("HttpService")

local Model = requireModule("core/Model")
local Properties = requireModule("core/Properties")
local Runtime = requireModule("core/Runtime")
local Scripts = requireModule("core/Scripts")
local UI = requireModule("core/UI")

local Handlers = {}

local commonProperties = {
	"Name",
	"Parent",
	"Position",
	"Size",
	"AnchorPoint",
	"BackgroundColor3",
	"BackgroundTransparency",
	"Text",
	"TextColor3",
	"Visible",
	"Enabled",
}

local function resolve(state, target, message)
	local instance = Model.resolveTarget(state, target)
	if instance == nil then
		error(message or "Could not resolve target instance.")
	end
	return instance
end

local function createFromSpec(state, spec, inheritedParent)
	local parent = inheritedParent or (spec.parent and resolve(state, spec.parent, "Could not resolve parent.")) or nil
	if parent == nil then
		error("Object spec is missing a valid parent.")
	end

	local instance = Instance.new(spec.className)
	instance.Name = spec.name or spec.className
	instance.Parent = parent
	Properties.applyProperties(instance, spec.properties or {})
	Properties.applyAttributes(instance, spec.attributes or {})
	Properties.applyTags(instance, spec.tags or {})

	for _, childSpec in ipairs(spec.children or {}) do
		createFromSpec(state, childSpec, instance)
	end

	return instance
end

local function addOffset(currentValue, offsetValue)
	local offset = Properties.deserializeValue(offsetValue)
	if typeof(currentValue) == "number" and typeof(offset) == "number" then
		return currentValue + offset
	elseif typeof(currentValue) == "Vector2" and typeof(offset) == "Vector2" then
		return currentValue + offset
	elseif typeof(currentValue) == "Vector3" and typeof(offset) == "Vector3" then
		return currentValue + offset
	elseif typeof(currentValue) == "UDim2" and typeof(offset) == "UDim2" then
		return UDim2.new(
			currentValue.X.Scale + offset.X.Scale,
			currentValue.X.Offset + offset.X.Offset,
			currentValue.Y.Scale + offset.Y.Scale,
			currentValue.Y.Offset + offset.Y.Offset
		)
	elseif typeof(currentValue) == "UDim" and typeof(offset) == "UDim" then
		return UDim.new(currentValue.Scale + offset.Scale, currentValue.Offset + offset.Offset)
	end
	return offset
end

local function serializeGeneric(state, value)
	if typeof(value) == "Instance" then
		return Model.serializeInstance(state, value)
	elseif typeof(value) == "table" then
		local result = {}
		for key, entry in pairs(value) do
			result[key] = serializeGeneric(state, entry)
		end
		return result
	end
	return Properties.serializeValue(value)
end

local function getPlaceInfo()
	local placeVersion = nil
	pcall(function()
		placeVersion = game.PlaceVersion
	end)

	return {
		placeId = game.PlaceId,
		gameId = game.GameId,
		placeName = game.Name,
		placeVersion = placeVersion,
		studioSessionId = RunService:IsRunning() and "playtest" or "edit",
	}
end

function Handlers.getSelectionSummary(state)
	return Model.getSelection(state)
end

function Handlers.handle(state, toolName, args)
	if toolName == "get_place_info" then
		return getPlaceInfo()
	elseif toolName == "get_project_structure" then
		local root = args.root and resolve(state, args.root) or game
		return {
			tree = Model.serializeTree(state, root, args.maxDepth or 4, args.includeProperties),
		}
	elseif toolName == "get_services" then
		return {
			services = Model.getServices(state),
		}
	elseif toolName == "search_objects" then
		local root = args.root and resolve(state, args.root) or game
		return {
			results = Model.searchObjects(state, root, args.query, args.className, args.limit or 50),
		}
	elseif toolName == "get_instance_properties" then
		local target = resolve(state, args.target)
		local propertyNames = args.properties or commonProperties
		return {
			instance = Model.serializeInstance(state, target, propertyNames),
		}
	elseif toolName == "get_instance_children" then
		local target = resolve(state, args.target)
		local children = {}
		for _, child in ipairs(target:GetChildren()) do
			table.insert(children, Model.serializeTree(state, child, math.max(0, (args.maxDepth or 1) - 1)))
		end
		return {
			target = Model.serializeInstance(state, target),
			children = children,
		}
	elseif toolName == "search_by_property" then
		local root = args.root and resolve(state, args.root) or game
		return {
			results = Model.searchByProperty(state, root, args.property, args.value, args.contains, args.className, args.limit or 50),
		}
	elseif toolName == "get_selection" then
		return Model.getSelection(state)
	elseif toolName == "create_object" then
		local parent = resolve(state, args.parent)
		local instance = Instance.new(args.className)
		instance.Name = args.name or args.className
		instance.Parent = parent
		Properties.markWaypoint("Roblox Studio MCP - create_object")
		return {
			instance = Model.serializeInstance(state, instance),
		}
	elseif toolName == "create_object_with_properties" then
		local instance = createFromSpec(state, args.object)
		Properties.markWaypoint("Roblox Studio MCP - create_object_with_properties")
		return {
			instance = Model.serializeInstance(state, instance),
		}
	elseif toolName == "mass_create_objects" then
		local created = {}
		for _, spec in ipairs(args.objects) do
			table.insert(created, Model.serializeInstance(state, createFromSpec(state, spec)))
		end
		Properties.markWaypoint("Roblox Studio MCP - mass_create_objects")
		return {
			created = created,
		}
	elseif toolName == "delete_object" then
		local target = resolve(state, args.target)
		local snapshot = Model.serializeInstance(state, target)
		target:Destroy()
		Properties.markWaypoint("Roblox Studio MCP - delete_object")
		return {
			deleted = snapshot,
		}
	elseif toolName == "clone_instance" then
		local target = resolve(state, args.target)
		local clone = target:Clone()
		clone.Name = args.name or clone.Name
		clone.Parent = args.parent and resolve(state, args.parent) or target.Parent
		Properties.markWaypoint("Roblox Studio MCP - clone_instance")
		return {
			instance = Model.serializeInstance(state, clone),
		}
	elseif toolName == "smart_duplicate" then
		local target = resolve(state, args.target)
		local copies = {}
		for copyIndex = 1, args.copies or 1 do
			local clone = target:Clone()
			clone.Parent = args.parent and resolve(state, args.parent) or target.Parent
			if args.renamePattern then
				clone.Name = string.gsub(args.renamePattern, "{index}", tostring(copyIndex))
			end
			for propertyName, offsetValue in pairs(args.positionOffset or {}) do
				local currentValue = clone[propertyName]
				clone[propertyName] = addOffset(currentValue, offsetValue)
			end
			table.insert(copies, Model.serializeInstance(state, clone))
		end
		Properties.markWaypoint("Roblox Studio MCP - smart_duplicate")
		return {
			copies = copies,
		}
	elseif toolName == "reparent_instance" then
		local target = resolve(state, args.target)
		target.Parent = resolve(state, args.newParent)
		Properties.markWaypoint("Roblox Studio MCP - reparent_instance")
		return {
			instance = Model.serializeInstance(state, target),
		}
	elseif toolName == "set_property" then
		local target = resolve(state, args.target)
		local applied = Properties.setProperty(target, args.property, args.value)
		Properties.markWaypoint("Roblox Studio MCP - set_property")
		return {
			instance = Model.serializeInstance(state, target, { args.property }),
			value = applied,
		}
	elseif toolName == "mass_set_property" then
		local updated = {}
		if args.updates then
			for _, update in ipairs(args.updates) do
				local target = resolve(state, update.target)
				Properties.setProperty(target, update.property, update.value)
				table.insert(updated, Model.serializeInstance(state, target, { update.property }))
			end
		else
			for _, targetRef in ipairs(args.targets or {}) do
				local target = resolve(state, targetRef)
				Properties.setProperty(target, args.property, args.value)
				table.insert(updated, Model.serializeInstance(state, target, { args.property }))
			end
		end
		Properties.markWaypoint("Roblox Studio MCP - mass_set_property")
		return {
			updated = updated,
		}
	elseif toolName == "mass_get_property" then
		local values = {}
		for _, targetRef in ipairs(args.targets) do
			local target = resolve(state, targetRef)
			table.insert(values, {
				instance = Model.serializeInstance(state, target),
				value = Properties.getProperty(target, args.property),
			})
		end
		return {
			values = values,
		}
	elseif toolName == "set_relative_property" then
		local target = resolve(state, args.target)
		local sourceTarget = args.spec.sourceTarget and resolve(state, args.spec.sourceTarget) or target.Parent or target
		local sourcePropertyName = args.spec.sourceProperty or args.property
		local sourceValue = sourceTarget[sourcePropertyName]
		target[args.property] = Properties.computeRelative(sourceValue, args.spec)
		Properties.markWaypoint("Roblox Studio MCP - set_relative_property")
		return {
			instance = Model.serializeInstance(state, target, { args.property }),
		}
	elseif toolName == "set_calculated_property" then
		local target = resolve(state, args.target)
		local sourceTarget = args.calculation.sourceTarget and resolve(state, args.calculation.sourceTarget) or target
		local sourceValue = sourceTarget[args.calculation.sourceProperty]
		target[args.property] = Properties.computeCalculated(sourceValue, args.calculation)
		Properties.markWaypoint("Roblox Studio MCP - set_calculated_property")
		return {
			instance = Model.serializeInstance(state, target, { args.property }),
		}
	elseif toolName == "create_ui_screen" then
		local parent = args.parent and resolve(state, args.parent) or nil
		Properties.markWaypoint("Roblox Studio MCP - create_ui_screen")
		return UI.createScreen(state, args.name, parent, args.themeName, args.includeRootFrame)
	elseif toolName == "create_ui_component" then
		local parent = args.component.parent and resolve(state, args.component.parent) or Selection:Get()[1]
		local component = UI.createComponent(state, parent, args.component)
		Properties.markWaypoint("Roblox Studio MCP - create_ui_component")
		return {
			component = component,
		}
	elseif toolName == "update_ui_layout" then
		local target = resolve(state, args.target)
		local layout = UI.updateLayout(target, args.layout)
		Properties.markWaypoint("Roblox Studio MCP - update_ui_layout")
		return {
			layout = Model.serializeInstance(state, layout),
		}
	elseif toolName == "apply_ui_theme" then
		local target = resolve(state, args.target)
		UI.applyThemeRecursive(target, UI.buildTheme(args.themeName, args.tokens))
		Properties.markWaypoint("Roblox Studio MCP - apply_ui_theme")
		return {
			target = Model.serializeInstance(state, target),
		}
	elseif toolName == "generate_hud_scaffold" then
		Properties.markWaypoint("Roblox Studio MCP - generate_hud_scaffold")
		return UI.generateHudScaffold(state, args.parent and resolve(state, args.parent) or nil, args.name, args.themeName)
	elseif toolName == "generate_shop_ui" then
		Properties.markWaypoint("Roblox Studio MCP - generate_shop_ui")
		return UI.generateShopUi(state, args.parent and resolve(state, args.parent) or nil, args.name, args.themeName)
	elseif toolName == "generate_inventory_ui" then
		Properties.markWaypoint("Roblox Studio MCP - generate_inventory_ui")
		return UI.generateInventoryUi(state, args.parent and resolve(state, args.parent) or nil, args.name, args.themeName)
	elseif toolName == "generate_settings_ui" then
		Properties.markWaypoint("Roblox Studio MCP - generate_settings_ui")
		return UI.generateSettingsUi(state, args.parent and resolve(state, args.parent) or nil, args.name, args.themeName)
	elseif toolName == "validate_ui_responsiveness" then
		local target = resolve(state, args.target)
		return {
			issues = UI.validateResponsiveness(state, target, args.strict),
		}
	elseif toolName == "normalize_ui_naming" then
		local target = args.target and resolve(state, args.target) or Selection:Get()[1]
		local renamed = UI.normalizeNaming(state, target, args.includeDescendants)
		Properties.markWaypoint("Roblox Studio MCP - normalize_ui_naming")
		return {
			renamed = renamed,
		}
	elseif toolName == "convert_selection_to_component" then
		local component = UI.convertSelectionToComponent(state, args.name, args.parent and resolve(state, args.parent) or nil, args.componentClass)
		Properties.markWaypoint("Roblox Studio MCP - convert_selection_to_component")
		return {
			component = component,
		}
	elseif toolName == "get_script_source" then
		local target = resolve(state, args.target)
		return {
			instance = Model.serializeInstance(state, target),
			source = Scripts.getSource(target),
		}
	elseif toolName == "set_script_source" then
		local target = resolve(state, args.target)
		local result = Scripts.setSource(target, args.source)
		Properties.markWaypoint("Roblox Studio MCP - set_script_source")
		return {
			instance = Model.serializeInstance(state, target),
			result = result,
		}
	elseif toolName == "edit_script_lines" then
		local target = resolve(state, args.target)
		local result = Scripts.editLines(target, args.startLine, args.endLine, args.newLines)
		Properties.markWaypoint("Roblox Studio MCP - edit_script_lines")
		return {
			instance = Model.serializeInstance(state, target),
			result = result,
		}
	elseif toolName == "insert_script_lines" then
		local target = resolve(state, args.target)
		local result = Scripts.insertLines(target, args.line, args.lines)
		Properties.markWaypoint("Roblox Studio MCP - insert_script_lines")
		return {
			instance = Model.serializeInstance(state, target),
			result = result,
		}
	elseif toolName == "delete_script_lines" then
		local target = resolve(state, args.target)
		local result = Scripts.deleteLines(target, args.startLine, args.endLine)
		Properties.markWaypoint("Roblox Studio MCP - delete_script_lines")
		return {
			instance = Model.serializeInstance(state, target),
			result = result,
		}
	elseif toolName == "search_replace_scripts" then
		local root = args.root and resolve(state, args.root) or game
		local result = Scripts.searchReplace(root, args.query, args.replacement, args.caseSensitive, args.useRegex, args.dryRun)
		if not args.dryRun then
			Properties.markWaypoint("Roblox Studio MCP - search_replace_scripts")
		end
		return result
	elseif toolName == "create_script_from_template" then
		local parent = resolve(state, args.parent)
		local created = Scripts.createFromTemplate(parent, args.template, args.name, args.variables)
		Properties.markWaypoint("Roblox Studio MCP - create_script_from_template")
		return {
			instance = Model.serializeInstance(state, created),
			source = Scripts.getSource(created),
		}
	elseif toolName == "run_static_script_checks" then
		local root = args.root and resolve(state, args.root) or game
		local rawIssues = Scripts.runStaticChecks(root)
		local issues = {}
		for _, issue in ipairs(rawIssues) do
			table.insert(issues, {
				rule = issue.rule,
				severity = issue.severity,
				message = issue.message,
				line = issue.line,
				script = Model.serializeInstance(state, issue.script),
			})
		end
		return {
			issues = issues,
		}
	elseif toolName == "get_attribute" then
		local target = resolve(state, args.target)
		return {
			name = args.name,
			value = Properties.serializeValue(target:GetAttribute(args.name)),
		}
	elseif toolName == "set_attribute" then
		local target = resolve(state, args.target)
		target:SetAttribute(args.name, Properties.deserializeValue(args.value))
		Properties.markWaypoint("Roblox Studio MCP - set_attribute")
		return {
			instance = Model.serializeInstance(state, target),
			attributes = Properties.getAttributes(target),
		}
	elseif toolName == "get_attributes" then
		local target = resolve(state, args.target)
		return {
			instance = Model.serializeInstance(state, target),
			attributes = Properties.getAttributes(target),
		}
	elseif toolName == "delete_attribute" then
		local target = resolve(state, args.target)
		target:SetAttribute(args.name, nil)
		Properties.markWaypoint("Roblox Studio MCP - delete_attribute")
		return {
			instance = Model.serializeInstance(state, target),
			attributes = Properties.getAttributes(target),
		}
	elseif toolName == "get_tags" then
		local target = resolve(state, args.target)
		return {
			instance = Model.serializeInstance(state, target),
			tags = CollectionService:GetTags(target),
		}
	elseif toolName == "add_tag" then
		local target = resolve(state, args.target)
		CollectionService:AddTag(target, args.tag)
		Properties.markWaypoint("Roblox Studio MCP - add_tag")
		return {
			instance = Model.serializeInstance(state, target),
			tags = CollectionService:GetTags(target),
		}
	elseif toolName == "remove_tag" then
		local target = resolve(state, args.target)
		CollectionService:RemoveTag(target, args.tag)
		Properties.markWaypoint("Roblox Studio MCP - remove_tag")
		return {
			instance = Model.serializeInstance(state, target),
			tags = CollectionService:GetTags(target),
		}
	elseif toolName == "get_tagged" then
		local tagged = {}
		for _, instance in ipairs(CollectionService:GetTagged(args.tag)) do
			table.insert(tagged, Model.serializeInstance(state, instance))
		end
		return {
			tag = args.tag,
			instances = tagged,
		}
	elseif toolName == "execute_luau" then
		if loadstring == nil then
			error("loadstring() is not available in this Studio environment.")
		end

		local target = args.target and resolve(state, args.target) or nil
		local serializedSelection = {}
		for _, instance in ipairs(Selection:Get()) do
			table.insert(serializedSelection, Model.serializeInstance(state, instance))
		end

		local environment = {
			math = math,
			string = string,
			table = table,
			ipairs = ipairs,
			pairs = pairs,
			next = next,
			type = type,
			tonumber = tonumber,
			tostring = tostring,
			Color3 = Color3,
			Vector2 = Vector2,
			Vector3 = Vector3,
			UDim = UDim,
			UDim2 = UDim2,
			ctx = {
				readOnly = not args.allowWrites,
				target = args.allowWrites and target or (target and Model.serializeInstance(state, target) or nil),
				selection = args.allowWrites and Selection:Get() or serializedSelection,
				resolve = function(targetRef)
					local instance = Model.resolveTarget(state, targetRef)
					if instance == nil then
						return nil
					end
					if args.allowWrites then
						return instance
					end
					return Model.serializeInstance(state, instance)
				end,
				serialize = function(instance)
					return Model.serializeInstance(state, instance)
				end,
				getSelection = function()
					return Model.getSelection(state)
				end,
			},
		}

		local chunk, loadError = loadstring(args.code)
		if chunk == nil then
			error(loadError)
		end

		if setfenv then
			setfenv(chunk, environment)
		end

		local success, executionResult = pcall(chunk)
		if not success then
			error(executionResult)
		end

		return {
			result = serializeGeneric(state, executionResult),
		}
	elseif toolName == "start_playtest" then
		return {
			supported = false,
			message = "Programmatic playtest control is not exposed consistently across Studio builds yet.",
		}
	elseif toolName == "stop_playtest" then
		return {
			supported = false,
			message = "Programmatic playtest stop is not exposed consistently across Studio builds yet.",
		}
	elseif toolName == "get_playtest_output" then
		return {
			entries = Runtime.getPlaytestOutput(state, args.level, args.maxEntries),
		}
	elseif toolName == "run_ui_smoke_test" then
		local target = args.target and resolve(state, args.target) or Selection:Get()[1]
		if target == nil then
			error("Select a UI root or pass a target before running run_ui_smoke_test.")
		end
		return {
			issues = UI.validateResponsiveness(state, target, args.strict),
			runtimeLogs = args.includeRuntimeLogs and Runtime.getPlaytestOutput(state, "error", 25) or {},
		}
	elseif toolName == "capture_runtime_errors" then
		return {
			errors = Runtime.captureRecentErrors(state, args.sinceSeconds, args.maxEntries),
		}
	end

	error("Unhandled tool: " .. tostring(toolName))
end

return Handlers
