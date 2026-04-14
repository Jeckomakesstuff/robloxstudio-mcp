local Properties = requireModule("core/Properties")

local Selection = game:GetService("Selection")

local Model = {}

local serviceNames = {
	"Workspace",
	"Players",
	"Lighting",
	"ReplicatedStorage",
	"ReplicatedFirst",
	"StarterGui",
	"StarterPack",
	"StarterPlayer",
	"ServerScriptService",
	"ServerStorage",
	"SoundService",
	"TextChatService",
}

local function splitPath(pathString)
	if string.find(pathString, "/", 1, true) then
		return string.split(pathString, "/")
	end

	return string.split(pathString, ".")
end

function Model.getId(state, instance)
	local success, result = pcall(function()
		return instance:GetDebugId(2)
	end)

	if success then
		state.instanceCache[result] = instance
		return result
	end

	local fallback = tostring(instance)
	state.instanceCache[fallback] = instance
	return fallback
end

function Model.getPath(instance)
	local segments = {}
	local current = instance

	while current and current ~= game do
		table.insert(segments, 1, current.Name)
		current = current.Parent
	end

	table.insert(segments, 1, "game")
	return table.concat(segments, "/")
end

function Model.resolveTarget(state, target)
	if target == nil then
		return nil
	end

	if target.id and state.instanceCache[target.id] and state.instanceCache[target.id].Parent then
		return state.instanceCache[target.id]
	end

	if not target.path then
		return nil
	end

	local current = game
	for index, segment in ipairs(splitPath(target.path)) do
		if index == 1 and (segment == "game" or segment == "DataModel") then
			continue
		end

		current = current:FindFirstChild(segment)
		if current == nil then
			return nil
		end
	end

	return current
end

function Model.serializeInstance(state, instance, propertyNames)
	local serialized = {
		id = Model.getId(state, instance),
		path = Model.getPath(instance),
		fullName = instance:GetFullName(),
		name = instance.Name,
		className = instance.ClassName,
		parentPath = instance.Parent and Model.getPath(instance.Parent) or nil,
		childCount = #instance:GetChildren(),
		attributes = Properties.getAttributes(instance),
		tags = Properties.getTags(instance),
	}

	if propertyNames then
		local properties = {}
		for _, propertyName in ipairs(propertyNames) do
			properties[propertyName] = Properties.getProperty(instance, propertyName)
		end
		serialized.properties = properties
	end

	return serialized
end

function Model.serializeTree(state, instance, maxDepth, propertyNames)
	local node = {
		instance = Model.serializeInstance(state, instance, propertyNames),
		children = {},
	}

	if maxDepth <= 0 then
		return node
	end

	for _, child in ipairs(instance:GetChildren()) do
		table.insert(node.children, Model.serializeTree(state, child, maxDepth - 1, propertyNames))
	end

	return node
end

function Model.getServices(state)
	local services = {}
	for _, serviceName in ipairs(serviceNames) do
		local service = game:GetService(serviceName)
		table.insert(services, Model.serializeInstance(state, service))
	end
	return services
end

function Model.getSelection(state)
	local items = {}
	for _, instance in ipairs(Selection:Get()) do
		table.insert(items, Model.serializeInstance(state, instance))
	end
	return {
		count = #items,
		items = items,
	}
end

local function traverse(root, callback)
	callback(root)
	for _, descendant in ipairs(root:GetDescendants()) do
		callback(descendant)
	end
end

function Model.searchObjects(state, root, query, className, limit)
	local results = {}
	local haystack = string.lower(query)

	traverse(root, function(instance)
		if #results >= limit then
			return
		end

		local matchesClass = className == nil or instance.ClassName == className
		local matchesQuery = string.find(string.lower(instance.Name), haystack, 1, true)
			or string.find(string.lower(instance.ClassName), haystack, 1, true)
			or string.find(string.lower(Model.getPath(instance)), haystack, 1, true)

		if matchesClass and matchesQuery then
			table.insert(results, {
				instance = Model.serializeInstance(state, instance),
				reason = "name_or_path_match",
			})
		end
	end)

	return results
end

function Model.searchByProperty(state, root, propertyName, targetValue, contains, className, limit)
	local results = {}

	traverse(root, function(instance)
		if #results >= limit then
			return
		end

		if className and instance.ClassName ~= className then
			return
		end

		local propertyValue = Properties.getProperty(instance, propertyName)
		if propertyValue == nil then
			return
		end

		local serialized = game:GetService("HttpService"):JSONEncode(propertyValue)
		local matched = false

		if targetValue ~= nil then
			matched = serialized == game:GetService("HttpService"):JSONEncode(targetValue)
		elseif contains ~= nil then
			matched = string.find(string.lower(serialized), string.lower(contains), 1, true) ~= nil
		end

		if matched then
			table.insert(results, {
				instance = Model.serializeInstance(state, instance, { propertyName }),
				reason = "property_match",
			})
		end
	end)

	return results
end

return Model
