import assert from 'node:assert/strict';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { until, withBrowser } from './browser-harness.mjs';

// Pages와 같은 하위 경로에서 공개 빌드 그대로 검사한다. 개발용 전역 객체나 게임 함수는 쓰지 않는다.
const pages = { base: '/murim-sect/' };
const old = await readFile(new URL('./fixtures/save-v2.json', import.meta.url), 'utf8');
const readSave = "JSON.parse(localStorage.getItem('murim-sect-save'))";
const byId = id => `[data-id="${id}"]`;
const node = selector => `document.querySelector(${JSON.stringify(selector)})`;
const ready = "!!document.querySelector('.title.ready')";
const ingame = "!document.querySelector('.title') && !!document.querySelector('.stage-wrap')";
const visible = id => `!!${node(byId(id))}?.getClientRects().length`;
const text = id => `${node(byId(id))}.textContent`;
const decode = file => {
  assert.ok(file.startsWith('MURIM-'));
  return JSON.parse(Buffer.from(file.slice(6), 'base64').toString('utf8'));
};

async function start(tab, url, width = 390, height = 844) {
  const { call } = tab;
  await call('Runtime.enable');
  await call('Page.enable');
  await call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
  await call('Emulation.setTouchEmulationEnabled', { enabled: true });
  await call('Page.navigate', { url });
  await waitFor(tab, ready, '게임 표지');
  await tab.evaluate('document.fonts.ready.then(() => true)');
}

async function waitFor({ evaluate }, predicate, message) {
  await until(async () => {
    try { return await evaluate(predicate); }
    catch (err) { if (/context/i.test(err.message)) return false; throw err; }
  }, message);
}

// 조작 영역의 가운데가 손가락에 닿는지 확인한 뒤 입력한다.
async function tap({ evaluate, call }, selector) {
  const point = await until(() => evaluate(`(() => {
    const target = ${node(selector)};
    if (!target?.getClientRects().length || target.disabled) return null;
    target.scrollIntoView({block:'center', behavior:'instant'});
    const r = target.getBoundingClientRect();
    const x = r.x + r.width / 2, y = r.y + r.height / 2;
    return x >= 0 && y >= 0 && x < visualViewport.width && y < visualViewport.height
      && target.contains(document.elementFromPoint(x,y)) ? {x,y} : null;
  })()`), '터치할 수 없음 ' + selector, 45);
  await call('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
  await call('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

async function pick(tab, name, contents, selector = byId('save-pick')) {
  const file = join(tab.profile, name);
  await writeFile(file, contents);
  const { root } = await tab.call('DOM.getDocument');
  const { nodeId } = await tab.call('DOM.querySelector', { nodeId: root.nodeId, selector });
  await tab.call('DOM.setFileInputFiles', { nodeId, files: [file] });
}

async function download(tab, selector) {
  const dir = join(tab.profile, 'downloads');
  await mkdir(dir, { recursive: true });
  await tab.call('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: dir });
  await tap(tab, selector);
  const file = await until(async () => (await readdir(dir)).find(name => name.endsWith('.txt')), '파일 내려받기');
  return readFile(join(dir, file), 'utf8');
}

async function picture(tab, name) {
  if (!process.argv.includes('--captures')) return;
  await delay(name === 'title' ? 2100 : 550);
  const { data } = await tab.call('Page.captureScreenshot', { format: 'webp', quality: 90 });
  await mkdir('node_modules/.murim-audit', { recursive: true });
  await writeFile(`node_modules/.murim-audit/release-${name}.webp`, Buffer.from(data, 'base64'));
}

async function checkWidth(tab) {
  const over = await tab.evaluate(`Array.from(document.querySelectorAll('html,.modal-sheet,.set-body,.save-help,.save-confirm,.save-recovery'))
    .filter(el => el.clientWidth && el.scrollWidth > el.clientWidth + 1)
    .map(el => [el.className || el.tagName, el.clientWidth, el.scrollWidth])`);
  assert.deepEqual(over, [], '화면 가로 넘침');
}

// 저장과 문의를 펼쳐 둔 채 전화기 회전과 창 크기 변경을 재현한다.
async function checkSizes(tab) {
  const sizes = [[320,568], [360,640], [640,360], [768,1024], [1280,720], [1920,1080], [390,844]];
  for (const [width, height] of sizes) {
    await tab.call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 1000 });
    await delay(300);
    await checkWidth(tab);
    const blocked = await tab.evaluate(`['[data-id=save-file]', '.save-col .file-pick', '.save-help summary',
      '.save-help button', '[data-id=settings-close]'].filter(selector => {
        const el = document.querySelector(selector);
        el.scrollIntoView({ block: 'center', behavior: 'instant' });
        const r = el.getBoundingClientRect();
        return !el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      })`);
    assert.deepEqual(blocked, [], `${width}×${height} 저장 조작`);
    await tap(tab, byId('settings-close'));
    await waitFor(tab, `!${visible('settings-close')}`, '설정 닫기');
    assert.equal(await tab.evaluate(`Array.from(document.querySelectorAll('.title button')).every(el => {
      const r = el.getBoundingClientRect();
      return r.top >= 0 && r.left >= -1 && r.right <= visualViewport.width + 1 && r.bottom <= visualViewport.height + 1
        && el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
    })`), true, `${width}×${height} 표지 단추`);
    if (width !== 390) await openSaves(tab);
  }
}

async function openSaves(tab) {
  await tap(tab, '.title [data-act=settings]');
  await tap(tab, '[data-set=save]');
  await waitFor(tab, visible('save-file'), '저장 책갈피');
  await checkWidth(tab);
  for (const selector of [byId('settings-close'), '[data-set=save]', byId('save-file'), '.save-col .file-pick']) {
    const rect = await tab.evaluate(`${node(selector)}.getBoundingClientRect().toJSON()`);
    assert.ok(rect.height >= 44 && rect.width >= 44, '저장 조작 영역 ' + selector);
  }
}

async function adopt(tab) {
  await waitFor(tab, visible('save-confirm'), '교체 전 비교');
  assert.equal(await tab.evaluate(visible('reset')), false);
  assert.ok(['save-cancel','save-confirm'].includes(await tab.evaluate('document.activeElement.dataset.id')));
  await checkWidth(tab);
  await tap(tab, byId('save-adopt'));
  await waitFor(tab, `${text('save-hint')}.startsWith('불러온')`, '교체 후 안내');
  await checkWidth(tab);
}

// 파일을 비교할 때는 기존 세계를 유지하고, 확정한 뒤에만 표지와 차림을 바꾼다.
await withBrowser(pages, async tab => {
  const cover = async name => {
    await waitFor(tab, `document.querySelector('.title-art')?.currentSrc.endsWith('/${name}.webp') &&
      document.querySelector('.title-art').naturalWidth > 0`, name);
  };
  const kalpa = await readFile(new URL('./fixtures/journey/kalpa.json', import.meta.url), 'utf8');
  await start(tab, tab.url);
  await cover('title-jianghu-tall');
  await openSaves(tab);
  await pick(tab, '대승.txt', kalpa);
  await waitFor(tab, visible('save-confirm'), '등선한 파일 비교');
  await cover('title-jianghu-tall');
  await adopt(tab);
  await cover('title-heaven-tall');
  await tap(tab, byId('settings-close'));
  await tab.call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await cover('title-heaven');
  await tab.evaluate('window.beforeReload = true');
  await tab.call('Page.reload');
  await waitFor(tab, `!window.beforeReload && ${ready}`, '선계 저장 재접속');
  await cover('title-heaven');
  assert.deepEqual(await tab.evaluate(`performance.getEntriesByType('resource')
    .filter(e => e.name.includes('/assets/title')).map(e => e.name.split('/').pop())`), ['title-heaven.webp']);
  const point = await tab.evaluate(`(() => {
    const rect = document.querySelector('.title-enter').getBoundingClientRect();
    return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
  })()`);
  await tab.call('Input.dispatchMouseEvent', { type: 'mouseMoved', ...point });
  await waitFor(tab, `document.querySelector('.title-enter:hover') &&
    getComputedStyle(document.querySelector('.title-enter')).backgroundImage.includes('linear-gradient')`, '마우스를 올려도 이어 하기의 밝은 바탕 유지');
  await openSaves(tab);
  await pick(tab, '화경.txt', old);
  await adopt(tab);
  await cover('title-jianghu');
  assert.deepEqual(tab.pageErrors, []);
  console.log('표지의 진행 교체, 화면 회전, 선계 재접속과 강호 복귀 통과');
});

// 실제 경과 시간과 두 저장 사이의 수련 시간을 비교한다. 표지에서 기다린 시간은 제외한다.
async function checkSpeed({ evaluate }, speed) {
  const sample = () => evaluate(`(() => {
    const now = Date.now();
    window.dispatchEvent(new Event('pagehide'));
    return [now, ${readSave}.state.time];
  })()`);
  const [start, before] = await sample();
  await delay(1800);
  const [end, after] = await sample();
  const expected = (end - start) / 1000 * speed;
  assert.ok(Math.abs(after - before - expected) < 0.3, `${speed}배속 수련 ${after - before}초, 기대 ${expected}초`);
}

let exported;
await withBrowser(pages, async tab => {
  const { url, evaluate, pageErrors } = tab;
  await start(tab, url + '?speed=10&notitle&ending&moment=rebirth');
  assert.equal(await evaluate(readSave), null);
  assert.equal(await evaluate("document.querySelector('.title-enter b').textContent"), '입문하기');
  assert.match(await evaluate("document.querySelector('.title-away').textContent"), /10배속.*이 브라우저/);
  assert.match(await evaluate('document.title'), /^10배속/);
  await picture(tab, 'title');
  await openSaves(tab);
  await pick(tab, '옛 진행.txt', old);
  await waitFor(tab, visible('save-confirm'), '2판 비교');
  assert.match(await evaluate(text('cmp-next-from')), /2판\s*→\s*3판/);
  assert.equal(await evaluate("!!document.querySelector('.modal-sheet .ink-more.on')"), false, '비교가 한 화면에 들어오면 스크롤 표시를 거둔다');
  assert.equal(await evaluate(readSave), null);
  await picture(tab, 'compare');
  await tap(tab, byId('save-cancel'));
  await waitFor(tab, visible('save-file'), '취소 뒤 원본');
  assert.equal(await evaluate(readSave), null);
  // 파일 선택이 늦게 끝나도 그 사이에 붙여 넣은 진행이 밀려나지 않는다.
  await evaluate(`window.originalFileText = File.prototype.text;
    File.prototype.text = function() {
      return new Promise(resolve => { window.finishReading = () => resolve(originalFileText.call(this)); });
    }`);
  await pick(tab, '아직 읽는 중.txt', old);
  await waitFor(tab, '!!window.finishReading', '파일 읽기 시작');
  await tap(tab, byId('save-text'));
  await tab.call('Input.insertText', { text: old });
  await waitFor(tab, visible('save-confirm'), '붙여넣기 비교');
  await evaluate('File.prototype.text = originalFileText; finishReading()');
  await delay(250);
  assert.match(await evaluate(text('cmp-next-from')), /^저장 내용/);
  await tap(tab, byId('save-cancel'));
  await waitFor(tab, visible('save-file'), '붙여넣기 취소');
  await pick(tab, '옛 진행.txt', old);
  await adopt(tab);
  const saved = await evaluate(readSave);
  assert.equal(saved.version, 3);
  assert.equal(saved.state.time, 34200);
  assert.equal(saved.state.rebirths, 13);
  for (const [file, hint] of [['MURIM-!', '읽을 수 없다'], ['{"app":"murim-sect","version":4}', '새로운 판'], ['{"app":"other","version":3}', '다른 게임']]) {
    await pick(tab, '거부.txt', file);
    await waitFor(tab, `${text('save-hint')}.includes('${hint}')`, hint);
    assert.equal(await evaluate(visible('save-confirm')), false);
    assert.deepEqual(await evaluate(readSave), saved);
  }
  exported = await download(tab, byId('save-file'));
  assert.deepEqual(decode(exported).state, saved.state);
  await tap(tab, '.save-help summary');
  await waitFor(tab, "!!document.querySelector('.save-help[open] textarea')?.value", '문의용 정보');
  const diagnosis = await evaluate("document.querySelector('.save-help textarea').value");
  assert.match(diagnosis, /저장 형식 3판/);
  assert.doesNotMatch(diagnosis, /MURIM-|진행\.txt|34200|speed|http|seed/);
  await evaluate("document.querySelector('.save-help').scrollIntoView({block:'start'})");
  await picture(tab, 'help');
  await checkSizes(tab);
  await tap(tab, '.title-enter');
  await waitFor(tab, ingame, '공개판 입장');
  await checkSpeed(tab, 10);
  assert.match(await evaluate('document.title'), /^10배속/);
  assert.equal(await evaluate("'murim' in window || !!document.querySelector('.ending,.moment')"), false);
  await start(tab, url);
  assert.equal(await evaluate("document.querySelector('.title-enter b').textContent"), '이어 하기');
  assert.doesNotMatch(await evaluate("document.title + document.querySelector('.title-away').textContent"), /배속/);
  await tap(tab, '.title-enter');
  await waitFor(tab, ingame, '기본 주소로 이어 하기');
  await checkSpeed(tab, 1);
  assert.deepEqual(pageErrors, []);
  console.log('공개판 10배속과 기본 속도 복귀, 장면·개발자 옵션 차단, 2→3판 이전·취소, 손상·다른 게임·미래 파일 거절, 실제 파일 저장 통과');
});

// 다운로드 폴더도 저장소도 다른 브라우저에서 파일만으로 복구한다.
await withBrowser(pages, async tab => {
  const { url, evaluate, pageErrors, newTab, call } = tab;
  await start(tab, url, 360, 640);
  assert.equal(await evaluate(readSave), null);
  await tap(tab, '.title [data-act=settings]');
  await tap(tab, '[data-id=ui-scale] [data-value="2"]');
  await waitFor(tab, "parseFloat(getComputedStyle(document.documentElement).fontSize) === 32", '200% 확대');
  await tap(tab, '[data-set=save]');
  await waitFor(tab, visible('save-file'), '200% 저장');
  await pick(tab, '복원할-진행-무림문파-아주긴이름-20261212-1435.txt', exported);
  await adopt(tab);
  assert.deepEqual(await evaluate(`${readSave}.state`), decode(exported).state);
  await tap(tab, byId('settings-close'));
  await picture(tab, 'large');
  await tap(tab, '.title-enter');
  await waitFor(tab, ingame, '파일 복구 뒤 입장');
  const other = await newTab();
  try {
    await start(other, url, 360, 640);
    await waitFor(tab, "!!document.querySelector('[data-elsewhere=resume]') && document.querySelector('#app').inert", '먼저 연 탭의 저장 중단');
    const before = await evaluate(readSave);
    await evaluate("window.dispatchEvent(new Event('pagehide'))");
    assert.deepEqual(await evaluate(readSave), before);
    await call('Page.bringToFront');
    await tap(tab, '[data-elsewhere=resume]');
    await waitFor(other, "!!document.querySelector('[data-elsewhere=resume]')", '둘째 탭 물러남');
    await waitFor(tab, ingame + " && !document.querySelector('.elsewhere')", '먼저 연 탭에서 이어 하기');
    assert.deepEqual(other.pageErrors, []);
  } finally {
    other.socket.close();
  }
  // 타이머보다 pagehide가 먼저 불린다. 같은 시각에 두 번 불려도 한 번만 정산해야 한다.
  const [before, once, twice] = await evaluate(`(() => {
    const real = Date.now, start = real();
    const save = () => { window.dispatchEvent(new Event('pagehide')); return ${readSave}.state.time; };
    try {
      Date.now = () => start;
      const prior = save();
      Date.now = () => start + 601000;
      return [prior, save(), save()];
    } finally { Date.now = real; }
  })()`);
  assert.ok(Math.abs(once - before - 601) < 0.2, `절전 직후 경과 ${once - before}초`);
  assert.equal(twice, once);
  assert.deepEqual(pageErrors, []);
  console.log('빈 프로필 파일 복원, 360×640 200% 터치, 두 탭 교대, 절전 직후 601초 한 번만 정산 통과');
});

// 주 사본 손상으로 게임을 열지 못해도 교체 직전의 사본은 파일로 구할 수 있다.
await withBrowser(pages, async tab => {
  const { call, url, evaluate, pageErrors } = tab;
  await call('Page.enable');
  await call('Runtime.enable');
  await call('Emulation.setDeviceMetricsOverride', { width: 360, height: 740, deviceScaleFactor: 1, mobile: true });
  await call('Emulation.setTouchEmulationEnabled', { enabled: true });
  const seed = await call('Page.addScriptToEvaluateOnNewDocument', { source: `
    localStorage.setItem('murim-sect-save', 'broken');
    localStorage.setItem('murim-sect-before', ${JSON.stringify(old)});
  ` });
  await call('Page.navigate', { url });
  await waitFor(tab, "!!document.querySelector('.recovery-before:not([hidden])')", '손상된 저장에서 직전 진행 찾기');
  await call('Page.removeScriptToEvaluateOnNewDocument', seed);
  assert.equal(await evaluate('document.activeElement.textContent'), '다시 읽기');
  await checkWidth(tab);
  await picture(tab, 'recovery');
  const rescued = decode(await download(tab, '.recovery-before button'));
  assert.equal(rescued.state.time, 34200);
  assert.equal(rescued.version, 3);
  await evaluate("window.dispatchEvent(new Event('pagehide'))");
  assert.equal(await evaluate("localStorage.getItem('murim-sect-save')"), 'broken');
  assert.equal(await evaluate("localStorage.getItem('murim-sect-before')"), old);
  await pick(tab, '되찾은 진행.txt', exported, '.recovery-options input');
  await waitFor(tab, "document.querySelector('.recovery-check p').textContent.includes('되찾은 진행.txt')", '복구할 파일 비교');
  await tap(tab, '[data-cancel]');
  assert.equal(await evaluate("localStorage.getItem('murim-sect-save')"), 'broken');
  await tap(tab, '[data-previous]');
  await waitFor(tab, "document.querySelector('.recovery-check p').textContent.includes('직전 진행')", '복구할 직전 기록 확인');
  await picture(tab, 'confirm');
  await tap(tab, '[data-recover]');
  await waitFor(tab, ready, '같은 브라우저에서 복구 후 재접속');
  assert.equal(await evaluate("document.querySelector('.title-enter b').textContent"), '이어 하기');
  const copies = await evaluate(`new Promise((resolve, reject) => {
    const open = indexedDB.open('murim-sect');
    open.onsuccess = () => {
      const tx = open.result.transaction('saves');
      const reads = ['damaged','main','backup'].map(key => tx.objectStore('saves').get(key));
      tx.oncomplete = () => { open.result.close(); resolve(reads.map(r => JSON.parse(r.result))); };
      tx.onabort = () => reject(tx.error);
    };
    open.onerror = () => reject(open.error);
  })`);
  assert.equal(copies[0].local, 'broken');
  assert.deepEqual(copies[1].state, rescued.state);
  assert.deepEqual(copies[2], copies[1]);
  assert.equal(await evaluate("localStorage.getItem('murim-sect-before')"), old);
  assert.deepEqual(pageErrors, []);
  console.log('손상 시 원본 보호, 파일 추출과 취소, 직전 진행으로 복구 후 재접속 통과');
});
