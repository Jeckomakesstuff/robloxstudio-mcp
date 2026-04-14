local HttpService = game:GetService("HttpService")

local Http = {}

local function ensureServerUrl(serverUrl)
	if string.sub(serverUrl, -1) == "/" then
		return string.sub(serverUrl, 1, #serverUrl - 1)
	end

	return serverUrl
end

function Http.requestJson(state, method, requestPath, body)
	local url = ensureServerUrl(state.serverUrl) .. requestPath
	local payload = body and HttpService:JSONEncode(body) or ""

	local success, response = pcall(function()
		return HttpService:RequestAsync({
			Url = url,
			Method = method,
			Headers = {
				["Content-Type"] = "application/json",
			},
			Body = payload,
		})
	end)

	if not success then
		return false, {
			ok = false,
			error = {
				code = "request_failed",
				message = tostring(response),
			},
		}
	end

	if not response.Success then
		local decoded = nil
		pcall(function()
			decoded = HttpService:JSONDecode(response.Body)
		end)

		return false, decoded or {
			ok = false,
			error = {
				code = "http_error",
				message = response.StatusMessage,
				statusCode = response.StatusCode,
			},
		}
	end

	if response.Body == "" then
		return true, {
			ok = true,
		}
	end

	local decodeSuccess, decoded = pcall(function()
		return HttpService:JSONDecode(response.Body)
	end)

	if not decodeSuccess then
		return false, {
			ok = false,
			error = {
				code = "bad_json",
				message = tostring(decoded),
			},
		}
	end

	return true, decoded
end

return Http
