import { AppError } from '../core/errors';
import { viewOf } from '../domain/location';
import type { SignUpInput } from '../domain/schemas';
import type { ChatRequest, Message, Profile } from '../domain/types';
import type { Repository, RequestView } from './repository';

type Seed = [string, string, string, Profile['role'], Profile['topic'], string, string | null];
const SEEDS: Seed[] = [
  ['u1', 'Mingming', '🐱', 'listen', 'trabaho', 'PH', 'CAV'],
  ['u2', 'Tahimik', '🐼', 'share', 'pamilya', 'PH', 'CAV'],
  ['u3', 'Kuya J', '🦊', 'listen', 'pag-ibig', 'PH', 'CEB'],
  ['u4', 'Sinag', '🐨', 'share', 'pag-aaral', 'PH', 'PAM'],
  ['u5', 'Hiraya', '🐰', 'listen', 'pera', 'JP', null],
];

const demoUser = ([id, displayName, avatar, role, topic, countryCode, provinceCode]: Seed): Profile => ({
  id, displayName, avatar, role, topic, countryCode, provinceCode,
  accountType: 'personal', visible: true, idStatus: 'verified', address: null, showAddress: false,
});

/** In-memory na "server". Nawawala ang data kapag ni-reload ang app. */
export class DemoRepository implements Repository {
  private users = new Map<string, Profile>(SEEDS.map((s) => [s[0], demoUser(s)]));
  private requests: ChatRequest[] = [];
  private messages: Message[] = [];
  private blocks: [string, string][] = [];
  private reports: { from: string; about: string; reason: string }[] = [];
  private seq = 0;

  private nextId = (prefix: string) => `${prefix}${++this.seq}`;

  private user(id: string): Profile {
    const u = this.users.get(id);
    if (!u) throw new AppError('NOT_FOUND', 'Hindi nahanap ang user.');
    return u;
  }

  private blocked(a: string, b: string) {
    return this.blocks.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
  }

  private requestFor(me: string, requestId: string): ChatRequest {
    const r = this.requests.find((x) => x.id === requestId);
    const mine = r && (r.fromId === me || r.toId === me);
    if (!r || !mine || this.blocked(r.fromId, r.toId)) {
      throw new AppError('NOT_FOUND', 'Hindi available ang usapang ito.');
    }
    return r;
  }

  async signUp(input: SignUpInput) {
    const { birthdate: _notStored, ...rest } = input;
    const profile: Profile = { ...rest, id: 'me', visible: false, idStatus: 'pending' };
    this.users.set(profile.id, profile);
    // Isang sample na papasok na request para makita ang accept flow.
    this.requests = [{ id: this.nextId('r'), fromId: 'u2', toId: 'me', status: 'pending' }];
    this.messages = [];
    this.blocks = [];
    return profile;
  }

  async verifyId(me: string) {
    const u = { ...this.user(me), idStatus: 'verified' as const };
    this.users.set(me, u);
    return u;
  }

  async setVisibility(me: string, visible: boolean) {
    const u = { ...this.user(me), visible };
    this.users.set(me, u);
    return u;
  }

  async listPins(me: string) {
    const viewer = this.user(me);
    return [...this.users.values()]
      .filter((u) => u.id !== me && u.visible && !this.blocked(me, u.id))
      .map((u) => ({
        id: u.id,
        displayName: u.displayName,
        avatar: u.avatar,
        role: u.role,
        accountType: u.accountType,
        topic: u.topic,
        address: u.accountType === 'business' && u.showAddress ? u.address : null,
        ...viewOf(viewer, u),
      }));
  }

  async sendRequest(me: string, toId: string) {
    if (me === toId) throw new AppError('VALIDATION', 'Hindi ka pwedeng mag-request sa sarili mo.');
    const other = this.user(toId);
    if (!other.visible || this.blocked(me, toId)) {
      throw new AppError('NOT_FOUND', 'Hindi available ang user.');
    }
    const open = this.requests.find(
      (r) => r.status !== 'declined' &&
        ((r.fromId === me && r.toId === toId) || (r.fromId === toId && r.toId === me)),
    );
    if (open) throw new AppError('CONFLICT', 'May request o usapan na kayo. Tingnan sa Inbox.');
    // Demo: agad tinatanggap ng sample users para masubukan ang chat.
    const r: ChatRequest = { id: this.nextId('r'), fromId: me, toId, status: 'accepted' };
    this.requests.push(r);
    return r;
  }

  async listRequests(me: string): Promise<RequestView[]> {
    return this.requests
      .filter((r) => (r.fromId === me || r.toId === me) && r.status !== 'declined')
      .filter((r) => !this.blocked(r.fromId, r.toId))
      .map((r) => {
        const other = this.user(r.fromId === me ? r.toId : r.fromId);
        return { ...r, otherName: other.displayName, otherAvatar: other.avatar, incoming: r.toId === me };
      });
  }

  async respond(me: string, requestId: string, accept: boolean) {
    const r = this.requestFor(me, requestId);
    if (r.toId !== me) throw new AppError('FORBIDDEN', 'Ang pinadalhan lang ang pwedeng sumagot.');
    if (r.status !== 'pending') throw new AppError('CONFLICT', 'Nasagot na ito.');
    r.status = accept ? 'accepted' : 'declined';
    return { ...r };
  }

  async listMessages(me: string, requestId: string) {
    this.requestFor(me, requestId);
    return this.messages.filter((m) => m.requestId === requestId);
  }

  async sendMessage(me: string, requestId: string, body: string) {
    const r = this.requestFor(me, requestId);
    if (r.status !== 'accepted') throw new AppError('FORBIDDEN', 'Hindi pa tinatanggap ang request.');
    const msg: Message = { id: this.nextId('m'), requestId, senderId: me, body, sentAt: Date.now() };
    this.messages.push(msg);
    const otherId = r.fromId === me ? r.toId : r.fromId;
    this.messages.push({
      id: this.nextId('m'), requestId, senderId: otherId,
      body: '(Demo reply) Nandito ako. Kwento mo lang.', sentAt: Date.now(),
    });
    return msg;
  }

  async block(me: string, otherId: string) {
    this.user(otherId);
    if (!this.blocked(me, otherId)) this.blocks.push([me, otherId]);
  }

  async report(me: string, otherId: string, reason: string) {
    this.user(otherId);
    this.reports.push({ from: me, about: otherId, reason });
  }
}
