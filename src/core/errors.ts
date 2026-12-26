export type ErrorCode =
  | 'VALIDATION' | 'UNAUTHENTICATED' | 'FORBIDDEN' | 'NOT_FOUND'
  | 'CONFLICT' | 'RATE_LIMITED' | 'TIMEOUT' | 'NETWORK' | 'UNKNOWN';

/** Lahat ng error na umaabot sa UI ay ganito. `message` ay ligtas ipakita sa user. */
export class AppError extends Error {
  readonly code: ErrorCode;
  constructor(code: ErrorCode, message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'AppError';
    this.code = code;
  }
  get retryable(): boolean {
    return this.code === 'NETWORK' || this.code === 'TIMEOUT';
  }
}

export function toAppError(e: unknown): AppError {
  if (e instanceof AppError) return e;
  // Huwag ipakita ang internal na detalye sa user.
  return new AppError('UNKNOWN', 'May hindi inaasahang problema. Subukan ulit.', { cause: e });
}
