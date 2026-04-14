import type { ErrorCode, JsonObject, StructuredError } from '@roblox-studio-mcp/shared';

export class RobloxStudioMcpError extends Error {
  readonly code: ErrorCode;
  readonly statusCode: number;
  readonly details?: JsonObject;
  readonly retryable: boolean;

  constructor(
    code: ErrorCode,
    message: string,
    options: {
      statusCode?: number;
      details?: JsonObject;
      retryable?: boolean;
      cause?: unknown;
    } = {},
  ) {
    super(message, { cause: options.cause });
    this.name = 'RobloxStudioMcpError';
    this.code = code;
    this.statusCode = options.statusCode ?? 500;
    this.details = options.details;
    this.retryable = options.retryable ?? false;
  }
}

export function toStructuredError(error: unknown): StructuredError {
  if (error instanceof RobloxStudioMcpError) {
    return {
      code: error.code,
      message: error.message,
      details: error.details,
      retryable: error.retryable,
    };
  }

  if (error instanceof Error) {
    return {
      code: 'internal_error',
      message: error.message,
      retryable: false,
    };
  }

  return {
    code: 'internal_error',
    message: 'Unknown error',
    retryable: false,
  };
}
