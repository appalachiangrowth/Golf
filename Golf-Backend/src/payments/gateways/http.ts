import { GatewayError } from './gateway.types';

interface Options {
  method?: 'GET' | 'POST' | 'DELETE';
  headers?: Record<string, string>;
  body?: string;
}

const TIMEOUT_MS = 15_000;

/** Reads the provider's short machine code out of an error body (never its free text). */
function errorCode(data: unknown): string {
  const d = data as { errors?: { code?: unknown }[]; details?: { issue?: unknown }[]; name?: unknown; error?: unknown } | null;
  const code = d?.errors?.[0]?.code ?? d?.details?.[0]?.issue ?? d?.name ?? d?.error;
  return typeof code === 'string' && /^[A-Za-z0-9_]{1,60}$/.test(code) ? code : 'unknown';
}

/**
 * JSON request to a payment provider. Network failures, 429 and 5xx are retried once:
 * every write we send carries an idempotency key, so a repeat can't create or charge twice.
 */
export async function providerRequest<T>(url: string, opts: Options = {}): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    let res: Response;
    let data: unknown = null;
    try {
      res = await fetch(url, { ...opts, redirect: 'error', signal: AbortSignal.timeout(TIMEOUT_MS) });
      const text = await res.text();
      if (text) {
        try {
          data = JSON.parse(text);
        } catch {
          if (res.ok) throw new Error('not json');
        }
      }
    } catch {
      if (attempt === 0) continue;
      throw new GatewayError(0, 'unreachable');
    }
    if (res.ok) return data as T;
    if (attempt === 0 && (res.status === 429 || res.status >= 500)) {
      await new Promise((r) => setTimeout(r, 400));
      continue;
    }
    throw new GatewayError(res.status, errorCode(data));
  }
}
