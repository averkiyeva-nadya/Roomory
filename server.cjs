'use strict';

const { createServer } = require('node:http');
const { createHash, randomBytes, scrypt, timingSafeEqual } = require('node:crypto');
const { closeSync, mkdirSync, openSync } = require('node:fs');
const { readFile } = require('node:fs/promises');
const { dirname, extname, join, resolve } = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { promisify } = require('node:util');
const data = require('./data.js');

const deriveKey = promisify(scrypt);
const passwordOptions = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 ** 2 };
const sessionDuration = 14 * 24 * 60 * 60;
const authWindow = 15 * 60 * 1000;
const dummySalt = randomBytes(16);
const dummyHash = randomBytes(64);

const appFiles = new Set([
  'index.html', 'styles.css', 'woodland.css', 'estate.css', 'inventory.css', 'furniture.js',
  'room-geometry.js', 'wall-geometry.js', 'estate.js', 'data.js', 'demo.js',
  'app.js', 'account.js', 'tests/mobile.html',
]);
const mimeTypes = new Map([
  ['.html', 'text/html; charset=utf-8'], ['.css', 'text/css; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'], ['.png', 'image/png'],
  ['.svg', 'image/svg+xml'], ['.webp', 'image/webp'], ['.jpg', 'image/jpeg'],
]);

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function sendJson(response, status, value) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  response.end(JSON.stringify(value));
}

async function readJson(request, limit) {
  const type = request.headers['content-type']?.split(';')[0].trim();
  if (type !== 'application/json') throw new RequestError(415, 'Ожидаются данные JSON.');
  if (Number(request.headers['content-length']) > limit) throw new RequestError(413, 'Запрос превышает допустимый размер.');
  const chunks = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > limit) throw new RequestError(413, 'Запрос превышает допустимый размер.');
    chunks.push(chunk);
  }
  try {
    const result = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!result || typeof result !== 'object' || Array.isArray(result)) throw new Error();
    return result;
  } catch {
    throw new RequestError(400, 'Некорректные данные JSON.');
  }
}

function sessionHash(token) {
  return createHash('sha256').update(token).digest('hex');
}

function openDatabase(path) {
  if (path !== ':memory:') {
    mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
    closeSync(openSync(path, 'a', 0o600));
  }
  const database = new DatabaseSync(path);
  database.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 3000;
    CREATE TABLE IF NOT EXISTS accounts (
      username TEXT PRIMARY KEY,
      salt BLOB NOT NULL,
      password_hash BLOB NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      username TEXT NOT NULL REFERENCES accounts(username) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at);
    CREATE TABLE IF NOT EXISTS projects (
      username TEXT PRIMARY KEY REFERENCES accounts(username) ON DELETE CASCADE,
      revision INTEGER NOT NULL,
      updated_at TEXT NOT NULL,
      content TEXT NOT NULL
    );
  `);
  return database;
}

function createRoomoryServer({ databasePath = ':memory:', origin } = {}) {
  if (origin && (!origin.startsWith('https://') || new URL(origin).origin !== origin)) {
    throw new Error('ROOMORY_ORIGIN должен быть HTTPS-адресом без пути и завершающего слеша.');
  }
  const database = openDatabase(databasePath);
  const statements = {
    credentials: database.prepare('SELECT salt, password_hash FROM accounts WHERE username = ?'),
    createAccount: database.prepare('INSERT INTO accounts VALUES (?, ?, ?) ON CONFLICT(username) DO NOTHING'),
    sessionOwner: database.prepare('SELECT username FROM sessions WHERE token_hash = ? AND expires_at > ?'),
    createSession: database.prepare('INSERT INTO sessions VALUES (?, ?, ?)'),
    deleteSession: database.prepare('DELETE FROM sessions WHERE token_hash = ?'),
    expireSessions: database.prepare('DELETE FROM sessions WHERE expires_at <= ?'),
    project: database.prepare('SELECT revision, updated_at, content FROM projects WHERE username = ?'),
    projectInfo: database.prepare('SELECT revision, updated_at FROM projects WHERE username = ?'),
    firstProject: database.prepare('INSERT INTO projects VALUES (?, 1, ?, ?) ON CONFLICT(username) DO NOTHING'),
    updateProject: database.prepare('UPDATE projects SET revision = revision + 1, updated_at = ?, content = ? WHERE username = ? AND revision = ?'),
  };
  const cookieName = origin ? '__Host-roomory_session' : 'roomory_session';
  const attempts = new Map();
  let nextAttemptSweep = 0;
  let pendingAuth = 0;

  function cookie(response, token, age) {
    const secure = origin ? '; Secure' : '';
    response.setHeader('Set-Cookie', `${cookieName}=${token}; Max-Age=${age}; Path=/; HttpOnly; SameSite=Strict${secure}`);
  }

  function currentSession(request) {
    const pair = request.headers.cookie?.split(';').map(value => value.trim())
      .find(value => value.startsWith(cookieName + '='));
    const token = pair?.slice(cookieName.length + 1);
    if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
    const hash = sessionHash(token);
    const account = statements.sessionOwner.get(hash, Date.now());
    return account ? { username: account.username, hash } : null;
  }

  function accountInfo(username) {
    const saved = username ? statements.projectInfo.get(username) : null;
    return { username, revision: saved?.revision ?? 0, updatedAt: saved?.updated_at ?? null };
  }

  function verifyOrigin(request) {
    const host = request.headers.host ?? '';
    const localOrigin = /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host) ? `http://${host}` : null;
    if (!(origin ?? localOrigin) || request.headers.origin !== (origin ?? localOrigin)) {
      throw new RequestError(403, 'Откройте Roomory по адресу его сервера.');
    }
  }

  async function authenticate(request, response, register, existingSession) {
    const now = Date.now();
    if (now >= nextAttemptSweep) {
      for (const [address, entry] of attempts) {
        if (entry.until <= now) attempts.delete(address);
      }
      nextAttemptSweep = now + authWindow;
    }
    const address = request.socket.remoteAddress;
    let entry = attempts.get(address);
    if (!entry || entry.until <= now) {
      entry = { until: now + authWindow, count: 0 };
      attempts.set(address, entry);
    }
    if (entry.count >= 20 || pendingAuth >= 4) {
      throw new RequestError(429, 'Слишком много попыток входа. Попробуйте позже.');
    }
    entry.count++;
    const { username: submittedName, password } = await readJson(request, 4096);
    const username = typeof submittedName === 'string' ? submittedName.trim().normalize('NFKC').toLowerCase() : '';
    if (!/^[a-zа-яё0-9_.-]{3,32}$/u.test(username) ||
        typeof password !== 'string' || password.length < 15 || password.length > 128) {
      throw new RequestError(400, 'Логин — от 3 до 32 букв, цифр или знаков . _ -. Пароль — от 15 до 128 символов.');
    }
    if (pendingAuth >= 4) throw new RequestError(429, 'Слишком много одновременных попыток входа. Попробуйте ещё раз.');
    pendingAuth++;
    try {
      if (register) {
        const salt = randomBytes(16);
        const hash = await deriveKey(password, salt, 64, passwordOptions);
        if (!statements.createAccount.run(username, salt, hash).changes) {
          throw new RequestError(409, 'Этот логин уже занят.');
        }
      } else {
        const saved = statements.credentials.get(username);
        const hash = await deriveKey(password, saved?.salt ?? dummySalt, 64, passwordOptions);
        if (!timingSafeEqual(hash, saved?.password_hash ?? dummyHash) || !saved) {
          throw new RequestError(401, 'Неверный логин или пароль.');
        }
      }
      if (existingSession) statements.deleteSession.run(existingSession.hash);
      statements.expireSessions.run(now);
      const token = randomBytes(32).toString('base64url');
      statements.createSession.run(sessionHash(token), username, now + sessionDuration * 1000);
      cookie(response, token, sessionDuration);
      sendJson(response, register ? 201 : 200, accountInfo(username));
    } finally {
      pendingAuth--;
    }
  }

  async function handleApi(request, response, path) {
    const method = request.method;
    if (method !== 'GET') verifyOrigin(request);
    const session = currentSession(request);
    if (path === '/api/account' && method === 'GET') {
      sendJson(response, 200, accountInfo(session?.username ?? null));
    } else if ((path === '/api/login' || path === '/api/register') && method === 'POST') {
      await authenticate(request, response, path === '/api/register', session);
    } else if (path === '/api/logout' && method === 'POST') {
      if (session) statements.deleteSession.run(session.hash);
      cookie(response, '', 0);
      sendJson(response, 200, accountInfo(null));
    } else if (path === '/api/project' && (method === 'GET' || method === 'PUT')) {
      if (!session) throw new RequestError(401, 'Войдите в аккаунт.');
      if (method === 'GET') {
        const saved = statements.project.get(session.username);
        if (!saved) throw new RequestError(404, 'В аккаунте пока нет копии проекта.');
        sendJson(response, 200, {
          username: session.username, revision: saved.revision, updatedAt: saved.updated_at, project: JSON.parse(saved.content),
        });
      } else {
        const body = await readJson(request, data.MAX_BYTES);
        if (!currentSession(request)) throw new RequestError(401, 'Войдите в аккаунт.');
        const { revision, project } = body;
        if (body.username !== session.username) throw new RequestError(409, 'Аккаунт в браузере изменился. Проверьте, куда сохраняете проект.');
        if (!Number.isSafeInteger(revision) || revision < 0) throw new RequestError(400, 'Не указана версия копии.');
        let content;
        try {
          content = JSON.stringify(data.validate(project));
        } catch (error) {
          throw new RequestError(400, error.message);
        }
        const updatedAt = new Date().toISOString();
        const change = revision === 0 ? statements.firstProject.run(session.username, updatedAt, content)
          : statements.updateProject.run(updatedAt, content, session.username, revision);
        if (!change.changes) throw new RequestError(409, 'Копия в аккаунте уже обновилась. Откройте её или проверьте время обновления перед заменой.');
        sendJson(response, 200, accountInfo(session.username));
      }
    } else {
      throw new RequestError(404, 'Такого действия нет.');
    }
  }

  const server = createServer({ requestTimeout: 20000, headersTimeout: 10000 }, async (request, response) => {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Referrer-Policy', 'same-origin');
    response.setHeader('X-Frame-Options', 'SAMEORIGIN');
    try {
      const path = new URL(request.url, 'http://localhost').pathname;
      if (path.startsWith('/api/')) {
        await handleApi(request, response, path);
        return;
      }
      const file = path === '/' ? 'index.html' : path.slice(1);
      const type = mimeTypes.get(extname(file));
      const isAsset = /^assets\/[a-zA-Z0-9_.-]+$/.test(file);
      if (!type || (!appFiles.has(file) && !isAsset) || !['GET', 'HEAD'].includes(request.method)) {
        throw new RequestError(404, 'Страница не найдена.');
      }
      let bytes;
      try {
        bytes = await readFile(join(__dirname, file));
      } catch (error) {
        if (error.code === 'ENOENT') throw new RequestError(404, 'Файл не найден.');
        throw error;
      }
      response.writeHead(200, { 'Content-Type': type, 'Content-Length': bytes.length });
      response.end(request.method === 'HEAD' ? undefined : bytes);
    } catch (error) {
      if (error.status === 413) response.setHeader('Connection', 'close');
      if (error instanceof RequestError) sendJson(response, error.status, { error: error.message });
      else {
        console.error('Ошибка сервера Roomory', error.code ?? error.name);
        sendJson(response, 500, { error: 'Внутренняя ошибка Roomory.' });
      }
    }
  });
  server.once('close', () => database.close());
  return server;
}

if (require.main === module) {
  const host = process.env.ROOMORY_HOST || '127.0.0.1';
  const port = Number(process.env.PORT || 5173);
  const origin = process.env.ROOMORY_ORIGIN;
  if (!origin && !['127.0.0.1', 'localhost', '::1'].includes(host)) {
    throw new Error('Для сетевого доступа настройте HTTPS и ROOMORY_ORIGIN.');
  }
  const databasePath = resolve(process.env.ROOMORY_DB || join(__dirname, 'var', 'roomory.sqlite'));
  createRoomoryServer({ databasePath, origin }).listen(port, host, () => {
    const address = host.includes(':') ? `[${host}]` : host;
    console.log(`Roomory: ${origin || `http://${address}:${port}`}`);
  });
}
module.exports = { createRoomoryServer };
