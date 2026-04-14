import type { JsonObject } from '../types/json.js';

export const errorCodes = [
  'bad_request',
  'not_found',
  'plugin_not_connected',
  'plugin_incompatible',
  'tool_disabled',
  'validation_failed',
  'command_timeout',
  'rate_limited',
  'read_only',
  'destructive_confirmation_required',
  'dangerous_tool_blocked',
  'plugin_execution_failed',
  'internal_error',
  'unsupported_operation',
] as const;

export type ErrorCode = (typeof errorCodes)[number];

export interface StructuredError {
  code: ErrorCode;
  message: string;
  details?: JsonObject;
  retryable?: boolean;
  suggestedAction?: string;
}
