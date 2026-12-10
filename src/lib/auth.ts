import { createHash, timingSafeEqual } from 'node:crypto';

type Env = Record<string, string | undefined>;

function digest(value: string): Buffer {
  return createHash('sha256').update(value).digest();
}

function reject(status: number, error: string, message: string, headers?: Record<string, string>): Response {
  return Response.json({ success: false, error, message }, { status, headers });
}

/**
 * Guard for routes that change registry data (create, update, delete).
 *
 * - With API_SECRET_KEY set, the request must carry `Authorization: Bearer <key>`.
 * - With no key and NODE_ENV=production, writes are refused so a deployment is never
 *   writable by accident.
 * - With no key outside production (local development), writes are allowed.
 *
 * Returns a Response to send back when the write is not allowed, or null when it is.
 */
export function authorizeWrite(request: Request, env: Env = process.env): Response | null {
  const secret = env.API_SECRET_KEY;

  if (!secret) {
    if (env.NODE_ENV === 'production') {
      return reject(
        503,
        'Writes are disabled',
        'Set API_SECRET_KEY on the server to enable POST, PATCH and DELETE.',
      );
    }
    return null;
  }

  const header = request.headers.get('authorization') ?? '';
  const match = /^Bearer\s+(.+)$/i.exec(header);
  const supplied = match ? match[1].trim() : '';

  if (!timingSafeEqual(digest(supplied), digest(secret))) {
    return reject(401, 'Unauthorized', 'Send the server API key as "Authorization: Bearer <key>".', {
      'WWW-Authenticate': 'Bearer',
    });
  }

  return null;
}
