/* global process, Buffer, fetch, URL */
// Realtime Database rules tests. Run with `pnpm test:rules` (starts the emulator).
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { before, test } from 'node:test';

const host = process.env.FIREBASE_DATABASE_EMULATOR_HOST;
const ns = 'chats-nv-default-rtdb';
const base = `http://${host}`;

// The emulator accepts unsigned ID tokens, so each "user" is just a uid plus email.
const makeToken = (uid, { noEmail = false } = {}) => {
  const enc = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const claims = { sub: uid, user_id: uid, email_verified: false, iat: now, exp: now + 3600, aud: 'chats-nv', iss: 'https://securetoken.google.com/chats-nv', firebase: { sign_in_provider: 'password' } };
  if (!noEmail) claims.email = `${uid}@example.com`;
  return `${enc({ alg: 'none', typ: 'JWT' })}.${enc(claims)}.`;
};

// "owner" is the emulator's admin bearer token; real users pass an ID token in auth=.
async function req(method, path, uid, body, { noEmail = false } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (uid === 'owner') headers.Authorization = 'Bearer owner';
  const auth = uid && uid !== 'owner' ? `&auth=${makeToken(uid, { noEmail })}` : '';
  const res = await fetch(`${base}/${path}.json?ns=${ns}${auth}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  return res.status;
}
const ok = async (p) => assert.equal(await p, 200);
const denied = async (p) => assert.equal(await p, 401);
const room = (id, owner) => ({ id, name: 'r', description: '', owner_id: `${owner}@example.com`, created_at: 1, isPasswordProtected: true, passwordHash: 'h', members: { [owner]: true } });
const msg = (id, sender = 'alice@example.com', overrides = {}) => ({ id, sender, content: 'enc', timestamp: 1, encrypted: true, ...overrides });

before(async () => {
  assert.ok(host, 'FIREBASE_DATABASE_EMULATOR_HOST is not set; run via pnpm test:rules');
  const rules = await readFile(new URL('../database.rules.json', import.meta.url), 'utf8');
  const res = await fetch(`${base}/.settings/rules.json?ns=${ns}`, { method: 'PUT', headers: { Authorization: 'Bearer owner' }, body: rules });
  assert.equal(res.status, 200, 'loading rules into the emulator failed');
  await ok(req('PUT', '', 'owner', { games: { x: 1 } }));
});

test('unauthenticated clients can do nothing', async () => {
  await denied(req('GET', 'chatrooms', null));
  await denied(req('PUT', 'chatrooms/r0', null, room('r0', 'x')));
  await denied(req('GET', 'messages/r0', null));
  await denied(req('PUT', 'messages/r0/m0', null, msg('m0')));
});

test('paths outside chatrooms/ and messages/ are closed', async () => {
  await denied(req('GET', 'games', 'alice'));
  await denied(req('GET', '', 'alice'));
  await denied(req('PUT', 'other', 'alice', 1));
});

test('rooms: owner creates with membership, nobody edits or deletes', async () => {
  await denied(req('PUT', 'chatrooms/r1', 'alice', room('r1', 'bob')));
  await denied(req('PUT', 'chatrooms/r1', 'alice', room('other', 'alice')));
  const noMembers = room('r1', 'alice');
  delete noMembers.members;
  await denied(req('PUT', 'chatrooms/r1', 'alice', noMembers));
  await denied(req('PUT', 'chatrooms/r1', 'alice', room('r1', 'alice'), { noEmail: true }));
  await ok(req('PUT', 'chatrooms/r1', 'alice', room('r1', 'alice')));
  await ok(req('GET', 'chatrooms', 'bob'));
  await denied(req('PATCH', 'chatrooms/r1', 'alice', { name: 'x' }));
  await denied(req('PATCH', 'chatrooms/r1', 'bob', { name: 'x' }));
  await denied(req('PUT', 'chatrooms/r1', 'bob', room('r1', 'bob')));
  await denied(req('DELETE', 'chatrooms/r1', 'alice'));
});

test('membership: users can add only themselves to an existing room', async () => {
  await ok(req('PUT', 'chatrooms/r4', 'alice', room('r4', 'alice')));
  await denied(req('PUT', 'chatrooms/r4/members/bob', 'alice', true));
  await denied(req('PUT', 'chatrooms/r4/members/bob', 'bob', false));
  await denied(req('PUT', 'chatrooms/nope/members/bob', 'bob', true));
  await ok(req('PUT', 'chatrooms/r4/members/bob', 'bob', true));
  await ok(req('PUT', 'chatrooms/r4/members/bob', 'bob', true));
  await denied(req('DELETE', 'chatrooms/r4/members/bob', 'bob'));
  await denied(req('PUT', 'chatrooms/r4/members/bob', 'carol', true));
});

test('messages: membership, sender and encryption are enforced; append-only', async () => {
  await ok(req('PUT', 'chatrooms/r2', 'alice', room('r2', 'alice')));
  await denied(req('GET', 'messages/r2', 'carol'));
  await denied(req('GET', 'messages/r2/m1', 'carol'));
  await denied(req('PUT', 'messages/r2/m1', 'carol', msg('m1', 'carol@example.com')));
  await ok(req('PUT', 'chatrooms/r2/members/bob', 'bob', true));
  await ok(req('GET', 'messages/r2', 'bob'));
  await ok(req('GET', 'messages/r2/m1', 'bob'));
  await ok(req('PUT', 'messages/r2/m1', 'bob', msg('m1', 'bob@example.com')));
  await ok(req('PUT', 'messages/r2/m9', 'alice', msg('m9', 'alice@example.com')));
  await denied(req('PUT', 'messages/r2/m2', 'bob', msg('m2', 'alice@example.com')));
  await denied(req('PUT', 'messages/r2/m2', 'bob', msg('m2', 'bob@example.com', { encrypted: false })));
  await denied(req('PUT', 'messages/r2/m2', 'bob', msg('m2', 'bob@example.com', { encrypted: undefined })));
  await denied(req('PUT', 'messages/r2/m1', 'bob', msg('m1', 'bob@example.com')));
  await denied(req('PUT', 'messages/r2/m1', 'alice', msg('m1', 'alice@example.com')));
  await denied(req('DELETE', 'messages/r2/m1', 'alice'));
  await denied(req('DELETE', 'messages/r2/m1', 'bob'));
  await denied(req('PUT', 'messages/r2/m3', 'bob', msg('other', 'bob@example.com')));
  await denied(req('PUT', 'messages/nope/m3', 'bob', msg('m3', 'bob@example.com')));
  await denied(req('PUT', 'messages/r2', 'bob', { m4: msg('m4', 'bob@example.com') }));
});

test('messages: unprotected rooms accept unencrypted posts from members', async () => {
  await ok(req('PUT', 'chatrooms/r3', 'alice', { ...room('r3', 'alice'), isPasswordProtected: false }));
  await ok(req('PUT', 'chatrooms/r3/members/bob', 'bob', true));
  await ok(req('PUT', 'messages/r3/m1', 'bob', msg('m1', 'bob@example.com', { encrypted: false })));
});
