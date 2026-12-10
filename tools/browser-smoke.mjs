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
async function until(check, label, tries = 150) {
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

const port = await debugPort();
const blank = 'data:text/plain,' + randomUUID();
const profile = await mkdtemp(join(tmpdir(), 'murim-browser-'));
const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 4173, open: false } });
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
  // 타이틀 화면과 본문에서 Ctrl+A로 글자가 선택되지 않는지 확인한다 (modifiers 2 = Ctrl)
  await key('a', 65, 2, 'KeyA');
  assert.equal(await evaluate('window.getSelection().toString()'), '');
  assert.deepEqual(
    await evaluate('[getComputedStyle(document.body).userSelect, getComputedStyle(document.body).cursor]'),
    ['none', 'default'],
  );
  await evaluate('document.querySelector("[data-act=credits]").focus()');
  await key('Tab', 9);
  assert.equal(await evaluate('document.activeElement.dataset.act'), 'settings');
  await key('Tab', 9, 8);
  assert.equal(await evaluate('document.activeElement.dataset.act'), 'credits');
  await evaluate(`const opener = document.querySelector('[data-act=settings]'); opener.focus(); opener.click()`);
  // 저장 입력 칸에서는 글자 선택과 Ctrl+A 전체 선택이 그대로 동작한다
  await evaluate(`document.querySelector('[data-set=save]').click(); const ta = byId('save-text'); ta.value = 'test-save'; ta.focus(); ta.setSelectionRange(0, 0)`);
  assert.deepEqual(
    await evaluate(`(() => { const s = getComputedStyle(byId('save-text')); return [s.userSelect, s.cursor]; })()`),
    ['text', 'text'],
  );
  await key('a', 65, 2, 'KeyA');
  assert.deepEqual(
    await evaluate(`(() => { const ta = byId('save-text'); const r = [ta.selectionStart, ta.selectionEnd]; ta.value = ''; return r; })()`),
    [0, 9],
  );
  await evaluate(`document.querySelector('[data-set=view]').click()`);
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
  // 넓은 창에서 모바일 폭으로 줄어든 직후에도 먹 굴림 흐림이 창 밖으로 삐져나와 뷰포트 배율이 흔들리지 않는다
  assert.equal(await evaluate('document.documentElement.scrollWidth <= window.innerWidth && visualViewport.scale === 1'), true);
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
  // 강호 기록 본문도 메인 서랍과 같은 먹 굴림(막대 숨김·가로 넘침 없음·원형 꺾쇠 단추)을 쓴다
  assert.equal(await evaluate(`(() => {
    const sheet = byId('annals-sheet');
    const body = byId('annals-body');
    const more = sheet.querySelector(':scope > .ink-more');
    const ledgerMore = document.querySelector('.right > .ink-more');
    if (!more || !ledgerMore) return false;
    const cs = getComputedStyle(more);
    const lcs = getComputedStyle(ledgerMore);
    return body.classList.contains('ink-scroll') &&
      sheet.classList.contains('ink-host') &&
      getComputedStyle(body).scrollbarWidth === 'none' &&
      sheet.scrollWidth <= sheet.clientWidth + 1 &&
      body.scrollWidth <= body.clientWidth + 1 &&
      more.classList.contains('on') &&
      cs.borderRadius === lcs.borderRadius &&
      cs.backgroundColor === lcs.backgroundColor;
  })()`), true, '강호 기록의 먹 굴림 표시가 메인 서랍과 다름');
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

  // 여기부터 둘은 배율을 200%로 올린 좁은 창에서 본다
  const setScale = (value) => evaluate(`byId('settings-open').click(); document.querySelector('[data-set=view]').click(); byId('ui-scale').querySelector('[data-value="${value}"]').click(); byId('settings-close').click()`);
  // 부드럽게 굴러가는 것이 멎을 때까지 기다린다
  const settle = async () => {
    let last = await evaluate('Math.round(scrollY)');
    for (let i = 0; i < 40; i++) {
      await delay(150);
      const now = await evaluate('Math.round(scrollY)');
      if (now === last) return;
      last = now;
    }
    throw new Error('화면이 굴러가는 것이 멎지 않음');
  };
  // 갓 시작한 진행이라 길잡이의 쪽지가 떠 있다. 200%의 좁은 창에서는 쪽지가 편 칸을 덮으므로 끄고 본다. 뒤의 검사는 길잡이를 보지 않는다
  await evaluate("document.querySelector('[data-guide=off]').click()");
  await until(() => evaluate("document.querySelector('.guide').hidden"), '길잡이 끄기');
  await viewport(360, 640, 1);

  // 큰 순간의 그림을 Esc로 걷는다. 뜬 직후에 누른 것은 받지 않으므로 걷히기 시작할 때까지 되풀이한다
  const leaveMoment = async (where) => {
    await until(async () => {
      await key('Escape', 27);
      return evaluate('!!document.querySelector(".moment.closing")');
    }, where + ': 큰 순간 닫기');
    await until(() => evaluate('!document.querySelector(".moment")'), where + ': 큰 순간이 걷힘');
  };
  // 100%의 작은 창(360×640)에서는 큰 순간의 글과 '이어 간다'가 굴리지 않고 다 보인다.
  // 글 상자의 위 끝을 60vh에 못 박았더니 글이 27px 넘쳐, 굴리지 않으면 단추의 아래가 창에 잘렸다
  await evaluate("byId('annals-open').click(); document.querySelector('[data-annals-tab=chronicle]').click(); document.querySelector('[data-moment=rebirth]').click()");
  await until(() => evaluate('!!document.querySelector(".moment.ready")'), '360×640의 100%: 큰 순간');
  await until(() => evaluate(`(() => {
    const q = (s) => document.querySelector('.moment ' + s);
    const cap = q('.moment-caption');
    const last = [q('.moment-line'), q('.moment-when')].filter((el) => !el.hidden).at(-1).getBoundingClientRect();
    const go = q('.moment-go').getBoundingClientRect();
    return cap.scrollTop === 0 && cap.scrollHeight <= cap.clientHeight + 1 && last.bottom <= go.top + 0.5 && go.bottom <= innerHeight + 0.5 &&
      q('.moment-go').contains(document.elementFromPoint(go.x + go.width / 2, go.y + go.height / 2));
  })()`), "360×640의 100%: 큰 순간의 '이어 간다'가 굴리지 않으면 다 보이지 않음");
  await leaveMoment('360×640의 100%');
  await evaluate("byId('annals-close').click()");

  await setScale(2);

  // '다음 해금'을 Enter로 눌러 잠긴 책갈피를 펴면 포커스가 편 칸의 이름으로 간다. 단추에 남으면 Tab 한 번에 화면이 되돌아갔다.
  // 그 이름은 위에 붙어 따라다니는 책갈피 줄에 가리지 않아야 한다
  await until(() => evaluate("!!byId('realm-next').dataset.target"), "'다음 해금'이 가리키는 책갈피");
  await evaluate("byId('realm-next').scrollIntoView({ block: 'center' }); byId('realm-next').focus()");
  await call('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' });
  await call('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  await until(() => evaluate("!byId('locked-panel').hidden && document.activeElement === byId('locked-name')"), "'다음 해금'으로 편 칸의 이름에 포커스");
  const lockedNameSeen = () => evaluate(`(() => {
    const el = byId('locked-name');
    const r = el.getBoundingClientRect();
    return r.top >= -1 && r.bottom <= innerHeight + 1 && el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
  })()`);
  // 화면이 부드럽게 굴러 내려온다(0.7초쯤). 이름이 보일 때까지 기다리고, 다 멎은 뒤에도 보이는지 본다
  await until(lockedNameSeen, "360×640의 200%: '다음 해금'으로 편 칸의 이름이 가려지거나 화면 밖에 있음");
  await settle();
  assert.equal(await lockedNameSeen(), true, "360×640의 200%: 화면이 멎자 편 칸의 이름이 가려지거나 화면 밖으로 나감");
  // 거꾸로 한 칸 가면 위에 붙은 책갈피 줄의 단추다. 화면이 되돌아가지 않고 편 칸이 그대로 보인다
  await key('Tab', 9, 8);
  assert.equal(await evaluate('!!document.activeElement.dataset.tab'), true, "편 칸의 이름에서 Shift+Tab을 누르면 책갈피로 가야 함");
  await settle();
  assert.equal(await lockedNameSeen(), true, '360×640의 200%: 책갈피로 옮겨 가자 편 칸이 화면 밖으로 밀림');
  await evaluate("document.querySelector('[data-tab=train]').click()");

  // 큰 순간의 글과 '이어 간다'는 한 줄기로 쌓인다. 200%에서 마지막 줄이 단추와 겹치거나(500×800, 1300×930) 창 아래로 잘렸다(360×640).
  // 글이 자리보다 길면 그 안에서 굴려, 처음(제목)과 끝(단추)에 모두 닿는다
  await evaluate("byId('annals-open').click(); document.querySelector('[data-annals-tab=chronicle]').click()");
  for (const [width, height] of [[360, 640], [500, 800], [1300, 930]]) {
    const where = `${width}×${height}의 200%`;
    await viewport(width, height, 1);
    // 좁은 창에서는 큰 순간이 떠 있는 동안 본문을 가로로 잘라 문서가 창만큼 좁아진다. 가로로 밀어 둔 자리는 걷은 뒤에 되돌아와야 한다.
    // 문서가 창보다 넓은 360에서만 본다(470px). 끝까지 밀지 않고 조금만 민다
    const panned = width === 360 ? await evaluate('scrollTo(60, scrollY), Math.round(scrollX)') : null;
    await evaluate("document.querySelector('[data-moment=rebirth]').click()");
    await until(() => evaluate('!!document.querySelector(".moment.ready")'), where + ': 큰 순간');
    // 글이 떠오르는 동안에는 자리가 조금씩 움직인다. 자리를 잡을 때까지 기다린다
    await until(async () => {
      await key('End', 35);
      return evaluate(`(() => {
        const q = (s) => document.querySelector('.moment ' + s);
        const last = [q('.moment-line'), q('.moment-when')].filter((el) => !el.hidden).at(-1).getBoundingClientRect();
        const go = q('.moment-go').getBoundingClientRect();
        return last.bottom <= go.top + 0.5 && go.top >= 0 && go.bottom <= innerHeight + 0.5 &&
          q('.moment-go').contains(document.elementFromPoint(go.x + go.width / 2, go.y + go.height / 2));
      })()`);
    }, where + ": 큰 순간의 글이 '이어 간다'와 겹치거나, 단추에 굴려서 닿지 못함");
    await until(async () => {
      await key('Home', 36);
      return evaluate(`(() => {
        const cap = document.querySelector('.moment-caption');
        const name = document.querySelector('.moment-name').getBoundingClientRect();
        return cap.scrollTop === 0 && name.top >= Math.max(0, cap.getBoundingClientRect().top) - 0.5;
      })()`);
    }, where + ': 큰 순간의 제목에 굴려서 닿지 못함');
    await leaveMoment(where);
    if (panned !== null) {
      assert.equal(await evaluate('Math.round(scrollX)'), panned, where + ': 큰 순간을 걷은 뒤 가로로 보던 자리가 달라짐');
      await evaluate('scrollTo(0, scrollY)');
    }
  }
  await evaluate("byId('annals-close').click()");
  await viewport(360, 640, 1);
  await setScale(0);
  assert.equal(await evaluate('parseFloat(getComputedStyle(document.documentElement).fontSize)'), 16);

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

  // 같은 휴대 기기 흉내의 200%에서 큰 순간을 연다. 타이틀이 걷히면 본문이 다시 배치 뷰포트를 넓히고(470×836), 큰 순간이 그것을 따라 놓여서
  // 글을 끝까지 굴려도 '이어 간다'가 보이는 창의 아래(731~788px)에 남았다. 떠 있는 동안에는 배치 뷰포트가 보이는 창과 같아야 하고,
  // 손가락으로 글을 끌어 단추에 닿고, 눌러서 걷을 수 있어야 한다
  await evaluate("murim.state.annals.rebirth = 1; byId('annals-open').click(); document.querySelector('[data-annals-tab=chronicle]').click(); document.querySelector('[data-moment=rebirth]').click()");
  await until(() => evaluate('!!document.querySelector(".moment.ready")'), '휴대 기기의 200%: 큰 순간');
  await until(() => evaluate('innerWidth === 360 && innerHeight === 640'), '휴대 기기의 200%: 큰 순간이 떠 있는데 배치 뷰포트가 보이는 창보다 큼');
  const goSpot = () => evaluate(`(() => {
    const go = document.querySelector('.moment-go');
    const r = go.getBoundingClientRect();
    const seen = r.left >= -1 && r.top >= -1 && r.right <= visualViewport.width + 1 && r.bottom <= visualViewport.height + 1;
    const point = { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    return seen && go.contains(document.elementFromPoint(point.x, point.y)) ? point : null;
  })()`);
  await until(async () => {
    // 글 상자의 아래쪽에 손가락을 대고 위로 끌었다 뗀다
    const drag = await evaluate(`(() => {
      const r = document.querySelector('.moment-caption').getBoundingClientRect();
      return { x: r.x + r.width / 2, from: r.bottom - 24, to: r.top + 24 };
    })()`);
    await call('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: drag.x, y: drag.from }] });
    for (let step = 1; step <= 10; step++) {
      await call('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: drag.x, y: drag.from + ((drag.to - drag.from) * step) / 10 }] });
      await delay(16);
    }
    await call('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await delay(200);
    return goSpot();
  }, "휴대 기기의 200%: 큰 순간의 글을 손가락으로 끌어도 '이어 간다'가 보이는 창 안에 오지 않음");
  assert.equal(await evaluate('!!document.querySelector(".moment") && !document.querySelector(".moment.closing")'), true, '휴대 기기의 200%: 글을 끌었는데 큰 순간이 걷힘');
  await until(async () => {
    const point = await goSpot();
    if (point) {
      await call('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
      await call('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    }
    return evaluate('!document.querySelector(".moment") || !!document.querySelector(".moment.closing")');
  }, "휴대 기기의 200%: '이어 간다'를 손가락으로 눌러도 큰 순간이 걷히지 않음");
  await until(() => evaluate('!document.querySelector(".moment")'), '휴대 기기의 200%: 큰 순간이 걷힘');
  await evaluate("byId('annals-close').click()");
  await call('Emulation.setTouchEmulationEnabled', { enabled: false });
  await viewport(360, 640, 1);
  await evaluate(`byId('settings-open').click(); document.querySelector('[data-set=view]').click(); byId('ui-scale').querySelector('[data-value="0"]').click(); byId('settings-close').click()`);
  assert.equal(await evaluate('parseFloat(getComputedStyle(document.documentElement).fontSize)'), 16);

  await viewport(2048, 983, 1.25);
  assert.equal(await evaluate("performance.getEntriesByType('resource').some(r => r.name.endsWith('/hero-7-hit.webp'))"), false);

  // 넓은 화면에서 작은 돌파의 제목은 3.5rem이다. 뒤에 놓인 공통 규칙(6rem)에 덮였었다
  assert.deepEqual(await evaluate(`(() => {
    const banner = byId('banner');
    const kept = banner.dataset.moment;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const size = (kind) => { banner.dataset.moment = kind; return Math.round(parseFloat(getComputedStyle(byId('banner-title')).fontSize) / rem * 100) / 100; };
    const sizes = [size('minor'), size('major')];
    banner.dataset.moment = kept;
    return sizes;
  })()`), [3.5, 6], '넓은 화면의 작은 돌파 제목 크기');

  // 알림이 걷힐 때 연출의 이름만 떨어진 채 숨지 않은 모습이 한 프레임이라도 그려지면 번쩍인다
  await evaluate(`(() => {
    window.seen = { bare: 0, shown: 0, done: false };
    const node = byId('banner');
    const watch = () => {
      if (!node.hidden) {
        seen.shown++;
        if (!node.classList.contains('show')) seen.bare++;
      }
      if (!seen.done) requestAnimationFrame(watch);
    };
    requestAnimationFrame(watch);
    const s = murim.state;
    const req = murim.G.breakRequirement(s.stage);
    s.qi = req.qi * 2;
    s.fame = req.fame * 2;
  })()`);
  await until(() => evaluate("!byId('break').disabled"), '돌파 준비');
  await evaluate("byId('break').click()");
  await until(() => evaluate("!byId('banner').hidden"), '돌파 알림');
  await until(() => evaluate("byId('banner').hidden"), '돌파 알림이 걷힘');
  await delay(200);
  assert.deepEqual(await evaluate('seen.done = true, [seen.bare, seen.shown > 0]'), [0, true], '걷힌 돌파 알림이 다시 번쩍임');

  // 사다리를 펼쳐 둔 채 내공만 오르면 틀은 그대로 두고 수치만 고쳐 적는다. 오를 때마다 틀을 통째로 다시 지었었다
  await evaluate('murim.state.skills.swordArt = Math.max(1, murim.state.skills.swordArt)');
  await until(() => evaluate("document.querySelector('[data-tab=sect]').classList.contains('locked-next')"), '문파가 다음 해금');
  await evaluate("document.querySelector('[data-tab=sect]').click()");
  await until(() => evaluate("!byId('locked-ladder').hidden && !!document.querySelector('.ladder-step') && !!document.querySelector('[data-live=qi]')?.textContent"), '문파의 사다리');
  await evaluate(`(() => {
    window.rung = document.querySelector('.ladder-step');
    window.rebuilt = 0;
    new MutationObserver((list) => { for (const m of list) for (const n of m.addedNodes) if (n.nodeType === 1) rebuilt++; })
      .observe(byId('locked-ladder'), { childList: true, subtree: true });
  })()`);
  for (const share of [0.2, 0.4, 0.6]) {
    const before = await evaluate("document.querySelector('[data-live=qi]').textContent");
    await evaluate(`murim.state.qi = murim.G.breakRequirement(murim.state.stage).qi * ${share}`);
    await until(() => evaluate(`document.querySelector('[data-live=qi]').textContent !== ${JSON.stringify(before)}`), '사다리의 내공 수치 갱신');
  }
  assert.deepEqual(await evaluate("[rung.isConnected && rung === document.querySelector('.ladder-step'), rebuilt]"), [true, 0], '내공만 올랐는데 사다리의 틀을 다시 지음');
  await evaluate("document.querySelector('[data-tab=train]').click()");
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
  console.log('모바일 첫 강화, 타이틀·설정·강호 기록의 키보드 이동, 좁은 창의 직접 고른 배율, 200%의 다음 해금 포커스와 큰 순간의 글·단추, 200%로 다시 들어온 휴대 기기의 타이틀과 큰 순간, 작은 돌파 제목·알림 걷힘·사다리 틀 재사용, 큰 순간 다시 보기, 자동 저장·초기화·복구 검사 통과');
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
