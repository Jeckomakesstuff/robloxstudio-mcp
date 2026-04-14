local CollectionService = game:GetService("CollectionService")
local ChangeHistoryService = game:GetService("ChangeHistoryService")

local Properties = {}

local function round(value)
	return math.floor(value * 1000 + 0.5) / 1000
end

local function color3ToHex(color)
	return string.format("#%02x%02x%02x", color.R * 255, color.G * 255, color.B * 255)
end

function Properties.serializeValue(value)
	local valueType = typeof(value)

	if valueType == "Color3" then
		return {
			type = "Color3",
			hex = color3ToHex(value),
			r = math.floor(value.R * 255 + 0.5),
			g = math.floor(value.G * 255 + 0.5),
			b = math.floor(value.B * 255 + 0.5),
		}
	elseif valueType == "BrickColor" then
		return {
			type = "BrickColor",
			name = value.Name,
			number = value.Number,
		}
	elseif valueType == "EnumItem" then
		return {
			type = "Enum",
			enumType = tostring(value.EnumType),
			value = value.Name,
		}
	elseif valueType == "UDim" then
		return {
			type = "UDim",
			scale = value.Scale,
			offset = value.Offset,
		}
	elseif valueType == "UDim2" then
		return {
			type = "UDim2",
			xScale = value.X.Scale,
			xOffset = value.X.Offset,
			yScale = value.Y.Scale,
			yOffset = value.Y.Offset,
		}
	elseif valueType == "Vector2" then
		return {
			type = "Vector2",
			x = value.X,
			y = value.Y,
		}
	elseif valueType == "Vector3" then
		return {
			type = "Vector3",
			x = value.X,
			y = value.Y,
			z = value.Z,
		}
	elseif valueType == "Rect" then
		return {
			type = "Rect",
			minX = value.Min.X,
			minY = value.Min.Y,
			maxX = value.Max.X,
			maxY = value.Max.Y,
		}
	elseif valueType == "NumberRange" then
		return {
			type = "NumberRange",
			min = value.Min,
			max = value.Max,
		}
	elseif valueType == "NumberSequence" then
		local keypoints = {}
		for _, keypoint in ipairs(value.Keypoints) do
			table.insert(keypoints, {
				time = keypoint.Time,
				value = keypoint.Value,
				envelope = keypoint.Envelope,
			})
		end
		return {
			type = "NumberSequence",
			keypoints = keypoints,
		}
	elseif valueType == "ColorSequence" then
		local keypoints = {}
		for _, keypoint in ipairs(value.Keypoints) do
			table.insert(keypoints, {
				time = keypoint.Time,
				value = Properties.serializeValue(keypoint.Value),
			})
		end
		return {
			type = "ColorSequence",
			keypoints = keypoints,
		}
	end

	return value
end

function Properties.deserializeValue(value)
	if type(value) ~= "table" or value.type == nil then
		return value
	end

	if value.type == "Color3" then
		return Color3.fromRGB(value.r or 255, value.g or 255, value.b or 255)
	elseif value.type == "BrickColor" then
		return BrickColor.new(value.number or value.name)
	elseif value.type == "Enum" then
		local enumTable = Enum[value.enumType]
		if enumTable then
			return enumTable[value.value]
		end
	elseif value.type == "UDim" then
		return UDim.new(value.scale or 0, value.offset or 0)
	elseif value.type == "UDim2" then
		return UDim2.new(value.xScale or 0, value.xOffset or 0, value.yScale or 0, value.yOffset or 0)
	elseif value.type == "Vector2" then
		return Vector2.new(value.x or 0, value.y or 0)
	elseif value.type == "Vector3" then
		return Vector3.new(value.x or 0, value.y or 0, value.z or 0)
	elseif value.type == "Rect" then
		return Rect.new(value.minX or 0, value.minY or 0, value.maxX or 0, value.maxY or 0)
	elseif value.type == "NumberRange" then
		return NumberRange.new(value.min or 0, value.max or 0)
	elseif value.type == "NumberSequence" then
		local keypoints = {}
		for _, keypoint in ipairs(value.keypoints or {}) do
			table.insert(keypoints, NumberSequenceKeypoint.new(keypoint.time, keypoint.value, keypoint.envelope or 0))
		end
		return NumberSequence.new(keypoints)
	elseif value.type == "ColorSequence" then
		local keypoints = {}
		for _, keypoint in ipairs(value.keypoints or {}) do
			table.insert(keypoints, ColorSequenceKeypoint.new(keypoint.time, Properties.deserializeValue(keypoint.value)))
		end
		return ColorSequence.new(keypoints)
	end

	return value
end

function Properties.getProperty(instance, propertyName)
	local success, value = pcall(function()
		return instance[propertyName]
	end)

	if not success then
		return nil
	end

	return Properties.serializeValue(value)
end

function Properties.setProperty(instance, propertyName, value)
	local decoded = Properties.deserializeValue(value)
	local success, errorMessage = pcall(function()
		instance[propertyName] = decoded
	end)

	if not success then
		error(errorMessage)
	end

	return Properties.serializeValue(decoded)
end

function Properties.applyProperties(instance, properties)
	local applied = {}

	for propertyName, value in pairs(properties or {}) do
		applied[propertyName] = Properties.setProperty(instance, propertyName, value)
	end

	return applied
end

function Properties.getAttributes(instance)
	local raw = instance:GetAttributes()
	local serialized = {}
	for name, value in pairs(raw) do
		serialized[name] = Properties.serializeValue(value)
	end
	return serialized
end

function Properties.applyAttributes(instance, attributes)
	for name, value in pairs(attributes or {}) do
		instance:SetAttribute(name, Properties.deserializeValue(value))
	end
end

function Properties.getTags(instance)
	return CollectionService:GetTags(instance)
end

function Properties.applyTags(instance, tags)
	for _, tag in ipairs(tags or {}) do
		CollectionService:AddTag(instance, tag)
	end
end

local function transformScalar(source, mode, factor, offset, minimum, maximum)
	local result = source

	if mode == "copy" then
		result = source
	elseif mode == "sum" then
		result = source + offset
	elseif mode == "difference" then
		result = source - offset
	elseif mode == "scale" or mode == "multiply" then
		result = source * factor + offset
	elseif mode == "divide" then
		result = source / math.max(factor, 0.0001) + offset
	elseif mode == "center" then
		result = source * 0.5 + offset
	elseif mode == "clamp" then
		result = math.clamp(source * factor + offset, minimum, maximum)
	end

	return round(result)
end

function Properties.computeRelative(sourceValue, spec)
	local factor = spec.factor or 1
	local offset = spec.offset or 0
	local mode = spec.mode

	if typeof(sourceValue) == "number" then
		return transformScalar(sourceValue, mode, factor, offset, spec.min or -math.huge, spec.max or math.huge)
	elseif typeof(sourceValue) == "Vector2" then
		return Vector2.new(
			transformScalar(sourceValue.X, mode, factor, offset, -math.huge, math.huge),
			transformScalar(sourceValue.Y, mode, factor, offset, -math.huge, math.huge)
		)
	elseif typeof(sourceValue) == "Vector3" then
		return Vector3.new(
			transformScalar(sourceValue.X, mode, factor, offset, -math.huge, math.huge),
			transformScalar(sourceValue.Y, mode, factor, offset, -math.huge, math.huge),
			transformScalar(sourceValue.Z, mode, factor, offset, -math.huge, math.huge)
		)
	elseif typeof(sourceValue) == "UDim2" then
		return UDim2.new(
			transformScalar(sourceValue.X.Scale, mode, factor, 0, -math.huge, math.huge),
			transformScalar(sourceValue.X.Offset, mode, factor, offset, -math.huge, math.huge),
			transformScalar(sourceValue.Y.Scale, mode, factor, 0, -math.huge, math.huge),
			transformScalar(sourceValue.Y.Offset, mode, factor, offset, -math.huge, math.huge)
		)
	elseif typeof(sourceValue) == "UDim" then
		return UDim.new(
			transformScalar(sourceValue.Scale, mode, factor, 0, -math.huge, math.huge),
			transformScalar(sourceValue.Offset, mode, factor, offset, -math.huge, math.huge)
		)
	end

	return sourceValue
end

function Properties.computeCalculated(sourceValue, calculation)
	local factor = calculation.factor or 1
	local offset = calculation.offset or 0
	local minimum = calculation.min or -math.huge
	local maximum = calculation.max or math.huge
	local mode = calculation.mode

	if typeof(sourceValue) == "number" then
		return transformScalar(sourceValue, mode, factor, offset, minimum, maximum)
	end

	return sourceValue
end

function Properties.markWaypoint(label)
	pcall(function()
		ChangeHistoryService:SetWaypoint(label)
	end)
end

return Properties
