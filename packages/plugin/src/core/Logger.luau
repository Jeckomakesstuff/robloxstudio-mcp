local Logger = {}
Logger.__index = Logger

function Logger.new(capacity)
	local self = setmetatable({}, Logger)
	self.capacity = capacity or 200
	self.entries = {}
	return self
end

function Logger:push(level, message, source)
	local entry = {
		id = game:GetService("HttpService"):GenerateGUID(false),
		timestamp = DateTime.now():ToIsoDate(),
		unixTime = os.time(),
		level = level,
		message = message,
		source = source or "plugin",
	}

	table.insert(self.entries, entry)
	if #self.entries > self.capacity then
		table.remove(self.entries, 1)
	end

	print(string.format("[RobloxStudioMcp][%s] %s", string.upper(level), message))
	return entry
end

function Logger:recent(limit)
	local count = limit or #self.entries
	local startIndex = math.max(1, #self.entries - count + 1)
	local result = {}

	for index = startIndex, #self.entries do
		table.insert(result, self.entries[index])
	end

	return result
end

return Logger
