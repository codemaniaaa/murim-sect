import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { randomInt, randomUUID } from 'node:crypto';
import { createServer } from 'node:net';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { preview } from 'vite';

// 임시 프로필에서만 연다. 사용자의 진행과 브라우저 설정은 시험에 쓰지 않는다.
export async function until(check, label, tries = 150) {
  for (let i = 0; i < tries; i++) {
    const value = await check();
    if (value) return value;
    await delay(100);
  }
  throw new Error(label);
}

async function connect(url) {
  const socket = new WebSocket(url);
  await once(socket, 'open', { signal: AbortSignal.timeout(10_000) });
  const pending = new Map();
  const pageErrors = [];
  let serial = 0;
  socket.onmessage = ({ data }) => {
    const { id, result, error, method, params } = JSON.parse(data);
    if (method === 'Runtime.exceptionThrown') {
      const detail = params.exceptionDetails;
      pageErrors.push(detail.exception?.description ?? detail.text);
    }
    const callback = pending.get(id);
    if (callback) {
      pending.delete(id);
      callback(result, error);
    }
  };
  const call = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++serial;
    const timer = setTimeout(() => { pending.delete(id); reject(new Error(method)); }, 10_000);
    pending.set(id, (result, error) => {
      clearTimeout(timer);
      if (error) reject(new Error(error.message));
      else resolve(result);
    });
    socket.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async (expression) => {
    const result = await call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    return result.result.value;
  };
  return { call, evaluate, socket, pageErrors };
}

// Windows가 고르는 낮은 임시 포트 중에는 브라우저와 fetch가 차단하는 번호가 있다.
async function debugPort() {
  for (;;) {
    const port = randomInt(20_000, 60_000);
    const probe = createServer();
    probe.listen(port, '127.0.0.1');
    try {
      await once(probe, 'listening');
    } catch (error) {
      if (error.code === 'EADDRINUSE') continue;
      throw error;
    }
    await new Promise((resolve) => probe.close(resolve));
    return port;
  }
}

export async function withBrowser({ outDir = 'dist', base = '/' }, test) {
  const port = await debugPort();
  const blank = 'data:text/plain,' + randomUUID();
  const profile = await mkdtemp(join(tmpdir(), 'murim-browser-'));
  const server = await preview({ base, build: { outDir }, logLevel: 'error', preview: { host: '127.0.0.1', port: 4173, open: false } });
  const chrome = process.env.CHROME_BIN ?? (process.platform === 'win32'
    ? join(process.env.ProgramFiles, 'Google/Chrome/Application/chrome.exe') : 'google-chrome');
  // --mute-audio는 스피커로 나가는 소리만 끈다. 페이지의 AudioContext와 소리 로직은 그대로 돌아서 소리의 확인은 전과 같다
  const browser = spawn(chrome, ['--headless=new', '--no-first-run', '--no-default-browser-check',
    '--disable-extensions', '--disable-background-networking', '--mute-audio',
    '--remote-debugging-port=' + port, '--user-data-dir=' + profile, blank], { stdio: 'ignore', windowsHide: true });
  let failure;
  browser.on('error', (error) => { failure = error; });
  const stopped = new Promise((resolve) => browser.once('close', resolve));
  let connection;
  try {
    const tab = await until(async () => {
      if (failure) throw failure;
      if (browser.exitCode !== null) throw Error('Chrome 시작 실패');
      const response = await fetch('http://127.0.0.1:' + port + '/json/list').catch(() => null);
      if (!response?.ok) return null;
      return (await response.json()).find((target) => target.type === 'page' && target.url === blank);
    }, 'Chrome 시험 탭 대기', 300);
    connection = await connect(tab.webSocketDebuggerUrl);
    const address = server.httpServer.address();
    const url = 'http://127.0.0.1:' + address.port + base;
    const newTab = async () => {
      const { targetId } = await connection.call('Target.createTarget', { url: 'about:blank' });
      const target = await until(async () => {
        const page = await fetch('http://127.0.0.1:' + port + '/json/list');
        return (await page.json()).find((item) => item.id === targetId);
      }, '둘째 탭');
      return connect(target.webSocketDebuggerUrl);
    };
    await test({ ...connection, profile, url, newTab });
  } finally {
    if (connection) {
      await connection.call('Browser.close').catch(() => {});
      connection.socket.close();
    }
    if (browser.exitCode === null) {
      const timeout = setTimeout(() => browser.kill(), 3000);
      await stopped;
      clearTimeout(timeout);
    }
    await server.close();
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}
