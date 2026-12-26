export type LogEntry = {
  requestId: string;
  endpoint: string;
  ms: number;
  ok: boolean;
  code?: string;
};

/**
 * Metadata lang ang nila-log. HINDI kailanman ang input, chat message,
 * address, o birthdate. Palitan ang sink ng Sentry o katulad sa production.
 */
export type Logger = (entry: LogEntry) => void;

export const consoleLogger: Logger = (e) => {
  const line = `[api] ${e.endpoint} ${e.ok ? 'ok' : e.code} ${e.ms}ms #${e.requestId}`;
  if (e.ok) console.log(line);
  else console.warn(line);
};
