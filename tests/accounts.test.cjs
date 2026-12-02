'use strict';

const assert = require('node:assert/strict');
const { once } = require('node:events');
const { mkdtemp, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { test } = require('node:test');
const { createRoomoryServer } = require('../server.cjs');

async function listen(server) {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return `http://127.0.0.1:${server.address().port}`;
}

function stop(server) {
  return new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
}

async function request(url, path, { method = 'GET', auth, body, origin = url } = {}) {
  const headers = { Origin: origin };
  if (auth) headers.Cookie = auth;
  if (body) headers['Content-Type'] = 'application/json';
  const response = await fetch(url + path, { method, headers, body: body && JSON.stringify(body) });
  const cookie = response.headers.get('set-cookie');
  return { status: response.status, data: await response.json(), cookie, auth: cookie?.split(';')[0] };
}

test('separate sessions share and restore one saved copy while another account stays isolated', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'roomory-accounts-'));
  const databasePath = join(directory, 'accounts.sqlite');
  let server = createRoomoryServer({ databasePath });
  t.after(async () => {
    if (server.listening) await stop(server);
    await rm(directory, { recursive: true, force: true });
  });
  let url = await listen(server);

  const credentials = { username: 'Тестовый', password: 'local test passphrase 39' };
  const register = await request(url, '/api/register', { method: 'POST', body: credentials });
  assert.equal(register.status, 201);
  assert.equal(register.data.username, 'тестовый');
  assert.match(register.cookie, /HttpOnly/);
  assert.match(register.cookie, /SameSite=Strict/);

  const firstLogin = register.auth;
  const customFurniture = {
    id: 'custom-1', name: 'Ниша под лестницей', type: 'other',
    x: 0, y: 0, width: .8, depth: .5, height: .75, rotation: 0, sections: [],
  };
  const quickItems = [{ id: 'quick-1', name: 'Переходник', object: 'Шкаф в гараже', place: '3-я полка', note: '', tags: ['Участок'], quantity: 1 }];
  const project = { version: 1, rooms: [{ id: 'room-1', name: 'Кладовая', width: 3, depth: 2, furniture: [customFurniture] }], quickItems };
  const saved = await request(url, '/api/project', {
    method: 'PUT', auth: firstLogin, body: { username: 'тестовый', revision: 0, project },
  });
  assert.equal(saved.status, 200);
  assert.equal(saved.data.revision, 1);

  const secondLogin = await request(url, '/api/login', { method: 'POST', body: credentials });
  assert.equal(secondLogin.status, 200);
  assert.notEqual(secondLogin.auth, firstLogin);
  assert.equal(secondLogin.data.revision, 1);
  const onSecondDevice = await request(url, '/api/project', { auth: secondLogin.auth });
  const [restoredRoom] = onSecondDevice.data.project.rooms;
  assert.equal(restoredRoom.name, 'Кладовая');
  assert.equal(restoredRoom.furniture[0].type, 'other');
  assert.equal(restoredRoom.furniture[0].name, 'Ниша под лестницей');
  assert.deepEqual(onSecondDevice.data.project.quickItems, quickItems);

  const other = await request(url, '/api/register', {
    method: 'POST', body: { ...credentials, username: 'other-owner' },
  });
  assert.equal(other.status, 201);
  assert.equal((await request(url, '/api/project', { auth: other.auth })).status, 404);
  assert.equal((await request(url, '/api/project')).status, 401);

  const write = async (auth, revision, value, username = 'тестовый') => request(url, '/api/project', {
    method: 'PUT', auth, body: { username, revision, project: value },
  });
  assert.equal((await write(other.auth, 0, project)).status, 409);
  assert.equal((await write(secondLogin.auth, 1, { version: 1, rooms: [] })).status, 200);
  assert.equal((await write(firstLogin, 1, project)).status, 409);
  assert.equal((await write(firstLogin, 2, { ...project, rooms: [{ ...project.rooms[0], width: 0 }] })).status, 400);

  const logout = await request(url, '/api/logout', { method: 'POST', auth: secondLogin.auth });
  assert.equal(logout.status, 200);
  assert.match(logout.cookie, /Max-Age=0/);
  assert.equal((await request(url, '/api/project', { auth: secondLogin.auth })).status, 401);

  await stop(server);
  server = createRoomoryServer({ databasePath });
  url = await listen(server);
  const restored = await request(url, '/api/project', { auth: firstLogin });
  assert.equal(restored.status, 200);
  assert.equal(restored.data.revision, 2);
  assert.deepEqual(restored.data.project.rooms, []);
});

test('sign-in uses the app origin and the frontend serves only project site files', async t => {
  const server = createRoomoryServer();
  const url = await listen(server);
  t.after(() => stop(server));
  const body = { username: 'case-test', password: 'a different test passphrase' };
  const unrelatedOrigin = await request(url, '/api/login', { method: 'POST', body, origin: 'https://example.org' });
  assert.equal(unrelatedOrigin.status, 403);
  const invalidCredentials = await request(url, '/api/login', { method: 'POST', body });
  assert.equal(invalidCredentials.status, 401);
  assert.equal((await request(url, '/server.cjs')).status, 404);
  const accountCode = await fetch(url + '/account.js');
  assert.equal(accountCode.status, 200);
  await accountCode.text();
});
