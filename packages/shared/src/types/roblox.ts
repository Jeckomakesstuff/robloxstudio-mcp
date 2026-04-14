import type { JsonValue } from './json.js';

export interface InstanceTarget {
  id?: string;
  path?: string;
}

export interface SerializedInstance extends Required<Pick<InstanceTarget, 'id' | 'path'>> {
  fullName: string;
  name: string;
  className: string;
  parentPath?: string;
  childCount?: number;
  attributes?: Record<string, RobloxPropertyValue>;
  tags?: string[];
  properties?: Record<string, RobloxPropertyValue>;
}

export interface HierarchyNode {
  instance: SerializedInstance;
  children: HierarchyNode[];
}

export interface PlaceInfo {
  placeId?: number;
  placeVersion?: number;
  gameId?: number;
  placeName?: string;
  studioSessionId?: string;
  teamCreateEnabled?: boolean;
  filePath?: string;
}

export interface SelectionInfo {
  count: number;
  items: SerializedInstance[];
}

export interface FileTreeNode {
  name: string;
  path: string;
  kind: 'directory' | 'file';
  children?: FileTreeNode[];
}

export interface FileSearchMatch {
  path: string;
  line?: number;
  column?: number;
  excerpt?: string;
}

export interface ObjectSearchMatch {
  instance: SerializedInstance;
  reason: string;
}

export interface ClassInfo {
  className: string;
  category: 'ui' | 'data' | 'service' | 'script' | 'instance' | 'unknown';
  creatable: boolean;
  suggestedParentClasses: string[];
  summary: string;
  commonProperties: string[];
}

export interface LogEntry {
  id: string;
  timestamp: string;
  level: 'info' | 'warning' | 'error' | 'debug';
  message: string;
  source?: string;
}

export interface ThemeTokenSet {
  colors?: Record<string, RobloxPropertyValue>;
  spacing?: Record<string, number>;
  radii?: Record<string, number>;
  text?: Record<string, RobloxPropertyValue>;
}

export interface UiValidationIssue {
  severity: 'info' | 'warning' | 'error';
  message: string;
  target?: SerializedInstance;
}

export interface StaticScriptCheckIssue {
  severity: 'info' | 'warning' | 'error';
  rule: string;
  message: string;
  line?: number;
  script?: SerializedInstance;
}

export interface Color3Value {
  type: 'Color3';
  hex: string;
  r: number;
  g: number;
  b: number;
}

export interface BrickColorValue {
  type: 'BrickColor';
  name: string;
  number: number;
}

export interface EnumValue {
  type: 'Enum';
  enumType: string;
  value: string;
}

export interface UDimValue {
  type: 'UDim';
  scale: number;
  offset: number;
}

export interface UDim2Value {
  type: 'UDim2';
  xScale: number;
  xOffset: number;
  yScale: number;
  yOffset: number;
}

export interface Vector2Value {
  type: 'Vector2';
  x: number;
  y: number;
}

export interface Vector3Value {
  type: 'Vector3';
  x: number;
  y: number;
  z: number;
}

export interface RectValue {
  type: 'Rect';
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface NumberRangeValue {
  type: 'NumberRange';
  min: number;
  max: number;
}

export interface NumberSequenceValue {
  type: 'NumberSequence';
  keypoints: Array<{
    time: number;
    value: number;
    envelope?: number;
  }>;
}

export interface ColorSequenceValue {
  type: 'ColorSequence';
  keypoints: Array<{
    time: number;
    value: Color3Value;
  }>;
}

export type RobloxTypedValue =
  | Color3Value
  | BrickColorValue
  | EnumValue
  | UDimValue
  | UDim2Value
  | Vector2Value
  | Vector3Value
  | RectValue
  | NumberRangeValue
  | NumberSequenceValue
  | ColorSequenceValue;

export type RobloxPropertyValue = JsonValue | RobloxTypedValue;

export interface ObjectSpec {
  className: string;
  name?: string;
  parent?: InstanceTarget;
  properties?: Record<string, RobloxPropertyValue>;
  attributes?: Record<string, RobloxPropertyValue>;
  tags?: string[];
  children?: ObjectSpec[];
}

export interface RelativePropertySpec {
  axis?: 'x' | 'y' | 'z' | 'xy' | 'all';
  mode: 'copy' | 'sum' | 'difference' | 'scale' | 'center';
  sourceTarget?: InstanceTarget;
  sourceProperty?: string;
  factor?: number;
  offset?: number;
}

export interface CalculatedPropertySpec {
  mode: 'sum' | 'difference' | 'multiply' | 'divide' | 'clamp';
  sourceProperty: string;
  sourceTarget?: InstanceTarget;
  factor?: number;
  offset?: number;
  min?: number;
  max?: number;
}

export interface UiLayoutSpec {
  kind: 'list' | 'grid' | 'page' | 'padding' | 'aspect' | 'scale';
  properties?: Record<string, RobloxPropertyValue>;
}

export interface UiComponentSpec {
  type:
    | 'panel'
    | 'button'
    | 'label'
    | 'image'
    | 'scroll'
    | 'list'
    | 'card'
    | 'modal'
    | 'inventory_slot'
    | 'shop_item'
    | 'settings_row';
  name?: string;
  text?: string;
  parent?: InstanceTarget;
  properties?: Record<string, RobloxPropertyValue>;
  tokens?: ThemeTokenSet;
}

export interface RuntimeErrorCapture {
  errors: LogEntry[];
}
