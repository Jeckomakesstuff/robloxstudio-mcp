import type { RequestHandler } from 'express';

import type { ServerConfig } from '../config/load-config.js';
import { RobloxStudioMcpError } from '../utils/errors.js';

interface Bucket {
  count: number;
  resetAt: number;
}

export function createRateLimitMiddleware(config: ServerConfig): RequestHandler {
  const buckets = new Map<string, Bucket>();

  return (request, response, next) => {
    const now = Date.now();
    const key = request.ip || 'local';
    const bucket = buckets.get(key);

    if (!bucket || bucket.resetAt <= now) {
      buckets.set(key, {
        count: 1,
        resetAt: now + config.rateLimitWindowMs,
      });
      return next();
    }

    if (bucket.count >= config.rateLimitMaxRequests) {
      const error = new RobloxStudioMcpError(
        'rate_limited',
        'Too many requests. Slow down and retry shortly.',
        { statusCode: 429, retryable: true },
      );
      return next(error);
    }

    bucket.count += 1;
    return next();
  };
}
