import type { StructuredError } from './errors.js';
import type { JsonObject, JsonValue } from '../types/json.js';
import type { LogEntry, PlaceInfo, SelectionInfo } from '../types/roblox.js';

export const pluginCommandNames = [
  'get_place_info',
  'get_project_structure',
  'get_services',
  'search_objects',
  'get_instance_properties',
  'get_instance_children',
  'search_by_property',
  'get_selection',
  'create_object',
  'create_object_with_properties',
  'mass_create_objects',
  'delete_object',
  'clone_instance',
  'smart_duplicate',
  'reparent_instance',
  'set_property',
  'mass_set_property',
  'mass_get_property',
  'set_relative_property',
  'set_calculated_property',
  'create_ui_screen',
  'create_ui_component',
  'update_ui_layout',
  'apply_ui_theme',
  'generate_hud_scaffold',
  'generate_shop_ui',
  'generate_inventory_ui',
  'generate_settings_ui',
  'validate_ui_responsiveness',
  'normalize_ui_naming',
  'convert_selection_to_component',
  'get_script_source',
  'set_script_source',
  'edit_script_lines',
  'insert_script_lines',
  'delete_script_lines',
  'search_replace_scripts',
  'create_script_from_template',
  'run_static_script_checks',
  'get_attribute',
  'set_attribute',
  'get_attributes',
  'delete_attribute',
  'get_tags',
  'add_tag',
  'remove_tag',
  'get_tagged',
  'execute_luau',
  'start_playtest',
  'stop_playtest',
  'get_playtest_output',
  'run_ui_smoke_test',
  'capture_runtime_errors',
] as const;

export type PluginCommandName = (typeof pluginCommandNames)[number];

export interface PluginPolicySnapshot {
  readOnly: boolean;
  dangerousToolsEnabled: boolean;
  confirmationMode: 'off' | 'explicit';
  debug: boolean;
  commandTimeoutMs: number;
}

export interface PluginRegistrationRequest {
  installationId: string;
  pluginVersion: string;
  protocolVersion: string;
  studioVersion?: string;
  capabilities: string[];
  placeInfo?: PlaceInfo;
  debug?: boolean;
}

export interface PluginRegistrationResponse {
  ok: true;
  sessionId: string;
  serverVersion: string;
  protocolVersion: string;
  compatible: boolean;
  compatibilityMessage?: string;
  heartbeatIntervalMs: number;
  pollIntervalMs: number;
  maxPollWaitMs: number;
  commandTimeoutMs: number;
  policy: PluginPolicySnapshot;
}

export interface PluginHeartbeatRequest {
  sessionId: string;
  installationId: string;
  placeInfo?: PlaceInfo;
  selection?: SelectionInfo;
  recentLogs?: LogEntry[];
}

export interface PluginHeartbeatResponse {
  ok: true;
  status: 'active' | 'reauthenticate';
  policy?: PluginPolicySnapshot;
  message?: string;
}

export interface PluginPollRequest {
  sessionId: string;
  installationId: string;
  maxCommands?: number;
}

export interface PluginCommandEnvelope {
  commandId: string;
  toolName: PluginCommandName;
  issuedAt: string;
  timeoutMs: number;
  args: JsonObject;
  dryRun: boolean;
  policy: PluginPolicySnapshot;
}

export interface PluginPollResponse {
  ok: true;
  commands: PluginCommandEnvelope[];
  retryAfterMs: number;
  serverTime: string;
}

export interface PluginCommandResult {
  sessionId: string;
  installationId: string;
  commandId: string;
  ok: boolean;
  data?: JsonValue;
  error?: StructuredError;
  warnings?: string[];
  diagnostics?: JsonObject;
  durationMs: number;
  finishedAt: string;
}
