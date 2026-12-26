import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AppError } from '../src/core/errors';
import { DemoRepository } from '../src/data/demoRepository';
import { viewOf } from '../src/domain/location';
import { needsCrisisHelp } from '../src/domain/safety';
import { ageOn, type SignUpInput } from '../src/domain/schemas';
import type { Actor } from '../src/core/middleware';
import { createApi } from '../src/services/api';

const input: SignUpInput = {
  displayName: 'Bituin', avatar: '🦉', birthdate: '1995-05-05', role: 'share', accountType: 'personal',
  topic: 'trabaho', countryCode: 'PH', provinceCode: 'CAV', address: 'secret street', showAddress: false,
};

function setup() {
  let actor: Actor | null = null;
  const repo = new DemoRepository();
  const api = createApi(repo, () => actor, () => {});
  return { api, repo, login: (s: Actor['idStatus']) => { actor = { id: 'me', idStatus: s }; } };
}
const code = (c: string) => (e: unknown) => e instanceof AppError && e.code === c;

test('18+ lang', async () => {
  assert.equal(ageOn('2008-12-27', new Date(2026, 11, 26)), 17);
  assert.equal(ageOn('2008-12-26', new Date(2026, 11, 26)), 18);
  await assert.rejects(setup().api.signUp({ ...input, birthdate: '2015-01-01' }), code('VALIDATION'));
});

test('personal account ay hindi pwedeng magpakita ng address', async () => {
  await assert.rejects(setup().api.signUp({ ...input, showAddress: true }), code('VALIDATION'));
});

test('access control: walang login, at hindi pa verified', async () => {
  const { api, login } = setup();
  await assert.rejects(api.listPins({}), code('UNAUTHENTICATED'));
  await api.signUp(input);
  login('pending');
  await assert.rejects(api.sendRequest({ id: 'u1' }), code('FORBIDDEN'));
});

test('lokasyon: detalye lang kapag parehong probinsya', () => {
  const me = { countryCode: 'PH', provinceCode: 'CAV' };
  assert.equal(viewOf(me, { id: 'a', countryCode: 'PH', provinceCode: 'CAV' }).areaLabel, 'Same province');
  const cebu = viewOf(me, { id: 'a', countryCode: 'PH', provinceCode: 'CEB' });
  const pampanga = viewOf(me, { id: 'a', countryCode: 'PH', provinceCode: 'PAM' });
  assert.equal(cebu.areaLabel, 'Same country');
  assert.deepEqual(cebu.point, pampanga.point); // hindi mahuhulaan ang probinsya mula sa pin
  assert.equal(viewOf(me, { id: 'a', countryCode: 'JP', provinceCode: null }).areaLabel, 'Japan');
});

test('chat, block at rate limit', async () => {
  const { api, repo, login } = setup();
  await api.signUp(input);
  await repo.verifyId('me');
  login('verified');
  const r = await api.sendRequest({ id: 'u1' });
  await api.sendMessage({ requestId: r.id, body: 'hello' });
  assert.equal((await api.listMessages({ id: r.id })).length, 2);
  await assert.rejects(api.sendMessage({ requestId: r.id, body: '   ' }), code('VALIDATION'));
  await api.block({ id: 'u1' });
  await assert.rejects(api.listMessages({ id: r.id }), code('NOT_FOUND'));
  assert.ok(!(await api.listPins({})).some((p) => p.id === 'u1'));
  for (let i = 0; i < 9; i++) await api.sendRequest({ id: 'u2' }).catch(() => {});
  await assert.rejects(api.sendRequest({ id: 'u3' }), code('RATE_LIMITED'));
});

test('crisis keywords', () => {
  assert.ok(needsCrisisHelp('gusto ko na mamatay'));
  assert.ok(needsCrisisHelp('ayoko nang mabuhay'));
  assert.ok(!needsCrisisHelp('gusto ko nang kumain'));
});
