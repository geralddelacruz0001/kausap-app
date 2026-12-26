import type { ZodType } from 'zod';
import { AppError, toAppError } from './errors';
import type { Logger } from './logger';

export type Actor = { id: string; idStatus: 'pending' | 'verified' };
export type Context = { endpoint: string; requestId: string; input: unknown; actor: Actor | null };
export type Next = (ctx: Context) => Promise<unknown>;
export type Middleware = (ctx: Context, next: Next) => Promise<unknown>;

export function compose(stack: Middleware[], handler: Next): Next {
  return stack.reduceRight<Next>((next, mw) => (ctx) => mw(ctx, next), handler);
}

export const errorMapping: Middleware = async (ctx, next) => {
  try {
    return await next(ctx);
  } catch (e) {
    throw toAppError(e);
  }
};

export const logging = (log: Logger, now: () => number = Date.now): Middleware =>
  async (ctx, next) => {
    const start = now();
    const base = { requestId: ctx.requestId, endpoint: ctx.endpoint };
    try {
      const result = await next(ctx);
      log({ ...base, ms: now() - start, ok: true });
      return result;
    } catch (e) {
      log({ ...base, ms: now() - start, ok: false, code: toAppError(e).code });
      throw e;
    }
  };

export type Access = 'public' | 'user' | 'verified';

export const requireAccess = (access: Access): Middleware => async (ctx, next) => {
  if (access !== 'public' && !ctx.actor) {
    throw new AppError('UNAUTHENTICATED', 'Mag-sign up muna.');
  }
  if (access === 'verified' && ctx.actor?.idStatus !== 'verified') {
    throw new AppError('FORBIDDEN', 'Kailangang verified ang ID mo para magawa ito.');
  }
  return next(ctx);
};

export const validate = (schema: ZodType): Middleware => async (ctx, next) => {
  const parsed = schema.safeParse(ctx.input);
  if (!parsed.success) {
    throw new AppError('VALIDATION', parsed.error.issues[0]?.message ?? 'Mali ang input.');
  }
  return next({ ...ctx, input: parsed.data });
};

/** Panlaban sa spam sa client. Ang totoong limit ay nasa server (tingnan ang supabase/schema.sql). */
export const rateLimit = (max: number, windowMs: number, now: () => number = Date.now): Middleware => {
  const hits = new Map<string, number[]>();
  return async (ctx, next) => {
    const key = `${ctx.actor?.id ?? 'anon'}:${ctx.endpoint}`;
    const t = now();
    const recent = (hits.get(key) ?? []).filter((x) => t - x < windowMs);
    if (recent.length >= max) {
      throw new AppError('RATE_LIMITED', 'Sobrang bilis. Maghintay sandali.');
    }
    hits.set(key, [...recent, t]);
    return next(ctx);
  };
};

export const timeout = (ms: number): Middleware => async (ctx, next) => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      next(ctx),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new AppError('TIMEOUT', 'Matagal sumagot ang server.')), ms);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
};

/** Para lang sa mga pagbasa. Huwag gamitin sa pagsulat para walang madobleng record. */
export const retry = (attempts: number, delayMs = 300): Middleware => async (ctx, next) => {
  for (let i = 1; ; i++) {
    try {
      return await next(ctx);
    } catch (e) {
      if (i >= attempts || !toAppError(e).retryable) throw e;
      await new Promise((r) => setTimeout(r, delayMs * i));
    }
  }
};
