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
  const viewport = (width, height, deviceScaleFactor, mobile = false) =>
    call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile });
  await viewport(2048, 983, 1.25);
  const key = async (name, code, modifiers = 0, physical = name) => {
    for (const type of ['rawKeyDown', 'keyUp'])
      await call('Input.dispatchKeyEvent', { type, key: name, code: physical, windowsVirtualKeyCode: code, modifiers });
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
  await evaluate('document.querySelector("[data-act=credits]").focus()');
  await key('Tab', 9);
  assert.equal(await evaluate('document.activeElement.dataset.act'), 'settings');
  await key('Tab', 9, 8);
  assert.equal(await evaluate('document.activeElement.dataset.act'), 'credits');
  await evaluate(`const opener = document.querySelector('[data-act=settings]'); opener.focus(); opener.click()`);
  await key('Tab', 9, 8);
  assert.equal(await evaluate("byId('settings-sheet').contains(document.activeElement)"), true);
  await key('Tab', 9);
  assert.equal(await evaluate("byId('settings-sheet').contains(document.activeElement)"), true);
  await key('Escape', 27);
  assert.equal(await evaluate('document.activeElement === opener'), true);
  assert.equal(await evaluate('document.querySelector("#app").inert'), true);
  await viewport(360, 640, 1, true);
  await call('Emulation.setTouchEmulationEnabled', { enabled: true });
  await evaluate('document.querySelector(".title-enter").click()');
  await until(() => evaluate('!!window.murim && !document.querySelector(".title-enter")'), '게임 시작');

  const guideVisible = () => evaluate(`(() => {
    const note = document.querySelector('.guide.inline:not([hidden])')?.getBoundingClientRect();
    const buy = byId('buy-mentalArt').getBoundingClientRect();
    return note && note.top >= 0 && note.bottom <= buy.top && buy.bottom <= innerHeight + 1 &&
      document.elementFromPoint(buy.x + buy.width / 2, buy.y + buy.height / 2)?.closest('button') === byId('buy-mentalArt');
  })()`);
  await until(guideVisible, '360 화면의 길잡이와 첫 강화');
  await evaluate('window.scrollTo(0, 0)');
  await delay(300);
  assert.equal(await evaluate('window.scrollY'), 0);
  await viewport(1300, 930, 1);
  await until(() => evaluate('!document.querySelector(".guide.inline")'), '넓은 화면의 길잡이');
  await viewport(390, 844, 1, true);
  await until(guideVisible, '390 화면의 길잡이와 첫 강화');
  await evaluate('murim.state.qi = 100');
  for (let level = 2; level <= 3; level++) {
    await until(() => evaluate("!byId('buy-mentalArt').disabled"), '심법 강화 준비');
    await evaluate('document.fonts.ready.then(() => true)');
    await until(guideVisible, `심법 ${level}레벨 강화 직전 길잡이와 단추가 화면 안에 보임`);
    const point = await evaluate("(() => { const r = byId('buy-mentalArt').getBoundingClientRect(); return { x: r.x + r.width/2, y: r.y + r.height/2 }; })()");
    await call('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
    await call('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await until(() => evaluate('murim.state.skills.mentalArt === ' + level), `터치로 심법 ${level}레벨 강화`);
  }
  await until(() => evaluate("byId('breath').classList.contains('guide-target')"), '호흡 길잡이로 전환');
  await call('Emulation.setTouchEmulationEnabled', { enabled: false });

  for (const [width, height] of [[2560, 1440], [1300, 930], [1920, 969], [500, 800]]) {
    await viewport(width, height, 1);
    await evaluate("byId('settings-open').focus(); byId('settings-open').click()");
    await key('Tab', 9, 8);
    assert.equal(await evaluate("byId('settings-sheet').contains(document.activeElement)"), true);
    await key('Escape', 27);
  }
  // 직접 고른 배율은 좁은 창에서도 줄지 않고 그대로 쓰인다. 설정의 글은 가로로 넘치지 않고, 닫기와 '처음부터'에 굴려서 닿는다.
  const reach = (id) => evaluate(`(() => {
    const el = byId('${id}');
    el.scrollIntoView({ block: 'center', inline: 'center' });
    const r = el.getBoundingClientRect();
    return r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1 &&
      el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
  })()`);
  for (const [width, height] of [[360, 640], [500, 800]]) {
    await viewport(width, height, 1);
    await evaluate("byId('settings-open').click()");
    for (const scale of [1.5, 1.75, 2]) {
      const where = `${width}×${height}의 ${scale * 100}%`;
      await evaluate(`document.querySelector('[data-set=view]').click(); byId('ui-scale').querySelector('[data-value="${scale}"]').click()`);
      assert.equal(await evaluate('parseFloat(getComputedStyle(document.documentElement).fontSize)'), 16 * scale, where + ': 고른 배율 그대로');
      for (const tab of ['view', 'sound', 'save', 'help', 'credits']) {
        await evaluate(`document.querySelector('[data-set=${tab}]').click()`);
        assert.equal(await evaluate(`['settings', 'settings-sheet', 'set-body'].every((id) => byId(id).scrollWidth <= byId(id).clientWidth + 1)`),
          true, `${where}: 설정의 ${tab} 책갈피가 가로로 넘침`);
      }
      await evaluate("document.querySelector('[data-set=save]').click()");
      assert.equal(await reach('reset'), true, where + ": '처음부터'에 닿지 않음");
      assert.equal(await reach('settings-close'), true, where + ': 닫기에 닿지 않음');
    }
    await evaluate(`document.querySelector('[data-set=view]').click(); byId('ui-scale').querySelector('[data-value="0"]').click(); byId('settings-close').click()`);
    assert.equal(await evaluate('parseFloat(getComputedStyle(document.documentElement).fontSize)'), 16);
  }

  // 360×640에서 '모두 받기'를 Enter로 누르면 포커스가 화면 아래의 '칭호 장착'으로 간다. 그 단추가 보이는 데까지 굴러야 한다.
  await viewport(360, 640, 1);
  await evaluate("murim.state.annals.rebirth = 1; murim.state.rebirths = 1; murim.G.syncAchievements(murim.state); byId('annals-open').click()");
  await evaluate("document.querySelector('[data-annals-tab=achievements]').click()");
  await until(() => evaluate("!document.querySelector('[data-ach-claim-all]')?.disabled"), '받을 업적');
  await evaluate("byId('annals-body').scrollTop = 0; document.querySelector('[data-ach-claim-all]').focus()");
  await call('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' });
  await call('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  await until(() => evaluate("document.activeElement?.matches('[data-ach-equip]')"), "'모두 받기' 뒤의 포커스");
  assert.equal(await evaluate(`(() => {
    const r = document.activeElement.getBoundingClientRect();
    const body = byId('annals-body').getBoundingClientRect();
    return r.top >= body.top - 1 && r.bottom <= Math.min(body.bottom, innerHeight) + 1 &&
      document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === document.activeElement;
  })()`), true, "'모두 받기' 뒤에 짚은 단추가 화면 밖에 있음");
  assert.equal(await evaluate('murim.state.title'), '', '칭호가 저절로 달림');
  // 뒤의 검사는 연대기 책갈피에서 시작한다
  await evaluate("document.querySelector('[data-annals-tab=chronicle]').click(); byId('annals-close').click()");

  // 휴대 기기(360×640)에서 200%를 골라 둔 채 다시 들어온다. 뒤쪽 본문이 창보다 넓어도 타이틀은 보이는 창 안에 놓이고,
  // 세 단추를 손가락으로 눌러 쓸 수 있어야 한다. 휴대 기기 흉내를 켜야 넓은 문서를 따라 배치 뷰포트가 늘어나는 것이 재현된다
  await viewport(360, 640, 1, true);
  await call('Emulation.setTouchEmulationEnabled', { enabled: true });
  await evaluate("localStorage.setItem('murim-sect-ui-scale', '2')");
  await reload('title-scale', '!!document.querySelector(".title.ready")');
  await evaluate('document.fonts.ready.then(() => true)');
  assert.equal(await evaluate('parseFloat(getComputedStyle(document.documentElement).fontSize)'), 32, '다시 들어와도 고른 배율 그대로');
  assert.deepEqual(await evaluate('[innerWidth, innerHeight]'), [360, 640], '타이틀이 떠 있는데 배치 뷰포트가 보이는 창보다 큼');
  const titleSpot = (act) => evaluate(`(() => {
    const el = document.querySelector('.title [data-act=${act}]');
    const r = el.getBoundingClientRect();
    const seen = r.left >= -1 && r.top >= -1 && r.right <= visualViewport.width + 1 && r.bottom <= visualViewport.height + 1;
    const point = { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    return seen && el.contains(document.elementFromPoint(point.x, point.y)) ? point : null;
  })()`);
  const tapTitle = async (act) => {
    const point = await titleSpot(act);
    assert.notEqual(point, null, `360×640의 200%: 타이틀의 ${act} 단추가 보이는 창 밖에 있음`);
    await call('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
    await call('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  for (const act of ['settings', 'credits']) {
    await tapTitle(act);
    await until(() => evaluate("!byId('settings').hidden"), `타이틀의 ${act} 단추를 눌러 설정창 열기`);
    assert.equal(await evaluate("document.querySelector('[data-set].on').dataset.set"), act === 'settings' ? 'view' : 'credits');
    assert.equal(await reach('settings-close'), true, `타이틀에서 연 설정창(${act})의 닫기에 닿지 않음`);
    await evaluate("byId('settings-close').click()");
  }
  assert.notEqual(await titleSpot('enter'), null, '360×640의 200%: 타이틀의 들어가기 단추가 보이는 창 밖에 있음');
  await tapTitle('enter');
  await until(() => evaluate('!!window.murim && !document.querySelector(".title")'), '200%의 타이틀에서 게임으로');
  await call('Emulation.setTouchEmulationEnabled', { enabled: false });
  await viewport(360, 640, 1);
  await evaluate(`byId('settings-open').click(); document.querySelector('[data-set=view]').click(); byId('ui-scale').querySelector('[data-value="0"]').click(); byId('settings-close').click()`);
  assert.equal(await evaluate('parseFloat(getComputedStyle(document.documentElement).fontSize)'), 16);

  await viewport(2048, 983, 1.25);
  assert.equal(await evaluate("performance.getEntriesByType('resource').some(r => r.name.endsWith('/hero-7-hit.webp'))"), false);
  await evaluate("murim.state.annals.rebirth = 1; byId('breath').focus()");
  await key('r', 82, 0, 'KeyR');
  await key('Tab', 9, 8);
  assert.equal(await evaluate("byId('annals-panel').contains(document.activeElement)"), true);
  await key('Tab', 9);
  assert.equal(await evaluate("document.activeElement === byId('annals-close')"), true);
  await key('r', 82, 0, 'KeyR');
  assert.equal(await evaluate("document.activeElement === byId('breath')"), true);
  await evaluate("byId('annals-open').click()");
  await key('Escape', 27);
  assert.equal(await evaluate("document.activeElement === byId('annals-open')"), true);
  await evaluate("byId('annals-open').click(); window.card = document.querySelector('[data-moment=rebirth]'); card.focus()");
  const count = await evaluate("byId('annals-count').textContent");
  await evaluate('murim.state.time += 7');
  await until(() => evaluate(`byId('annals-count').textContent !== ${JSON.stringify(count)}`), '기록의 플레이 시간 갱신');
  assert.equal(await evaluate('document.activeElement === card && card.isConnected'), true);
  await evaluate('card.click()');
  await until(() => evaluate('!!document.querySelector(".moment")'), '기록에서 큰 순간 다시 보기');
  await key('Tab', 9, 8);
  assert.equal(await evaluate('document.activeElement.matches(".moment-go")'), true);
  await until(async () => {
    await key('Escape', 27);
    return evaluate('!!document.querySelector(".moment.closing")');
  }, '큰 순간 닫기');
  await until(() => evaluate('!document.querySelector(".moment") && document.activeElement === card'), '기록의 그림으로 복귀');
  await evaluate("byId('annals-close').click(); murim.state.time = 2300");
  assert.equal(await evaluate("document.activeElement === byId('annals-open')"), true);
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
  console.log('모바일 첫 강화, 타이틀·설정·강호 기록의 키보드 이동, 좁은 창의 직접 고른 배율, 200%로 다시 들어온 휴대 기기의 타이틀, 큰 순간 다시 보기, 자동 저장·초기화·복구 검사 통과');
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
