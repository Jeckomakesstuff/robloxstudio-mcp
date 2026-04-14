local LogService = game:GetService("LogService")

local Runtime = {}

local messageTypeToLevel = {
	[Enum.MessageType.MessageInfo] = "info",
	[Enum.MessageType.MessageWarning] = "warning",
	[Enum.MessageType.MessageError] = "error",
	[Enum.MessageType.MessageOutput] = "info",
}

local function pushBounded(list, value, capacity)
	table.insert(list, value)
	if #list > capacity then
		table.remove(list, 1)
	end
end

function Runtime.start(state)
	state.recentLogs = {}
	state.runtimeErrors = {}

	state.logConnection = LogService.MessageOut:Connect(function(message, messageType)
		local level = messageTypeToLevel[messageType] or "info"
		local entry = state.logger:push(level, message, "studio")
		pushBounded(state.recentLogs, entry, 200)

		if level == "error" or level == "warning" then
			pushBounded(state.runtimeErrors, entry, 200)
		end
	end)
end

function Runtime.takeRecentLogs(state, limit)
	local count = math.min(limit or #state.recentLogs, #state.recentLogs)
	local result = {}

	for index = math.max(1, #state.recentLogs - count + 1), #state.recentLogs do
		table.insert(result, state.recentLogs[index])
	end

	return result
end

function Runtime.getPlaytestOutput(state, level, maxEntries)
	local result = {}
	local desiredLevel = level or "all"

	for _, entry in ipairs(state.recentLogs) do
		if desiredLevel == "all" or desiredLevel == entry.level then
			table.insert(result, entry)
		end
	end

	if #result <= maxEntries then
		return result
	end

	local trimmed = {}
	for index = #result - maxEntries + 1, #result do
		table.insert(trimmed, result[index])
	end

	return trimmed
end

function Runtime.captureRecentErrors(state, sinceSeconds, maxEntries)
	local sinceTimestamp = os.time() - (sinceSeconds or 300)
	local result = {}

	for _, entry in ipairs(state.runtimeErrors) do
		if (entry.unixTime or 0) >= sinceTimestamp then
			table.insert(result, entry)
		end
	end

	if #result <= maxEntries then
		return result
	end

	local trimmed = {}
	for index = #result - maxEntries + 1, #result do
		table.insert(trimmed, result[index])
	end

	return trimmed
end

return Runtime
