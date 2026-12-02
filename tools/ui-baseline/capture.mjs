import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { preview } from 'vite';

// 촬영 환경에 이미 있는 Playwright를 쓴다. 게임 의존성으로 싣지 않는다.
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const target = process.argv[2];
if (!target) throw Error('촬영 결과를 담을 새 폴더를 지정한다.');
const output = resolve(target);
await mkdir(output);
const photos = !process.argv.includes('--geometry-only');
const sizes = [[2048, 983, 1.25], [2560, 1440, 1], [1920, 969, 1], [1300, 930, 1], [500, 800, 1]];

// 같은 시간과 진행에서 비교해야 자릿수·자동 강화·막대 길이의 차이를 오차로 세지 않는다.
function setProgress(world) {
  const { state: s, G } = window.murim;
  const sky = world === 'immortal';
  const stage = sky ? 42 : 18;
  const need = G.breakRequirement(stage);
  Object.assign(s, G.createState(), {
    stage, peak: stage, ascended: sky, time: 19440, lifeTime: 9650,
    skills: { mentalArt: 93, swordArt: 76, footwork: 57, bodyGuard: 54 },
    qi: Math.round(need.qi * 0.63), fame: Math.round(need.fame * 0.82),
    rank: sky ? 172 : 68, silver: 3478000, bone: 38, rebirths: 2,
    disciples: [32, 9, 3, 1], halls: { trainingGround: 3, escortAgency: 2, seclusionRoom: 1 },
    meridians: 4, weapon: 2, manuals: 3, relics: 2, tourBest: 3, springs: 5,
    root: sky ? 12 : 0, sbone: sky ? 3 : 0, kalpas: sky ? 1 : 0, incense: sky ? 32800 : 0,
    annals: { 'realm-0': 0, 'realm-1': 720, 'realm-2': 1620, rebirth: 9300 },
  });
}

// 좌표는 창 기준 CSS 픽셀이다. 각 글 조각의 실측 사각형을 남겨 줄 바꿈도 대조할 수 있다.
function measure(selector) {
  const round = value => Math.round(value * 1000) / 1000;
  const rect = r => [r.x, r.y, r.width, r.height].map(round);
  function key(el) {
    if (el.id) return '#' + el.id;
    for (const attr of ['data-id', 'data-tab', 'data-panel', 'data-set', 'data-act']) {
      if (el.hasAttribute(attr)) return '[' + attr + '=' + JSON.stringify(el.getAttribute(attr)) + ']';
    }
    if (el === document.body) return 'body';
    const parent = el.parentElement;
    const peers = Array.from(parent.children).filter(child => child.localName === el.localName);
    return key(parent) + '>' + el.localName + (peers.length > 1 ? ':nth-of-type(' + (peers.indexOf(el) + 1) + ')' : '');
  }
  const boxes = {};
  const textRuns = {};
  const roots = document.querySelectorAll(selector);
  for (const root of roots) {
    for (const el of [root, ...root.querySelectorAll('*')]) {
      if (!(el instanceof HTMLElement) || !el.getClientRects().length || getComputedStyle(el).visibility === 'hidden') continue;
      // 먼 산의 움직임은 타이틀 레이아웃이 아니다. 화면에 붙어 있는 제목과 메뉴를 잰다.
      if (el.matches('.title-art, .guide-origin')) continue;
      const id = key(el);
      const bounds = el.getBoundingClientRect();
      if (!bounds.width && !bounds.height) continue;
      boxes[id] = rect(bounds);
      const fragments = [];
      for (const node of el.childNodes) {
        if (node.nodeType !== Node.TEXT_NODE || !node.textContent.trim()) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        fragments.push([node.textContent.trim(), ...Array.from(range.getClientRects(), rect)]);
      }
      if (fragments.length) textRuns[id] = [getComputedStyle(el).fontSize, ...fragments];
    }
  }
  if (!Object.keys(boxes).length) throw Error('측정할 요소가 없다. ' + selector);
  return { scope: selector, scroll: [scrollX, scrollY], clientWidth: document.documentElement.clientWidth,
    rootFontSize: getComputedStyle(document.documentElement).fontSize, boxes, textRuns };
}

const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0, open: false } });
const url = 'http://127.0.0.1:' + server.httpServer.address().port + '/';
const id = name => '[data-id="' + name + '"]';

// 한 요소의 좌표와 글줄은 한 줄에 두어 변경 내역에서 함께 읽을 수 있게 한다.
function layoutJson(value, indent = '') {
  if (Array.isArray(value) || value === null || typeof value !== 'object') return JSON.stringify(value);
  const inner = indent + '  ';
  const rows = Object.entries(value).map(([key, entry]) => inner + JSON.stringify(key) + ': ' + layoutJson(entry, inner));
  return rows.length ? '{\n' + rows.join(',\n') + '\n' + indent + '}' : '{}';
}

async function capture(browser, [width, height, dpr], visibleBars) {
  const dir = join(output, width + 'x' + height + (visibleBars ? '' : '-headless-default'));
  await mkdir(dir);
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, locale: 'ko-KR' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => { if (response.status() >= 400) errors.push(response.status() + ' ' + response.url()); });
  await page.clock.setFixedTime(new Date('2026-12-02T03:00:00Z'));
  await page.addInitScript(() => localStorage.setItem('murim-sect-guide', 'done'));
  const states = {};
  const primary = width === 2048 && visibleBars;
  const press = selector => page.locator(selector).evaluate(el => el.click());
  const tab = name => press('[data-tab="' + name + '"]');
  const settle = async () => {
    await page.waitForTimeout(160);
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].filter(img => img.currentSrc && img.getClientRects().length).map(img => img.decode()));
    });
    await page.waitForLoadState('networkidle');
    // 글꼴과 책갈피 본문이 자리를 잡은 뒤, 0.25초 주기의 먹 굴림 측정도 마치게 한다.
    await page.waitForTimeout(450);
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  };
  async function shot(name, scope, picture = primary) {
    await settle();
    // 사라지는 흐림과 잠금 해제는 끝난 뒤에, 숨 쉬는 표시는 같은 위상에서 잰다.
    await page.evaluate(() => {
      for (const animation of document.getAnimations()) {
        const timing = animation.effect.getComputedTiming();
        if (timing.endTime === Infinity) {
          animation.pause();
          animation.currentTime = timing.duration / 2;
        } else animation.finish();
      }
    });
    states[name] = await page.evaluate(measure, scope);
    if (photos && picture) {
      await page.screenshot({ path: join(dir, name + '.png') });
      states[name].image = name + '.png';
    }
  }
  try {
    if (visibleBars) {
      await page.goto(url);
      await page.locator('.title.ready').waitFor();
      await page.waitForTimeout(550);
      await shot('title', '.title');
    }
    await page.goto(url + '?notitle');
    await page.waitForFunction(() => !!window.murim);
    if (visibleBars) {
      await shot('fresh', '#app');
      await tab('sect');
      await shot('locked', '.right');
      await tab('train');
    }
    await page.evaluate(setProgress, 'mortal');
    await page.waitForTimeout(1100);
    await tab('train');
    await shot('mortal', '#app', true);
    assert.ok(await page.locator('.tabs .dot:visible').count());
    assert.equal(await page.locator(id('ult')).isDisabled(), true);
    if (!visibleBars) {
      assert.deepEqual(errors, []);
      return;
    }
    if (photos && width === 500) await page.screenshot({ path: join(dir, 'mortal-full.png'), fullPage: true });

    if (primary) {
      const breath = page.locator(id('breath'));
      await breath.hover();
      await shot('hover', id('breath'));
      await page.mouse.down();
      assert.ok(await breath.evaluate(el => el.matches(':active')));
      await shot('pressed', id('breath'));
      await page.mouse.up();
      await page.mouse.move(0, 0);
    }
    // 이후의 상태는 모든 창에서 같은 시점에 비교한다.
    await page.evaluate(() => { window.murim.state.breath = 0; });
    for (const name of ['sect', 'halls', 'cave', 'war', 'log']) {
      await tab(name);
      await shot(name, '.right', false);
    }
    await tab('duel');
    await press(id('challenge'));
    await page.waitForFunction(() => !!window.murim.state.duel);
    await page.evaluate(() => { window.murim.state.duel.elapsed = 3; });
    await shot('duel', '#app');
    assert.ok(await page.locator('button.charged:enabled').count());
    await press(id('settings-open'));
    await shot('settings', id('settings-sheet'));
    await press('[data-set="sound"]');
    await shot('sound', id('settings-sheet'));
    await press('[data-set="view"]');
    await press('[data-id="calm"] [data-value="1"]');
    await press(id('settings-close'));
    await press(id('breath'));
    await page.waitForSelector('html.calm .act.active');
    assert.equal(await page.locator(id('breath')).evaluate(el => getComputedStyle(el).animationName), 'none');
    await shot('calm', '.actions');
    await page.evaluate(() => {
      const { state, G } = window.murim;
      Object.assign(state, G.breakRequirement(state.stage), { duel: null, autoUlt: true });
    });
    await page.locator('button.primary.ready:enabled').first().waitFor();
    assert.ok(await page.locator(id('auto-ult')).isChecked());
    await shot('ready', '[data-id="realm-row"], .actions', false);
    await press(id('settings-open'));
    await press('[data-id="calm"] [data-value="0"]');
    await press('[data-set="help"]');
    await press(id('guide-again'));
    await page.locator('.guide').waitFor();
    await shot('guide', '.guide');
    await press('[data-guide="off"]');
    await press(id('annals-open'));
    await shot('annals', '.annals-panel');
    await press(id('annals-close'));
    await page.evaluate(setProgress, 'immortal');
    await page.waitForTimeout(1100);
    await tab('train');
    await shot('immortal', '#app');
    await tab('immortal');
    await shot('immortal-drawer', '.right', false);
    // 천겁 뒤 금제를 다시 오르는 진행으로, 손으로 고른 책갈피의 같은 자리를 비교한다.
    await page.evaluate(() => { Object.assign(window.murim.state, { peak: 49, seals: 2 }); });
    await tab('train');
    await page.locator(id('seal-row')).waitFor();
    await settle();
    await page.locator(id('seal-row')).evaluate(el => el.scrollIntoView({ block: 'center' }));
    await shot('seals', id('seal-row'));
    await page.evaluate(() => window.scrollTo(0, 0));
    await tab('immortal');
    await page.evaluate(() => window.murim.seclude(3600));
    await page.locator('.return.show').waitFor();
    await page.waitForTimeout(2200);
    await shot('return', '.return');
    // 별도 시험 프로필에서 만든 예비본으로 돌아오면 게임이 실제 저장 알림을 띄운다.
    await page.route('**/audit-blank', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }));
    await page.goto(url + 'audit-blank');
    await page.evaluate(async () => {
      const backup = localStorage.getItem('murim-sect-save');
      if (!backup) throw Error('시험 진행 사본이 없다');
      await new Promise((done, fail) => {
        const open = indexedDB.open('murim-sect', 1);
        open.onerror = () => fail(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const tx = db.transaction('saves', 'readwrite');
          const saves = tx.objectStore('saves');
          saves.put(backup, 'backup');
          saves.delete('main');
          tx.oncomplete = () => { db.close(); done(); };
          tx.onabort = () => fail(tx.error);
        };
      });
      localStorage.removeItem('murim-sect-save');
    });
    await page.goto(url + '?notitle');
    await page.locator('.stage-notice.show').waitFor();
    await shot('notice', '.stage-notice');
  } finally {
    const metadata = {
      viewport: [width, height], devicePixelRatio: dpr, chrome: browser.version(),
      ignoreDefaultArgs: visibleBars ? ['--hide-scrollbars'] : [], states,
    };
    await writeFile(join(dir, 'layout.json'), layoutJson(metadata) + '\n');
    await context.close();
  }
  assert.deepEqual(errors, []);
}

try {
  for (const visibleBars of [true, false]) {
    const browser = await chromium.launch({
      channel: 'chrome', headless: true,
      ignoreDefaultArgs: visibleBars ? ['--hide-scrollbars'] : [],
    });
    try {
      for (const size of sizes) {
        await capture(browser, size, visibleBars);
        console.log(size[0] + '×' + size[1], visibleBars ? '굴림 막대 허용' : '헤드리스 기본값');
      }
    } finally {
      await browser.close();
    }
  }
} finally {
  await server.close();
}
