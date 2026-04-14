local ScriptEditorService = game:GetService("ScriptEditorService")

local Scripts = {}

local templates = {
	module_service = [[
local %SERVICE_NAME% = {}
%SERVICE_NAME%.__index = %SERVICE_NAME%

function %SERVICE_NAME%.new()
	local self = setmetatable({}, %SERVICE_NAME%)
	return self
end

return %SERVICE_NAME%
]],
	local_controller = [[
local controller = {}

function controller.start()
	-- Connect UI or player-facing client behavior here.
end

return controller
]],
	ui_button_handler = [[
local button = script.Parent

button.Activated:Connect(function()
	print("%BUTTON_NAME% clicked")
end)
]],
	settings_store = [[
local SettingsStore = {}

SettingsStore.defaults = {
	musicEnabled = true,
	sfxEnabled = true,
}

return SettingsStore
]],
	remote_wrapper = [[
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Remotes = {}
Remotes.%REMOTE_NAME% = ReplicatedStorage:WaitForChild("%REMOTE_NAME%")

return Remotes
]],
}

local function isScriptLike(instance)
	return instance:IsA("Script") or instance:IsA("LocalScript") or instance:IsA("ModuleScript")
end

local function splitLines(source)
	return string.split(source, "\n")
end

local function joinLines(lines)
	return table.concat(lines, "\n")
end

function Scripts.getSource(scriptInstance)
	assert(isScriptLike(scriptInstance), "Target must be a Script, LocalScript, or ModuleScript.")

	local success, source = pcall(function()
		return scriptInstance.Source
	end)

	if success then
		return source
	end

	error(source)
end

function Scripts.setSource(scriptInstance, newSource)
	assert(isScriptLike(scriptInstance), "Target must be a Script, LocalScript, or ModuleScript.")

	local updated = false
	local success, result = pcall(function()
		return ScriptEditorService:UpdateSourceAsync(scriptInstance, function()
			updated = true
			return newSource
		end)
	end)

	if success and updated then
		return {
			ok = true,
			lineCount = #splitLines(newSource),
		}
	end

	local directSuccess, directError = pcall(function()
		scriptInstance.Source = newSource
	end)

	if not directSuccess then
		error(result or directError)
	end

	return {
		ok = true,
		lineCount = #splitLines(newSource),
	}
end

function Scripts.editLines(scriptInstance, startLine, endLine, newLines)
	local source = Scripts.getSource(scriptInstance)
	local lines = splitLines(source)
	local replacement = table.clone(newLines)

	for index = endLine, startLine, -1 do
		table.remove(lines, index)
	end

	for index = #replacement, 1, -1 do
		table.insert(lines, startLine, replacement[index])
	end

	return Scripts.setSource(scriptInstance, joinLines(lines))
end

function Scripts.insertLines(scriptInstance, lineNumber, newLines)
	local source = Scripts.getSource(scriptInstance)
	local lines = splitLines(source)

	for index = #newLines, 1, -1 do
		table.insert(lines, lineNumber, newLines[index])
	end

	return Scripts.setSource(scriptInstance, joinLines(lines))
end

function Scripts.deleteLines(scriptInstance, startLine, endLine)
	local source = Scripts.getSource(scriptInstance)
	local lines = splitLines(source)

	for index = endLine, startLine, -1 do
		table.remove(lines, index)
	end

	return Scripts.setSource(scriptInstance, joinLines(lines))
end

function Scripts.searchReplace(root, query, replacement, caseSensitive, useRegex, dryRun)
	local changedScripts = {}
	local lowerQuery = string.lower(query)

	for _, instance in ipairs(root:GetDescendants()) do
		if isScriptLike(instance) then
			local source = Scripts.getSource(instance)
			local haystack = caseSensitive and source or string.lower(source)
			local needle = caseSensitive and query or lowerQuery
			local matched = false
			local updatedSource = source

			if useRegex then
				updatedSource, matched = string.gsub(source, query, replacement)
				matched = matched > 0
			else
				local startIndex = string.find(haystack, needle, 1, true)
				matched = startIndex ~= nil
				if matched then
					updatedSource = string.gsub(source, query, replacement)
				end
			end

			if matched then
				table.insert(changedScripts, {
					name = instance.Name,
					path = instance:GetFullName(),
					className = instance.ClassName,
				})

				if not dryRun then
					Scripts.setSource(instance, updatedSource)
				end
			end
		end
	end

	return {
		dryRun = dryRun,
		matches = changedScripts,
	}
end

function Scripts.createFromTemplate(parent, templateName, scriptName, variables)
	local template = templates[templateName]
	if not template then
		error("Unknown script template: " .. tostring(templateName))
	end

	local className
	if templateName == "local_controller" or templateName == "ui_button_handler" then
		className = "LocalScript"
	else
		className = "ModuleScript"
	end
	local scriptInstance = Instance.new(className)
	scriptInstance.Name = scriptName
	scriptInstance.Parent = parent

	local source = template
	for key, value in pairs(variables or {}) do
		source = string.gsub(source, "%%" .. string.upper(key) .. "%%", value)
	end
	source = string.gsub(source, "%%SERVICE_NAME%%", scriptName)
	source = string.gsub(source, "%%BUTTON_NAME%%", scriptName)
	source = string.gsub(source, "%%REMOTE_NAME%%", scriptName)

	Scripts.setSource(scriptInstance, source)
	return scriptInstance
end

function Scripts.runStaticChecks(root)
	local issues = {}

	local function push(rule, severity, message, scriptInstance, line)
		table.insert(issues, {
			rule = rule,
			severity = severity,
			message = message,
			line = line,
			script = scriptInstance,
		})
	end

	for _, instance in ipairs(root:GetDescendants()) do
		if isScriptLike(instance) then
			local source = Scripts.getSource(instance)
			local lines = splitLines(source)

			for index, line in ipairs(lines) do
				if string.find(line, "while true do", 1, true) and not string.find(source, "task.wait", 1, true) then
					push("tight_loop", "warning", "Possible infinite loop without task.wait().", instance, index)
				end

				if string.find(line, "wait(", 1, true) then
					push("legacy_wait", "info", "Prefer task.wait() over wait() in new code.", instance, index)
				end

				if string.find(line, ":FireServer(", 1, true) and instance:IsA("Script") then
					push("server_remote_usage", "warning", "Server scripts usually should not call FireServer().", instance, index)
				end

				if string.find(line, ":InvokeServer(", 1, true) then
					push("blocking_remote", "warning", "RemoteFunction calls can block UI flow. Consider timeout or async patterns.", instance, index)
				end
			end
		end
	end

	return issues
end

return Scripts
