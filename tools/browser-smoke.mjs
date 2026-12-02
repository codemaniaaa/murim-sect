import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { randomInt, randomUUID } from 'node:crypto';
import { createServer } from 'node:net';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { preview } from 'vite';

// 배포 빌드를 임시 프로필에서 연다. 사용자의 진행과 브라우저 설정은 시험에 쓰지 않는다.
async function until(check, label) {
  for (let i = 0; i < 150; i++) {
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

const port = await debugPort();
const blank = 'data:text/plain,' + randomUUID();
const profile = await mkdtemp(join(tmpdir(), 'murim-browser-'));
const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 4173, open: false } });
const chrome = process.env.CHROME_BIN ?? (process.platform === 'win32'
  ? join(process.env.ProgramFiles, 'Google/Chrome/Application/chrome.exe') : 'google-chrome');
const browser = spawn(chrome, ['--headless=new', '--disable-extensions', '--disable-background-networking',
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
  }, 'Chrome 시험 탭 대기');
  connection = await connect(tab.webSocketDebuggerUrl);
  const { call, evaluate } = connection;
  const viewport = (width, height, deviceScaleFactor) =>
    call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile: false });
  await viewport(2048, 983, 1.25);
  const key = async (name, code, modifiers = 0) => {
    for (const type of ['rawKeyDown', 'keyUp'])
      await call('Input.dispatchKeyEvent', { type, key: name, code: name, windowsVirtualKeyCode: code, modifiers });
  };

  // 새 문서에서만 조작한다. 닫히는 쪽의 pagehide 저장 뒤에 손상·읽기 실패를 재현한다.
  await call('Runtime.enable');
  await call('Page.enable');
  await call('Page.addScriptToEvaluateOnNewDocument', { source: `
    window.byId = id => document.querySelector('[data-id="' + id + '"]');
    window.readDb = key => new Promise((resolve, reject) => {
      const open = indexedDB.open('murim-sect', 1);
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const db = open.result;
        const get = db.transaction('saves').objectStore('saves').get(key);
        get.onerror = () => { db.close(); reject(get.error); };
        get.onsuccess = () => { db.close(); resolve(JSON.parse(get.result ?? 'null')); };
      };
    });
    const scenario = sessionStorage.getItem('test-scenario');
    sessionStorage.removeItem('test-scenario');
    if (scenario === 'corrupt')
      localStorage.setItem('murim-sect-save', JSON.stringify({ version: 3, savedAt: Date.now()+1000, state: {} }));
    if (scenario === 'error') {
      localStorage.removeItem('murim-sect-save');
      IDBObjectStore.prototype.get = () => { throw new DOMException('시험 읽기 실패', 'UnknownError'); };
    }
    if (scenario === 'future')
      localStorage.setItem('murim-sect-save', JSON.stringify({ app: 'murim-sect', version: 4 }));
  ` });
  async function reload(scenario, ready) {
    await evaluate(`window.oldDocument = true; sessionStorage.setItem('test-scenario', ${JSON.stringify(scenario)})`);
    await call('Page.reload');
    await until(async () => {
      try {
        return await evaluate(`!window.oldDocument && (${ready})`);
      } catch (error) {
        if (/Execution context was destroyed|Cannot find context/.test(error.message)) return false;
        throw error;
      }
    }, scenario);
  }

  const address = server.httpServer.address();
  await call('Page.navigate', { url: 'http://127.0.0.1:' + address.port + '/' });
  await until(() => evaluate('!!document.querySelector(".title-enter")'), '타이틀');
  await evaluate(`const opener = document.querySelector('[data-act=settings]'); opener.focus(); opener.click()`);
  await key('Tab', 9, 8);
  assert.equal(await evaluate("byId('settings-sheet').contains(document.activeElement)"), true);
  await key('Tab', 9);
  assert.equal(await evaluate("byId('settings-sheet').contains(document.activeElement)"), true);
  await key('Escape', 27);
  assert.equal(await evaluate('document.activeElement === opener'), true);
  await evaluate('document.querySelector(".title-enter").click()');
  await until(() => evaluate('!!window.murim && !document.querySelector(".title-enter")'), '게임 시작');

  for (const [width, height] of [[2560, 1440], [1300, 930], [1920, 969], [500, 800]]) {
    await viewport(width, height, 1);
    await evaluate("byId('settings-open').focus(); byId('settings-open').click()");
    await key('Tab', 9, 8);
    assert.equal(await evaluate("byId('settings-sheet').contains(document.activeElement)"), true);
    await key('Escape', 27);
  }
  await viewport(2048, 983, 1.25);
  assert.equal(await evaluate("performance.getEntriesByType('resource').some(r => r.name.endsWith('/hero-7-hit.webp'))"), false);
  await evaluate("murim.state.annals.rebirth = 1; byId('annals-open').click(); window.card = document.querySelector('[data-moment=rebirth]'); card.focus()");
  const count = await evaluate("byId('annals-count').textContent");
  await evaluate('murim.state.time += 7');
  await until(() => evaluate(`byId('annals-count').textContent !== ${JSON.stringify(count)}`), '기록의 플레이 시간 갱신');
  assert.equal(await evaluate('document.activeElement === card && card.isConnected'), true);
  await evaluate("byId('annals-close').click(); murim.state.time = 2300");
  // 10초 주기 자동 저장이 실제로 두 곳에 도달할 때까지 기다린다.
  await until(() => evaluate("JSON.parse(localStorage.getItem('murim-sect-save'))?.state.time >= 2300"), '자동 저장');
  await until(() => evaluate("readDb('main').then(row => row?.state.time >= 2300)"), 'IndexedDB 주 저장');
  const backupTime = await evaluate("readDb('backup').then(row => row.savedAt)");

  await reload('corrupt', '!!document.querySelector(".title-enter")');
  await evaluate('document.querySelector(".title-enter").click()');
  await until(() => evaluate('window.murim?.state.time >= 2300'), '온전한 IndexedDB 사본 선택');
  await evaluate("window.dispatchEvent(new Event('pagehide'))");
  assert.equal(await evaluate("readDb('backup').then(row => row.savedAt)"), backupTime);
  await evaluate("byId('settings-open').click(); document.querySelector('[data-set=save]').click(); byId('reset').click(); byId('reset').click()");
  await until(() => evaluate("murim.state.time < 100 && byId('settings').hidden"), '초기화');
  assert.ok(await evaluate("readDb('before').then(row => row.state.time >= 2300)"));
  await evaluate("byId('settings-open').click(); document.querySelector('[data-set=save]').click()");
  await until(() => evaluate("!byId('save-undo').hidden"), '직전 진행 단추');
  await evaluate("byId('save-undo').click()");
  await until(() => evaluate("!byId('save-confirm').hidden"), '복구 확인');
  await evaluate("byId('save-adopt').click()");
  await until(() => evaluate('murim.state.time >= 2300'), '직전 진행 복구');

  await reload('error', "document.querySelector('#app p')?.textContent.includes('저장소를 읽을 수 없다')");
  await evaluate("window.dispatchEvent(new Event('pagehide'))");
  assert.equal(await evaluate("localStorage.getItem('murim-sect-save')"), null);
  await reload('retry', '!!document.querySelector(".title-enter")');
  await evaluate('document.querySelector(".title-enter").click()');
  await until(() => evaluate('window.murim?.state.time >= 2300'), '읽기 오류 뒤 진행 복구');
  await reload('future', "document.querySelector('#app p')?.textContent.includes('더 새로운 판')");
  await evaluate("window.dispatchEvent(new Event('pagehide'))");
  assert.equal(await evaluate("JSON.parse(localStorage.getItem('murim-sect-save')).version"), 4);
  assert.deepEqual(connection.pageErrors, []);
  console.log('타이틀과 키보드, 기록 포커스, 자동 저장, 초기화와 되돌리기, 예비본 보존, 손상·읽기 실패·미지원 판 복구 검사 통과');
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
