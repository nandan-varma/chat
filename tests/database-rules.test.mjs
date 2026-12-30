// Realtime Database rules tests. Run with `pnpm test:rules` (starts the emulator).
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { before, test } from 'node:test';

const host = process.env.FIREBASE_DATABASE_EMULATOR_HOST;
const ns = 'chats-nv-default-rtdb';
const base = `http://${host}`;

// The emulator accepts unsigned ID tokens, so each "user" is just a uid plus email.
const token = (uid) => {
  const enc = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  return `${enc({ alg: 'none', typ: 'JWT' })}.${enc({ sub: uid, user_id: uid, email: `${uid}@example.com`, email_verified: false, iat: now, exp: now + 3600, aud: 'chats-nv', iss: 'https://securetoken.google.com/chats-nv', firebase: { sign_in_provider: 'password' } })}.`;
};

// "owner" is the emulator's admin bearer token; real users pass an ID token in auth=.
async function req(method, path, uid, body) {
  const headers = { 'Content-Type': 'application/json' };
  if (uid === 'owner') headers.Authorization = 'Bearer owner';
  const auth = uid && uid !== 'owner' ? `&auth=${token(uid)}` : '';
  const res = await fetch(`${base}/${path}.json?ns=${ns}${auth}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  return res.status;
}
const ok = async (p) => assert.equal(await p, 200);
const denied = async (p) => assert.equal(await p, 401);
const room = (id, owner) => ({ id, name: 'r', description: '', owner_id: `${owner}@example.com`, created_at: 1, isPasswordProtected: true, passwordHash: 'h' });
const msg = (id) => ({ id, sender: 'alice', content: 'enc', timestamp: 1, encrypted: true });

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
});

test('paths outside chatrooms/ and messages/ are closed', async () => {
  await denied(req('GET', 'games', 'alice'));
  await denied(req('GET', '', 'alice'));
  await denied(req('PUT', 'other', 'alice', 1));
});

test('rooms: owner creates, nobody edits or deletes', async () => {
  await denied(req('PUT', 'chatrooms/r1', 'alice', room('r1', 'bob')));
  await denied(req('PUT', 'chatrooms/r1', 'alice', room('other', 'alice')));
  await ok(req('PUT', 'chatrooms/r1', 'alice', room('r1', 'alice')));
  await ok(req('GET', 'chatrooms', 'bob'));
  await denied(req('PATCH', 'chatrooms/r1', 'alice', { name: 'x' }));
  await denied(req('PUT', 'chatrooms/r1', 'bob', room('r1', 'bob')));
  await denied(req('DELETE', 'chatrooms/r1', 'alice'));
});

test('messages: append-only into existing rooms', async () => {
  await ok(req('PUT', 'chatrooms/r2', 'alice', room('r2', 'alice')));
  await ok(req('PUT', 'messages/r2/m1', 'bob', msg('m1')));
  await ok(req('GET', 'messages/r2', 'carol'));
  await denied(req('PUT', 'messages/r2/m1', 'bob', msg('m1')));
  await denied(req('DELETE', 'messages/r2/m1', 'alice'));
  await denied(req('PUT', 'messages/r2/m2', 'bob', msg('other')));
  await denied(req('PUT', 'messages/nope/m3', 'bob', msg('m3')));
  await denied(req('PUT', 'messages/r2', 'bob', { m4: msg('m4') }));
});
