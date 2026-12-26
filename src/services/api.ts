import type { ZodType, z } from 'zod';
import { consoleLogger, type Logger } from '../core/logger';
import {
  compose, errorMapping, logging, rateLimit, requireAccess, retry, timeout, validate,
  type Access, type Actor, type Middleware,
} from '../core/middleware';
import type { Repository } from '../data/repository';
import * as s from '../domain/schemas';

type Options = { access: Access; read?: boolean; limit?: [max: number, windowMs: number] };

export function createApi(repo: Repository, getActor: () => Actor | null, log: Logger = consoleLogger) {
  let seq = 0;

  function endpoint<S extends ZodType, O>(
    name: string,
    schema: S,
    options: Options,
    handler: (input: z.output<S>, me: string) => Promise<O>,
  ) {
    // Pagkakasunod: error -> log -> access -> rate limit -> validation -> retry/timeout -> handler
    const stack: Middleware[] = [errorMapping, logging(log), requireAccess(options.access)];
    if (options.limit) stack.push(rateLimit(...options.limit));
    stack.push(validate(schema));
    if (options.read) stack.push(retry(3), timeout(8000));
    const run = compose(stack, (ctx) => handler(ctx.input as z.output<S>, ctx.actor?.id ?? ''));
    return (input: z.input<S>) =>
      run({ endpoint: name, requestId: `${Date.now().toString(36)}-${++seq}`, input, actor: getActor() }) as Promise<O>;
  }

  return {
    signUp: endpoint('signUp', s.signUpSchema, { access: 'public', limit: [5, 60_000] }, (i) => repo.signUp(i)),
    verifyId: endpoint('verifyId', s.emptySchema, { access: 'user', limit: [3, 60_000] }, (_, me) => repo.verifyId(me)),
    setVisibility: endpoint('setVisibility', s.visibilitySchema, { access: 'verified' }, (i, me) => repo.setVisibility(me, i.visible)),
    listPins: endpoint('listPins', s.emptySchema, { access: 'user', read: true }, (_, me) => repo.listPins(me)),
    sendRequest: endpoint('sendRequest', s.idSchema, { access: 'verified', limit: [10, 60_000] }, (i, me) => repo.sendRequest(me, i.id)),
    listRequests: endpoint('listRequests', s.emptySchema, { access: 'user', read: true }, (_, me) => repo.listRequests(me)),
    respond: endpoint('respond', s.respondSchema, { access: 'verified' }, (i, me) => repo.respond(me, i.id, i.accept)),
    listMessages: endpoint('listMessages', s.idSchema, { access: 'verified', read: true }, (i, me) => repo.listMessages(me, i.id)),
    sendMessage: endpoint('sendMessage', s.messageSchema, { access: 'verified', limit: [20, 30_000] }, (i, me) => repo.sendMessage(me, i.requestId, i.body)),
    block: endpoint('block', s.idSchema, { access: 'user' }, (i, me) => repo.block(me, i.id)),
    report: endpoint('report', s.reportSchema, { access: 'user', limit: [5, 60_000] }, (i, me) => repo.report(me, i.id, i.reason)),
  };
}

export type Api = ReturnType<typeof createApi>;
