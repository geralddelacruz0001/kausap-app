import type { SignUpInput } from '../domain/schemas';
import type { ChatRequest, Message, Profile, PublicPin } from '../domain/types';

export type RequestView = ChatRequest & { otherName: string; otherAvatar: string; incoming: boolean };

/** Palitan ang DemoRepository ng SupabaseRepository na sumusunod dito; hindi magbabago ang UI. */
export interface Repository {
  signUp(input: SignUpInput): Promise<Profile>;
  verifyId(me: string): Promise<Profile>;
  setVisibility(me: string, visible: boolean): Promise<Profile>;
  listPins(me: string): Promise<PublicPin[]>;
  sendRequest(me: string, toId: string): Promise<ChatRequest>;
  listRequests(me: string): Promise<RequestView[]>;
  respond(me: string, requestId: string, accept: boolean): Promise<ChatRequest>;
  listMessages(me: string, requestId: string): Promise<Message[]>;
  sendMessage(me: string, requestId: string, body: string): Promise<Message>;
  block(me: string, otherId: string): Promise<void>;
  report(me: string, otherId: string, reason: string): Promise<void>;
}
