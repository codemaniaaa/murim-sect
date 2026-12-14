import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { until, withBrowser } from './browser-harness.mjs';

// 검사 전용 빌드에만 있는 상태 주입과 사건 재현을 사용한다.
await withBrowser({ outDir: 'node_modules/.murim-qa' }, async (connection) => {
  const { url } = connection;
  const { call, evaluate } = connection;
  const viewport = (width, height, deviceScaleFactor, mobile = false) =>
    call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile });
  await viewport(2048, 983, 1.25);
  const key = async (name, code, modifiers = 0, physical = name) => {
    for (const type of ['rawKeyDown', 'keyUp'])
      await call('Input.dispatchKeyEvent', { type, key: name, code: physical, windowsVirtualKeyCode: code, modifiers });
  };
  // 단추를 누를 때는 rawKeyDown 외에 Enter의 글자 입력도 필요하다.
  const enter = async () => {
    await call('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' });
    await call('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  };

  // 새 문서에서만 조작한다. 닫히는 쪽의 pagehide 저장 뒤에 손상·읽기 실패를 재현한다.
  await call('Runtime.enable');
  await call('Page.enable');
  await call('Page.addScriptToEvaluateOnNewDocument', { source: `
    window.byId = id => document.querySelector('[data-id="' + id + '"]');
    performance.setResourceTimingBufferSize(2000);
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

  if (process.argv.includes('--with-title')) {
    const { measureTitle } = await import('./title-loading.mjs');
    await measureTitle({ call, evaluate, viewport, until, url });
    await viewport(2048, 983, 1.25);
  }
  await call('Page.navigate', { url });
  await until(() => evaluate('!!document.querySelector(".title-enter")'), '타이틀');
  await until(() => evaluate("document.querySelector('.title-art').currentSrc.endsWith('/title-jianghu.webp') && document.querySelector('.title-art').naturalWidth > 0"), '강호의 가로 표지');
  assert.equal(await evaluate("byId('chapter-heaven').hasAttribute('src')"), false, '입문 전에는 선부 원화를 받지 않는다');
  assert.equal(await evaluate("performance.getEntriesByType('resource').some(e => e.name.includes('/meditation-'))"), false, '표지에서는 좌선 원화를 받지 않는다');
  assert.equal(await evaluate("performance.getEntriesByType('resource').some(e => /foe-(wind|master)-/.test(e.name))"), false, '표지에서 비무 입장 그림을 받지 않는다');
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

  const tap = async (id) => {
    const point = await evaluate(`(() => {
      const el = byId('${id}');
      const r = el.getBoundingClientRect();
      const x = r.x + r.width / 2, y = r.y + r.height / 2;
      return r.height >= 44 && el.contains(document.elementFromPoint(x, y)) ? { x, y } : null;
    })()`);
    assert.ok(point, `터치할 수 없는 단추 ${id}`);
    await call('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
    await call('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  await until(() => evaluate("byId('breath').classList.contains('guide-target')"), '첫 호흡 안내');
  const checkResourceArt = async (world) => {
    await until(() => evaluate(`['qi-glyph', 'buy-glyph-mentalArt'].every(id =>
      getComputedStyle(byId(id)).backgroundImage.includes('resources-${world}.webp'))`), world + ' 상단과 강화 비용에 같은 재화 그림');
  };
  await checkResourceArt('mortal');
  assert.ok(await evaluate("!performance.getEntriesByType('resource').some(e => e.name.includes('foe-challenger-'))"), '입문 시 도전자의 전신화는 받지 않는다');
  const tabsFit = () => evaluate(`[...byId('tabs').children].every(b =>
    b.offsetHeight >= 44 && b.scrollWidth <= b.clientWidth + 1)`);
  await until(() => evaluate(`document.getElementById('app').classList.contains('has-tabs-jewels') &&
    document.querySelector('[data-tab=train]').getAttribute('aria-current') === 'true'`), '입문 책갈피와 현재 위치');
  assert.ok(await tabsFit(), '모든 책갈피의 터치 높이와 글자 폭');
  assert.equal(await evaluate("performance.getEntriesByType('resource').some(e => e.name.includes('manual-heaven-'))"), false, '입문 때 선계 공법서를 미리 받지 않는다');
  assert.equal(await evaluate("performance.getEntriesByType('resource').some(e => e.name.endsWith('-awake.webp'))"), false, '첫 초식 전에는 각성 원화를 받지 않는다');
  assert.equal(await evaluate("performance.getEntriesByType('resource').some(e => e.name.includes('break-realm-'))"), false, '삼류 초입에서는 돌파 그림을 미리 받지 않는다');
  assert.equal(await evaluate("performance.getEntriesByType('resource').some(e => e.name.includes('prosperity-'))"), false, '입문 전에는 문파 전경을 받지 않는다');
  assert.equal(await evaluate("performance.getEntriesByType('resource').some(e => e.name.includes('/festival-'))"), false, '입문 전에는 축제 그림을 받지 않는다');
  await until(() => evaluate(`document.getElementById('app').classList.contains('has-manual-bound') &&
    byId('slot-art-swordArt').naturalWidth === 720 && !byId('practice-link').hidden`), '심법 옆의 검법 미리보기와 두 권의 봉인');
  assert.equal(await evaluate(`Math.abs(byId('practice-link').getBoundingClientRect().top -
    byId('breath').getBoundingClientRect().top) < 3`), true, '입문 때 호흡 가속과 심법 보기를 한 줄에 놓는다');
  assert.equal(await evaluate(`performance.getEntriesByType('resource').some(e =>
    /(practice-valley|victory-crane|manual-step|manual-aegis)[.]webp$/.test(e.name))`), false, '휴대폰 입문 때 뒷권·승리·장부 여백 그림을 받지 않는다');
  await until(() => evaluate(`getComputedStyle(byId('breath-emb')).backgroundImage.includes('actions-crest.webp') &&
    getComputedStyle(byId('top')).backgroundImage.includes('head-mountains.webp')`), '행동 그림과 상단 산수');
  assert.equal(await evaluate("document.getElementById('app').classList.contains('has-resources-heaven')"), false, '입문 때 선계 재화는 불러오지 않는다');
  assert.equal(await evaluate(`getComputedStyle(byId('breath')).borderImageSource === 'none' &&
    getComputedStyle(byId('breath')).backgroundImage.includes('linear-gradient')`), true, '종이 테두리가 호흡 단추 바탕을 덮지 않는다');
  await tap('breath');
  const checkMeditation = async realm => {
    await evaluate(`(() => {
      const ctx = byId('stage').getContext('2d');
      const paint = ctx.drawImage;
      window.lastSeat = '';
      ctx.drawImage = function(image, ...args) {
        if (image.src?.includes('/meditation-')) window.lastSeat = image.src.split('/').pop();
        return paint.call(this, image, ...args);
      };
    })()`);
    try {
      await until(() => evaluate(`window.lastSeat === 'meditation-${realm}.webp'`), '현재 경지의 좌선 원화 ' + realm);
    } finally {
      await evaluate("delete byId('stage').getContext('2d').drawImage");
    }
  };
  await checkMeditation(0);
  assert.equal(await evaluate("performance.getEntriesByType('resource').some(e => e.name.includes('/meditation-') && !e.name.endsWith('/meditation-0.webp'))"), false, '첫 호흡에는 삼류 좌선만 받는다');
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
  for (const [width, height, scale] of [[2048, 983, 1.25], [1366, 768, 1]]) {
    await viewport(width, height, scale);
    await until(() => evaluate(`(() => {
      const note = document.querySelector('.guide[data-side=right]')?.getBoundingClientRect();
      const buy = byId('buy-mentalArt').getBoundingClientRect();
      return note && note.left >= buy.right && note.bottom <= innerHeight && buy.bottom <= innerHeight;
    })()`), `${width} 화면에서 심법과 길잡이가 겹치지 않음`);
    await until(() => evaluate(`performance.getEntriesByType('resource').some(e =>
      e.name.endsWith('/assets/practice-valley.webp') && !e.name.includes('/assets/assets/') && e.decodedBodySize > 0)`), '주인공 책갈피 하단 수련길');
  }
  await viewport(390, 844, 1, true);
  // 넓은 창에서 모바일 폭으로 줄어든 직후에도 먹 굴림 흐림이 창 밖으로 삐져나와 뷰포트 배율이 흔들리지 않는다
  assert.equal(await evaluate('document.documentElement.scrollWidth <= window.innerWidth && visualViewport.scale === 1'), true);
  await until(guideVisible, '390 화면의 길잡이와 첫 강화');
  await evaluate('murim.state.qi = 100');
  for (let level = 2; level <= 3; level++) {
    await until(() => evaluate("!byId('buy-mentalArt').disabled"), '심법 강화 준비');
    await evaluate('document.fonts.ready.then(() => true)');
    await until(guideVisible, `심법 ${level}레벨 강화 직전 길잡이와 단추가 화면 안에 보임`);
    await tap('buy-mentalArt');
    await until(() => evaluate('murim.state.skills.mentalArt === ' + level), `터치로 심법 ${level}레벨 강화`);
    if (level === 2) assert.equal(await evaluate("byId('gain-mentalArt').textContent"), '+1', '첫 강화로 오른 레벨');
  }
  await until(() => evaluate("document.querySelector('.guide-title').textContent.includes('25레벨')"), '검법 해금 안내');
  const loadFixture = async (name, away = 0, tab = '') => {
    const file = new URL(`./fixtures/journey/${name}.json`, import.meta.url);
    const { state } = JSON.parse(await readFile(file, 'utf8'));
    await evaluate(`Object.assign(murim.state, {avatarRecruits:0,duelMemories:{},duelBests:{}}, ${JSON.stringify(state)});
      if (${away}) murim.seclude(${away});
      if ('${tab}') document.querySelector('[data-tab="${tab}"]').click(); true`);
  };
  const openUnlockedTab = async (name) => {
    // 저장을 바꾼 직후에는 직전 진행의 잠금 표시가 한 프레임 남아 있다.
    const tab = `document.querySelector('[data-tab="${name}"]')`;
    await until(() => evaluate(`!${tab}.matches('.locked-sealed, .locked-next, :disabled')`), name + ' 책갈피 해금');
    await evaluate(`${tab}.click()`);
    await until(() => evaluate(`!document.querySelector('[data-panel="${name}"]').hidden`), name + ' 책갈피 열기');
  };
  await evaluate('window.beforeJourney = structuredClone(murim.state)');
  await evaluate("byId('practice-link').click()");
  assert.equal(await evaluate(`['card-mentalArt','buy-mentalArt'].includes(document.activeElement.dataset.id) &&
    murim.state.skills.mentalArt === 3 && byId('slot-left-swordArt').textContent.includes('22레벨')`), true, '심법 보기로 강화 위치만 찾아간다');
  await loadFixture('first-duel');
  await until(() => evaluate("byId('buy-swordArt').classList.contains('guide-target')"), '첫 패배 예측');
  await until(() => evaluate("byId('cover-swordArt').naturalWidth === 720"), '검법 표지');
  await until(() => evaluate("byId('slot-art-footwork').naturalWidth === 720 && byId('practice-link').hidden"), '검법을 익힌 뒤 신법 한 권만 미리 본다');
  assert.equal(await evaluate("byId('cover-footwork').hasAttribute('src') || byId('slot-art-bodyGuard').hasAttribute('src')"), false, '신법은 미리보기만 열고 호체공은 봉인한다');
  await evaluate("byId('card-swordArt').click()");
  await until(() => evaluate("byId('forms-pop').querySelector('img')?.currentSrc === byId('cover-swordArt').currentSrc"), '표지와 초식 목록에 같은 그림 사용');
  assert.equal(await evaluate("byId('forms-swordArt').getAttribute('aria-expanded') === 'true' && murim.state.skills.swordArt === 1"), true, '초식 읽기로 강화되지 않는다');
  await evaluate("byId('card-swordArt').click()");
  assert.equal(await evaluate("performance.getEntriesByType('resource').some(e => e.name.endsWith('/disciple-sit.webp'))"), false, '문파 전에는 마당 제자 그림을 받지 않는다');
  assert.equal(await evaluate("performance.getEntriesByType('resource').some(e => /[/]assets[/](sect-|pupil-|works-|yard-)/.test(e.name))"), false, '첫 승리 전에 산문·제자·전각 삽화를 받지 않는다');
  await openUnlockedTab('train');
  await until(() => evaluate("byId('road-count').textContent.includes('0 / 100명') && byId('road-landscape').dataset.world === 'mortal'"), '강호 서열의 시작');
  await evaluate("byId('rank-road').click()");
  await until(() => evaluate("document.activeElement === byId('bout-portrait') && byId('bout-forecast').dataset.state === 'loss' && byId('bout-advice').textContent.includes('검법 8레벨')"), '서열에서 다음 상대와 추천 강화로 이동');
  await until(() => evaluate("byId('next-foe-img').naturalWidth > 0 && byId('bout-prize').textContent.endsWith('명성\u00a0+10')"), '상대 그림과 보상');
  await until(() => evaluate("getComputedStyle(byId('bout-portrait'),'::before').backgroundImage.includes('foe-wind-dust.webp')"), '첫 비무첩에서 산적의 흙먼지만 예고한다');
  assert.equal(await evaluate("performance.getEntriesByType('resource').some(e => e.name.includes('/foe-master-'))"), false, '서열표의 작은 얼굴은 고수 입장용 그림을 받지 않는다');
  assert.equal(await evaluate("performance.getEntriesByType('resource').some(e => /[/]assets[/](rival-|showdown-|art-|cutin-|arena-|duel-ink-|duel-dust|motion-|opponent-)/.test(e.name))"), false, '첫 비무 전에 맞수와 절초, 결전지, 두 사람의 동작과 무공 효과 그림을 받지 않는다');
  assert.equal(await evaluate('murim.state.duel'), null);
  assert.ok(await evaluate(`byId('ladder-rows').hidden && byId('ladder-faces').children.length === 6 &&
    byId('ladder-sub').textContent.includes('0 / 100명')`), '주인공과 같은 전체 서열 수, 이후 여섯 명은 초상만 표시');
  await evaluate("byId('ladder-toggle').click()");
  await until(() => evaluate("!byId('ladder-rows').hidden && byId('ladder-rows').children.length === 6"), '이후 여섯 상대의 세부 예측');
  await until(() => evaluate(`(() => {
    const faces = [...byId('ladder-faces').querySelectorAll('img')];
    const rows = [...byId('ladder-rows').querySelectorAll('img')];
    return new Set(faces.map(img => img.currentSrc)).size === 6 &&
      rows.every((img, i) => img.naturalWidth > 0 && img.currentSrc === faces[i].currentSrc);
  })()`), '서열 여섯 명이 서로 다르고 펼친 뒤에도 같은 초상');
  await delay(600);
  await evaluate("byId('ladder-toggle').click()");
  assert.ok(await evaluate("byId('ladder-rows').hidden && byId('ladder-toggle').getAttribute('aria-expanded') === 'false'"));
  await evaluate("byId('bout-open').click()");
  assert.equal(await evaluate("['card-swordArt','buy-swordArt'].includes(document.activeElement.dataset.id) && murim.state.skills.swordArt === 1"), true, '추천은 강화 없이 이동');
  await delay(650);
  await evaluate("scrollBy(0, byId('challenge').getBoundingClientRect().top - 100)");
  await delay(250);
  const scrollBefore = await evaluate('scrollY');
  await evaluate(`(() => {
    const ctx = byId('stage').getContext('2d');
    const paint = ctx.drawImage;
    window.sawDust = false;
    ctx.drawImage = function(image, ...args) {
      if (image.src?.endsWith('/foe-wind-dust.webp')) window.sawDust = true;
      return paint.call(this, image, ...args);
    };
  })()`);
  await tap('challenge');
  await until(() => evaluate('window.sawDust'), '산적이 흙먼지를 일으키며 들어온다');
  await evaluate("delete byId('stage').getContext('2d').drawImage");
  await until(() => evaluate("!byId('battle').hidden && byId('battle-health').textContent.includes('산적')"), '무대 밖 비무 체력');
  await until(() => evaluate("byId('bout-forecast').dataset.state === 'live' && byId('bout-advice').textContent.includes('상대 체력') && byId('bout-open').hidden"), '비무첩에서 예상 대신 실시간 상태 표시');
  assert.equal(await evaluate('scrollY'), scrollBefore);
  const inks = () => evaluate(`performance.getEntriesByType('resource').filter(e => e.name.includes('/duel-ink-'))
    .map(e => e.name.split('/').pop()).sort()`);
  await until(async () => (await inks()).length >= 2, '첫 도전의 검기와 타격 먹물');
  assert.deepEqual(await inks(), ['duel-ink-burst.webp', 'duel-ink-sword.webp'], '삼류에서는 장풍과 기공을 받지 않는다');
  await until(() => evaluate("performance.getEntriesByType('resource').some(e => e.name.endsWith('/duel-dust.webp'))"), '비무를 시작한 뒤 먼지 원화를 받는다');
  const moves = () => evaluate(`performance.getEntriesByType('resource').filter(e => e.name.includes('/motion-'))
    .map(e => e.name.split('/').pop()).sort()`);
  await until(async () => (await moves()).length >= 3, '첫 도전의 세 자세');
  assert.deepEqual(await moves(), ['motion-1-counter.webp', 'motion-1-evade.webp', 'motion-1-strike.webp'], '지금 경지의 자세만 받는다');
  const opponentMoves = () => evaluate(`performance.getEntriesByType('resource').filter(e => e.name.includes('/opponent-'))
    .map(e => e.name.split('/').pop()).sort()`);
  await until(async () => (await opponentMoves()).length >= 3, '첫 도전의 상대 그림');
  assert.deepEqual(await opponentMoves(), ['opponent-tough-attack.webp', 'opponent-tough-bow.webp', 'opponent-tough-hit.webp'], '첫 상대는 산적 한 명만 준비한다');
  // 승패 자체는 단위 시험에서 끝까지 겨룬다. 여기서는 마지막 한 틱을 남겨 화면 전환만 확인한다.
  await evaluate('murim.state.duel.heroHp = 1');
  await until(() => evaluate("byId('duel-hint').textContent.includes('체력 소진') && byId('buy-swordArt').classList.contains('guide-target')"), '패배한 뒤 다시 강화 안내');
  assert.equal(await evaluate("!byId('duel-stamp').hidden && byId('verdict').textContent === '패' && byId('verdict-detail').textContent === '체력 소진'"), true);
  await evaluate('murim.state.skills.swordArt = 8');
  await until(() => evaluate("byId('challenge').classList.contains('guide-target')"), '첫 승리 예측');
  assert.equal(await evaluate("byId('duel-hint').textContent.includes('패배')"), false);
  await until(() => evaluate("!byId('bout-open').hidden && byId('bout-open').textContent === '도전 보기'"), '승리 예상 때 도전으로 이동');
  await evaluate("byId('bout-open').click()");
  await delay(650);
  assert.ok(await evaluate("document.activeElement === byId('challenge') && !murim.state.duel && murim.state.skills.swordArt === 8"), '도전 보기는 비무나 강화 없이 이동');
  await tap('challenge');
  await until(() => evaluate('!!murim.state.duel'), '재도전');
  await evaluate('murim.state.duel.foeHp = 1');
  await until(() => evaluate("byId('duel-hint').textContent.includes('10/42') && murim.state.fame === 10"), '첫 승리 보상');
  await until(() => evaluate("byId('stage').dataset.rivalPose==='bow' && byId('stage').dataset.opponent==='foe-tough.webp'"), '산적이 패배를 인정할 때도 초상은 그대로다');
  await until(() => evaluate("!byId('duel-stamp').hidden && byId('verdict-detail').textContent === '명성\u00a0+10' && byId('bout-last').textContent.includes('100위 산적 승') && byId('fame-standing').textContent.includes('100위 격파')"), '격파한 상대와 실제 보상');
  await until(() => evaluate("!byId('sect-voice').hidden"), '첫 승리 뒤 산문 밖의 소하');
  assert.equal(await evaluate(`byId('verdict-goal').textContent.includes('32') && byId('slot-left-footwork').textContent.includes('32') &&
    byId('stage-toasts').childElementCount === 0 && getComputedStyle(byId('duel-stamp')).backgroundImage.includes('victory-crane.webp')`), true, '승리 보상과 신법에 같은 남은 명성을 적고 업적은 잠시 미룬다');
  await tap('voice-open');
  await until(() => evaluate("document.activeElement.dataset.page === '0' && document.querySelectorAll('[data-page]:not([hidden])').length === 1"), '첫 만남만 열린 수기');
  // 배포판 CSS의 상대 주소는 개발 서버와 달리 assets/에서 시작한다. 초상과 배경을 실제로 읽는다.
  await evaluate(`(async () => {
    const portrait = byId('story-page').querySelector('.sect-portrait');
    for (const pseudo of [null, '::before']) {
      const image = new Image();
      image.src = getComputedStyle(portrait, pseudo).backgroundImage.slice(5, -2);
      await image.decode();
    }
  })()`);
  await key('Escape', 27);
  await until(() => evaluate("document.activeElement === byId('voice-open')"), '수기를 덮으면 소하에게 복귀');
  await tap('voice-close');
  await loadFixture('before-return');
  await evaluate('murim.seclude(600)');
  assert.equal(await evaluate("byId('return').hidden"), true);
  await loadFixture('before-return');
  await evaluate('murim.seclude(42300)');
  await until(() => evaluate("!byId('return').hidden && byId('return-text').textContent.includes('명성 61')"), '11시간 45분 폐관');
  await delay(550);
  assert.equal(await evaluate("document.activeElement === byId('return-close')"), true);
  await tap('return-action');
  await until(() => evaluate("document.activeElement === byId('buy-swordArt') && byId('return').hidden"), '검법 보기로 이동');
  assert.equal(await evaluate('murim.state.skills.swordArt'), 15);
  await viewport(360, 640, 1, true);
  const setScale = (value) => evaluate(`byId('settings-open').click(); document.querySelector('[data-set=view]').click(); byId('ui-scale').querySelector('[data-value="${value}"]').click(); byId('settings-close').click()`);
  await setScale(2);
  await evaluate("murim.seclude(601)");
  await delay(650);
  await evaluate("byId('return').scrollIntoView({block: 'start'})");
  assert.equal(await evaluate("document.documentElement.scrollWidth === 360 && visualViewport.scale === 1"), true, '200%에서 가로 넘침');
  await tap('return-action');
  await until(() => evaluate(`(() => {
    const el = byId('buy-swordArt'), r = el.getBoundingClientRect();
    return document.activeElement === el && el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
  })()`), '200%에서 복귀 후 강화 단추에 도달');
  await setScale(0);
  await evaluate("murim.seclude(601); murim.state.skills.swordArt = 18");
  await until(() => evaluate("byId('return-action').dataset.target === 'challenge'"), '족자를 펼친 동안 강화 반영');
  await evaluate("murim.state.fame = 206");
  await until(() => evaluate("byId('return-action').dataset.target === 'break'"), '족자를 펼친 동안 돌파 조건 반영');
  await evaluate("byId('return-close').click(); Object.assign(murim.state, window.beforeJourney); true");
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

  await viewport(1440, 900, 1);
  await evaluate("byId('settings-open').click();document.querySelector('[data-set=sound]').click()");
  await until(() => evaluate("document.querySelectorAll('[data-audition]:not([hidden]):enabled').length === 4"), '주요 장면 네 가지');
  const audioSettings = await evaluate("[byId('fx-volume').value,byId('fx-moments').checked,byId('ambience-volume').value,byId('music-volume').value]");
  await evaluate("document.querySelector('[data-audition=major]').click()");
  assert.equal(await evaluate(`(() => {
    const b = document.querySelector('[data-audition=major].playing');
    return !!b && b.getBoundingClientRect().bottom <= byId('set-body').getBoundingClientRect().bottom;
  })()`), true, '효과음 미리 듣기 단추가 잘림');
  await evaluate("document.querySelector('[data-audition=rare]').click()");
  assert.equal(await evaluate("document.querySelectorAll('[data-audition].playing').length"), 1);
  assert.equal(await evaluate("performance.getEntriesByType('resource').some(e => e.name.includes('/duel-sound-'))"), false, '비무 카드를 미리 받지 않는다');
  await evaluate("document.querySelector('[data-bank=duel]').click()");
  assert.equal(await evaluate("document.querySelectorAll('[data-audition].playing').length"), 0);
  assert.equal(await evaluate("document.querySelectorAll('[data-audition]:not([hidden]):enabled').length"), 6);
  await until(() => evaluate("performance.getEntriesByType('resource').filter(e => e.name.includes('/duel-sound-')).length >= 6"), '비무 카드 여섯 장');
  for (const cue of ['sword', 'palm', 'qi', 'evade', 'counter', 'finisher']) {
    assert.equal(await evaluate(`(() => {
      const card = document.querySelector('[data-audition=${cue}]');
      card.click();
      return card.classList.contains('playing') && document.querySelectorAll('[data-audition].playing').length === 1
        && card.getBoundingClientRect().bottom <= byId('set-body').getBoundingClientRect().bottom + 1;
    })()`), true, cue + ' 미리 듣기와 단추 위치');
  }
  await evaluate("byId('mute-all').click()");
  assert.equal(await evaluate("document.querySelectorAll('[data-audition].playing').length"), 0);
  assert.equal(await evaluate("document.querySelectorAll('[data-audition]:disabled').length"), 10);
  await evaluate("byId('mute-all').click(); byId('fx-on').click()");
  assert.equal(await evaluate("document.querySelectorAll('[data-audition]:disabled').length"), 10);
  await evaluate("byId('fx-on').click(); byId('settings-close').click()");
  assert.deepEqual(await evaluate("[byId('fx-volume').value,byId('fx-moments').checked,byId('ambience-volume').value,byId('music-volume').value]"), audioSettings);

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
  await enter();
  await until(() => evaluate("document.activeElement?.matches('[data-ach-equip]')"), "'모두 받기' 뒤의 포커스");
  assert.equal(await evaluate(`(() => {
    const r = document.activeElement.getBoundingClientRect();
    const body = byId('annals-body').getBoundingClientRect();
    return r.top >= body.top - 1 && r.bottom <= Math.min(body.bottom, innerHeight) + 1 &&
      document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === document.activeElement;
  })()`), true, "'모두 받기' 뒤에 짚은 단추가 화면 밖에 있음");
  assert.equal(await evaluate('murim.state.title'), '', '칭호가 저절로 달림');
  await enter();
  await until(() => evaluate("!!murim.state.title && document.activeElement.dataset.achEquip === ''"), '보유 칭호 장착');
  await enter();
  await until(() => evaluate("!murim.state.title && !!document.activeElement.dataset.achEquip"), '장착한 칭호 해제');
  await evaluate("document.querySelector('[data-annals-tab=codex]').click()");
  await evaluate("byId('annals-codex').querySelector('[data-folio-filter=got]').click()");
  await evaluate("document.querySelector('[data-folio-view=dress-1]').focus()");
  await enter();
  await until(() => evaluate("byId('annals-sheet').inert && document.activeElement === byId('folio-close')"), '수집한 원화 감상');
  await key('ArrowRight', 39);
  assert.equal(await evaluate("byId('folio-title').textContent !== '삼류 수련복'"), true);
  await key('ArrowLeft', 37);
  assert.equal(await evaluate("byId('folio-title').textContent"), '삼류 수련복');
  await key('Escape', 27);
  assert.equal(await evaluate("document.activeElement.dataset.folioView === 'dress-1' && !byId('annals-sheet').inert"), true);
  // 뒤의 검사는 연대기 책갈피에서 시작한다
  await evaluate("document.querySelector('[data-annals-tab=chronicle]').click(); byId('annals-close').click()");

  // 여기부터 둘은 배율을 200%로 올린 좁은 창에서 본다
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
  await enter();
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
  assert.ok(await evaluate("byId('ledger').scrollWidth <= byId('ledger').clientWidth + 1 && document.documentElement.scrollWidth <= document.documentElement.clientWidth"), '확대해도 비무 해금 막대가 장부 폭에 맞는다');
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
  assert.equal(await evaluate("byId('break-effect').textContent.includes('내공 생산') && byId('break-effect').textContent.includes('×2') && !byId('break-art').offsetWidth"), true, '작은 돌파는 그림 없이 배수를 보인다');
  assert.equal(await evaluate("byId('break-origin').textContent.startsWith(murim.G.stageName(murim.state.stage - 1))"), true, '작은 돌파에 이전 경지를 표시한다');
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

  // 실제 돌파와 환골탈태 사건으로 다음 장을 연다. 저장 복구 시나리오까지 끝난 임시 프로필에서 진행한다.
  await viewport(360, 640, 1, true);
  await setScale(0);
  await evaluate("document.querySelector('[data-guide=off]').click()");
  await loadFixture('first-duel');
  await evaluate("Object.assign(murim.state, {stage:5, peak:5, rank:24, fame:1e7, qi:1e12}); true");
  await until(() => evaluate("!byId('break').disabled"), '일류 돌파 준비');
  await evaluate("byId('break').click()");
  await until(() => evaluate("murim.state.disciples[0] === 1 && byId('voice-quote').textContent.includes('그날의 검')"), '첫 제자의 입문');
  await until(() => evaluate("!byId('banner').hidden && byId('banner').dataset.moment === 'major' && byId('break-art').naturalWidth === 1200"), '일류 돌파 족자');
  assert.deepEqual(await evaluate("[byId('break-origin').textContent, byId('banner-title').textContent]"), ['이류 대성 돌파', '일류 초입']);
  assert.equal(await evaluate("byId('break-art').currentSrc.endsWith('/break-realm-2.webp') && byId('break-outfit').textContent==='매화 무복' && byId('stage-toasts').childElementCount === 0 && !byId('sect-voice').hidden && byId('sect-voice').classList.contains('below-stage')"), true, '무대 아래에 첫 제자, 무대 안에는 매화 무복의 일류 돌파만');
  await until(() => evaluate("byId('banner').hidden && !byId('prosperity').hidden && byId('prosperity-art').currentSrc.endsWith('prosperity-1.webp')"), '일류 족자 뒤에 첫 산문이 열린다');
  const atGate = await evaluate('murim.state.time');
  await until(() => evaluate("byId('prosperity').hidden && byId('stage-toasts').childElementCount > 0"), '산문이 걷힌 뒤 업적 알림');
  assert.ok(await evaluate('murim.state.time') > atGate, '문파 성장 장면에서도 수련을 계속한다');
  const checkOutfit = async (number, name) => {
    await openUnlockedTab('train');
    await until(() => evaluate(`byId('hero-outfit').textContent === '${name}' &&
      byId('hero-portrait').currentSrc.endsWith('/portrait-${number}.webp') && byId('hero-portrait').naturalWidth > 0`), name + ' 초상');
  };
  await checkOutfit(8, '매화 무복');
  await checkMeditation(2);
  await until(() => evaluate("['sit','train','raise','strike'].every(k => performance.getEntriesByType('resource').some(e => e.name.endsWith('/disciple-'+k+'.webp') && e.encodedBodySize > 0))"), '일류 입문 뒤 마당 제자 네 자세 준비');
  await evaluate("byId('voice-open').click()");
  assert.equal(await evaluate("document.activeElement.dataset.page === '1' && byId('story-fact').textContent.includes('초당 은자 +1')"), true);
  await until(() => evaluate("byId('rise-art').currentSrc.endsWith('/break-realm-2.webp') && byId('rise-count').textContent === '2 / 2'"), '돌파의 기록은 오른 경지까지만 표시한다');
  assert.equal(await evaluate("!byId('panorama-1').hidden && byId('panorama-100').hidden && byId('panorama-500').hidden"), true, '아직 보지 못한 문파는 보여 주지 않는다');
  await evaluate("byId('rise-prev').click()");
  await until(() => evaluate("byId('rise-art').currentSrc.endsWith('/break-realm-1.webp') && byId('rise-outfit').textContent === '강호 무복'"), '이류의 차림을 다시 본다');
  await evaluate("byId('rise-next').click()");
  assert.equal(await evaluate("byId('rise-name').textContent === '일류' && murim.state.stage === 6"), true, '기록을 넘겨도 현재 경지는 그대로다');
  await evaluate("byId('annals-close').click(); byId('voice-close').click()");
  await openUnlockedTab('sect');
  const season = async (file, tier) => {
    await until(() => evaluate(`byId('chapter-sect').currentSrc.endsWith('/${file}.webp') &&
      byId('chapter-sect').naturalWidth === 960 && byId('pupil-${tier}').naturalWidth === 320`), file + ' 전경과 초상');
  };
  await season('sect-spring', 0);
  assert.equal(await evaluate("byId('pupil-2').hasAttribute('src')"), false, '지금 보이지 않는 제자 초상은 미리 받지 않는다');
  await evaluate("Object.assign(murim.state, {disciples:[10,0,0,0], silver:1e8})");
  for (const [tier, file] of [[1,'sect-summer'], [2,'chapter-sect'], [3,'sect-winter']]) {
    await until(() => evaluate(`!byId('recruit-${tier}').disabled`), file + ' 영입 준비');
    await evaluate(`byId('recruit-${tier}').click()`);
    await season(file, tier);
    if (tier < 3) await evaluate(`murim.state.disciples[${tier}] = 20`);
  }
  await evaluate("Object.assign(murim.state, {stage:14, peak:14, halls:{trainingGround:0,escortAgency:0,seclusionRoom:0}})");
  await openUnlockedTab('halls');
  for (const id of ['trainingGround', 'escortAgency', 'seclusionRoom']) {
    await until(() => evaluate(`byId('hall-art-${id}').naturalWidth === 800 && byId('hall-${id}').classList.contains('unlit')`), id + ' 첫 증축 전');
    await evaluate(`byId('hall-buy-${id}').click(); byId('hall-buy-${id}').click()`);
    await until(() => evaluate(`murim.state.halls.${id} === 2 && byId('hall-${id}').classList.contains('built') &&
      !byId('hall-${id}').classList.contains('unlit') && byId('hall-result-${id}').textContent.includes('→')`), id + ' 연속 증축 결과');
  }
  assert.equal(await evaluate("byId('hall-result-trainingGround').textContent.replace(/\\s/g,'')"), '×1→×1.5', '한 번에 두 레벨의 효과를 표시');
  assert.equal(await evaluate("performance.getEntriesByType('resource').some(e => e.name.includes('/yard-winter'))"), false, '산문을 열기 전에는 겨울 전경을 받지 않는다');
  await evaluate("byId('yard-from-halls').click()");
  await until(() => evaluate("document.activeElement === byId('yard-close') && byId('yard-season').textContent === '설산의 겨울' && byId('yard-canvas').width > 0"), '산문에 들어간다');
  assert.equal(await evaluate("byId('yard-sky-auto').getAttribute('aria-pressed')"), 'true', '산문 풍경은 자동으로 시작');
  await evaluate("byId('yard-sky-night').click()");
  await until(() => evaluate(`byId('yard-sky-night').getAttribute('aria-current') === 'true' &&
    performance.getEntriesByType('resource').some(e => e.name.endsWith('/yard-winter-night.webp'))`), '겨울 산문의 밤 선택');
  const plot = await evaluate(`(() => {
    const r = byId('yard-canvas').getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  })()`);
  await call('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [plot] });
  await call('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await until(() => evaluate("byId('yard-hall-escortAgency').getAttribute('aria-pressed') === 'true'"), '그림에서 직접 표국 선택');
  assert.equal(await evaluate(`(() => {
    const before = murim.state.silver;
    byId('yard-buy').click();
    return murim.state.halls.escortAgency === 3 && before - murim.state.silver === Math.ceil(20000 * 1.8 ** 2);
  })()`), true, '누른 전각 한 층 값만 차감');
  await evaluate("byId('yard-buy').click(); byId('yard-buy').click()");
  await until(() => evaluate(`byId('yard-next').textContent.includes('10레벨') && byId('yard-result').textContent.includes('5레벨') &&
    performance.getEntriesByType('resource').some(e => e.name.endsWith('/yard-escort-2.webp') && e.encodedBodySize > 0)`), '표국의 두 번째 외형과 다음 성장 목표');
  assert.equal(await evaluate("byId('yard-sky-night').getAttribute('aria-pressed')"), 'true', '증축 뒤에도 밤을 유지');
  await key('Escape', 27);
  assert.equal(await evaluate("byId('yard').hidden && document.activeElement === byId('yard-from-halls') && !document.getElementById('app').inert"), true, '산문을 닫고 전각으로 복귀');
  await setScale(2);
  await evaluate("byId('yard-from-halls').click()");
  await delay(250);
  assert.equal(await evaluate("byId('yard').scrollWidth <= byId('yard').clientWidth + 1 && byId('yard-sheet').scrollWidth <= byId('yard-sheet').clientWidth + 1"), true, '200% 산문의 폭');
  assert.equal(await evaluate("byId('yard-sky-auto').getAttribute('aria-pressed')"), 'true', '다시 연 산문의 자동 풍경');
  await call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await evaluate("byId('yard-sky-rain').click()");
  await until(() => evaluate(`byId('yard-sky-rain').getAttribute('aria-current') === 'true' &&
    performance.getEntriesByType('resource').some(e => e.name.endsWith('/yard-winter-rain.webp'))`), '움직임 줄이기에서도 직접 비를 선택');
  await delay(350);
  const rainyYard = await evaluate("byId('yard-canvas').toDataURL()");
  await delay(400);
  assert.ok(await evaluate("byId('yard-canvas').toDataURL()") === rainyYard, '움직임 줄이기는 빗물과 사람도 정지한다');
  await call('Emulation.setEmulatedMedia', { features: [] });
  await evaluate("byId('yard-close').click()");
  await delay(400);
  assert.equal(await evaluate("document.documentElement.scrollWidth === 360 && byId('ledger').scrollWidth <= byId('ledger').clientWidth + 1"), true, '200%에서 전각과 폐관실 설명이 폭 안에 들어온다');
  await setScale(0);
  await until(() => evaluate("!byId('hall-seclusionRoom').classList.contains('built')"), '증축 낙관 걷기');
  await evaluate("murim.state.skills.mentalArt=9; murim.state.forms.mentalArt=0; murim.state.qi=1e10; murim.state.autoUpgrade=false");
  await until(() => evaluate("!byId('buy-mentalArt').disabled && byId('cover-mentalArt').currentSrc.endsWith('/manual-breath.webp')"), '초식 습득 준비');
  assert.equal(await evaluate(`(() => {
    byId('buy-mentalArt').click();
    byId('buy-mentalArt').click();
    return byId('card-mentalArt').classList.contains('learned') && byId('gain-mentalArt').textContent === '+2';
  })()`), true, '초식 습득과 연속 강화량을 함께 표시한다');
  await until(() => evaluate(`byId('card-mentalArt').classList.contains('awakening') &&
    byId('awaken-mentalArt').textContent === '토납법' && byId('awaken-gain-mentalArt').textContent.includes('×2') &&
    byId('cover-mentalArt').currentSrc.endsWith('/manual-breath-awake.webp') && byId('cover-mentalArt').naturalWidth === 720`), '첫 초식의 이름과 효과 및 각성 표지');
  await evaluate("byId('card-mentalArt').click()");
  await until(() => evaluate(`byId('forms-pop').classList.contains('awake') &&
    byId('forms-pop').querySelector('img')?.currentSrc === byId('cover-mentalArt').currentSrc`), '초식 목록에 같은 각성 표지를 펼친다');
  await evaluate("byId('card-mentalArt').click()");
  await openUnlockedTab('sect');
  await evaluate("Object.assign(murim.state, {disciples:[32,27,22,18], silver:1e15})");
  await until(() => evaluate("!byId('recruit-0').disabled && byId('prosperity-next').textContent.includes('1명')"), '백인 문파까지 한 명');
  await evaluate("byId('recruit-0').click()");
  await until(() => evaluate("!byId('prosperity').hidden && byId('prosperity-art').currentSrc.endsWith('prosperity-100.webp')"), '제자 백 명의 연무장');
  await until(() => evaluate(`!byId('festival-night').hidden && byId('prosperity-title').textContent === '백인 등불제' &&
    byId('festival-night').querySelector('img')?.currentSrc.endsWith('/festival-2.webp')`), '연무장에서 등불 밝힌 산문으로');
  await evaluate("byId('prosperity-read').click()");
  await until(() => evaluate("byId('festival-night').hidden && !byId('festival-night').childElementCount"), '연대기를 열면 무대의 밤 연출을 걷는다');
  await until(() => evaluate("document.activeElement === byId('panorama-100') && byId('panorama-art').naturalWidth === 1680"), '문파에서 연대기의 최신 전경으로 이동');
  await evaluate("byId('panorama-1').click(); murim.state.disciples = [140,130,120,110]");
  await until(() => evaluate("!byId('panorama-500').hidden && byId('panorama-art').currentSrc.endsWith('prosperity-1.webp')"), '새 단계가 열려도 읽고 있던 첫 산문을 유지');
  await evaluate("byId('panorama-500').click()");
  await until(() => evaluate("byId('panorama-art').currentSrc.endsWith('prosperity-500.webp') && murim.G.totalDisciples(murim.state) === 500"), '지난 장면은 영입 인원에 영향을 주지 않는다');
  await evaluate("byId('annals-close').click()");
  assert.equal(await evaluate("document.activeElement === byId('prosperity-read')"), true, '문파로 초점 복귀');
  await loadFixture('peak');
  await openUnlockedTab('halls');
  await until(() => evaluate("byId('chapter-halls').naturalWidth === 960 && byId('halls-count').textContent === '전각 4곳'"), '초절정 초입에 열린 전각');
  await viewport(1280, 720, 1);
  await evaluate('window.scrollTo(0, 0)');
  await until(() => evaluate(`innerWidth === 1280 && scrollY === 0 && ['mentalArt','swordArt','footwork','bodyGuard'].every(id => {
    const buy = byId('buy-' + id).getBoundingClientRect();
    return buy.width > 0 && buy.bottom <= innerHeight;
  })`), '낮은 노트북 화면의 무공서 네 권과 강화 단추');
  await viewport(360, 640, 1, true);
  await openUnlockedTab('train');
  await until(() => evaluate("byId('life-kept').textContent.includes('103명')"), '유지되는 제자 수');
  await evaluate("byId('rebirth').click(); byId('life-next').click()");
  assert.equal(await evaluate("murim.state.rebirths === 0 && !byId('rebirth').classList.contains('ready') && document.activeElement === byId('realm-row')"), true, '수련을 계속하면 환골탈태 확인을 풀고 돌파 위치만 보여 준다');
  await evaluate("byId('rebirth').scrollIntoView({block:'center',behavior:'instant'})");
  await evaluate("byId('rebirth').click(); byId('rebirth-stay').click()");
  assert.equal(await evaluate("murim.state.rebirths === 0 && byId('rebirth-stay').hidden && document.activeElement === byId('rebirth')"), true);
  await evaluate("byId('rebirth').click(); byId('rebirth').click()");
  await until(() => evaluate("document.querySelector('.moment.ready .moment-line')?.textContent.includes('제자 103명 유지 · 근골 ×1 → ×2.5')"), '첫 환골탈태에서 재회');
  await leaveMoment('첫 재회');
  await until(() => evaluate("!byId('climb').hidden && byId('climb').getBoundingClientRect().top >= 0 && byId('climb').getBoundingClientRect().bottom <= innerHeight"), '장부 아래에서 새 생의 복귀 목표로 이동');
  await until(() => evaluate("!byId('seclusion').hidden && byId('seclusion-text').textContent.includes('파일로 받아')"), '첫 환골탈태 뒤 파일 보관 안내');
  await evaluate("byId('seclusion-act').click()");
  assert.equal(await evaluate("!byId('settings').hidden && document.querySelector('[data-set].on').dataset.set === 'save'"), true);
  await evaluate("byId('settings-close').click()");
  // 무대와 왼쪽 단을 각각 정수로 반올림하면 복귀 띠가 보일 때 무대가 매 프레임 3.375px씩 오르내렸다.
  await viewport(1920, 1085, 1.25);
  await delay(400);
  await viewport(1920, 1086, 1.25);
  await delay(650);
  const stageIsStable = () => evaluate(`(async () => {
    const heights = new Set();
    for (let i = 0; i < 24; i++) {
      await new Promise(requestAnimationFrame);
      heights.add(byId('stage').getBoundingClientRect().height);
    }
    return heights.size === 1;
  })()`);
  assert.ok(await stageIsStable() && await evaluate("!byId('climb').hidden"), '환골탈태 뒤 복귀 안내와 무대 배율이 안정된다');
  await viewport(360, 640, 1, true);
  await openUnlockedTab('sect');
  await season('sect-winter', 3);
  await until(() => evaluate("byId('sect-count').textContent.includes('103명') && byId('sect-income').textContent.includes('초당 은자')"), '환골탈태 후에도 제자와 은자 생산 표시');
  await evaluate("byId('sect-read').click()");
  await until(() => evaluate("document.activeElement.dataset.page === '2' && byId('story-quote').textContent.includes('다시 오실')"), '문파에서 수기 마지막 장 읽기');
  await evaluate("byId('annals-close').click()");

  assert.equal(await evaluate("performance.getEntriesByType('resource').some(e => e.name.includes('/grotto-land-'))"), false, '비동 탭을 열기 전에는 비동 배경을 받지 않는다');
  await loadFixture('cave-short');
  await openUnlockedTab('cave');
  await until(() => evaluate("byId('cave-note').textContent.includes('199/200')"), '첫 파견까지 한 명 부족');
  await setScale(2);
  await evaluate("byId('cave-entry').scrollIntoView({block:'center'})");
  await delay(450);
  await tap('cave-to-sect');
  await until(() => evaluate("document.activeElement === byId('supply-hire') && byId('supply-price').textContent.includes('삼대 제자')"), '비동에서 충원으로 이동');
  await delay(700);
  assert.equal(await evaluate('document.documentElement.scrollWidth === 360 && visualViewport.scale === 1'), true, '200% 문파에서 가로 넘침');
  await enter();
  await until(() => evaluate("document.activeElement === byId('recruit-0')"), '제일 싼 한 명 영입에 포커스');
  await delay(650);
  assert.equal(await evaluate('murim.G.totalDisciples(murim.state)'), 199, '영입 보기만으로 은자를 쓰면 안 된다');
  await tap('recruit-0');
  await until(() => evaluate("murim.G.totalDisciples(murim.state) === 200 && byId('supply-goal').textContent.includes('충족')"), '파견 인원 충족');
  await evaluate("byId('supply-back').click()");
  await until(() => evaluate("document.activeElement === byId('explore') && !murim.state.exploring"), '충원 뒤 비동으로 이동만 한다');
  await delay(750);
  await tap('explore');
  await until(() => evaluate('murim.state.exploring'), '직접 탐험대 파견');
  await until(() => evaluate("byId('cave-art').naturalWidth === 1440 && byId('cave-art').src.endsWith('grotto-land-1.webp') && byId('grotto').dataset.phase === 'walking' && byId('cave-status').textContent === '탐험 중'"), '비동 초입의 탐험 상태');
  await evaluate("byId('ledger').scrollIntoView({block:'start',behavior:'instant'});murim.state.autoExplore = false;murim.state.exploreLeft = 0.2");
  await until(() => evaluate("murim.state.relics === 1 && !byId('banner').hidden && byId('banner').dataset.moment === 'treasure' && byId('banner-item').naturalHeight > 150"), '첫 유물 원본 크기');
  assert.equal(await evaluate(`(() => {
    const box = byId('banner').getBoundingClientRect();
    return byId('banner').classList.contains('treasure-away') && box.top >= 0 && box.bottom <= innerHeight &&
      byId('banner-title').textContent === '야명주' && byId('cave-depth').textContent === '다음 · 비동 2층' &&
      byId('grotto').dataset.phase === 'found' && byId('grotto-name').textContent === '획득 · 야명주';
  })()`), true, '무대 밖에서 야명주 획득과 다음 층 표시');
  await until(() => evaluate("byId('banner').hidden"), '유물 알림이 걷힘');
  await call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await evaluate("byId('vault-show-0').click()");
  await until(() => evaluate("byId('grotto').dataset.phase === 'replay' && byId('cave-art').src.endsWith('grotto-land-10.webp') && byId('cave-art').naturalWidth === 1440"), '비고에서 야명주 다시 보기');
  assert.equal(await evaluate(`byId('grotto-slot-0').getAttribute('aria-pressed') === 'true' &&
    byId('grotto-slot-1').disabled && byId('grotto-window').scrollWidth === byId('grotto-window').clientWidth &&
    murim.state.relics === 1 && !murim.state.exploring`), true, '200% 확대에서도 모은 보물만 다시 보고 자동으로 다음 파견을 시작하지 않는다');
  await delay(500);
  const calmGrotto = await evaluate("byId('grotto-canvas').toDataURL()");
  await delay(400);
  assert.ok(await evaluate("byId('grotto-canvas').toDataURL()") === calmGrotto, '연출 줄이기에서 비고의 개봉 장면 고정');
  await call('Emulation.setEmulatedMedia', { features: [] });
  await key('Escape', 27);
  await until(() => evaluate("byId('grotto-window').hidden && document.activeElement === byId('vault-show-0') && byId('grotto').dataset.phase === 'ready'"), '비고로 복귀');
  await evaluate('Object.assign(murim.state, {relics:8, springs:1, exploring:true, exploreLeft:0.2, autoExplore:false});true');
  await until(() => evaluate("murim.state.springs === 2 && byId('cave-art').src.endsWith('grotto-land-9.webp') && byId('cave-art').naturalWidth === 1440 && byId('grotto-name').textContent === '획득 · 영천수'"), '심층 반복 수확');
  assert.equal(await evaluate("byId('banner').hidden && byId('ledger').scrollWidth === byId('ledger').clientWidth"), true, '반복되는 수확은 무대를 가리지 않고 200% 영천수 칸은 가로로 넘치지 않는다');
  await setScale(0);
  assert.equal(await evaluate("performance.getEntriesByType('resource').some(e => e.name.includes('/campaign-land-'))"), false, '대전 전까지 전장 배경을 받지 않는다');
  await evaluate('Object.assign(murim.state,{peak:20,stage:20,rivals:3,warring:false,autoWar:false,autoBreak:false});true');
  await openUnlockedTab('war');
  await until(() => evaluate("byId('atlas-art').naturalWidth === 1024 && byId('rival-banner-3').classList.contains('next')"), '세력도와 맞수');
  await until(() => evaluate(`Array.from({length:10},(_,i)=>byId('rival-art-'+i)).every(img=>img.naturalHeight>=270) &&
    byId('campaign-name').textContent==='혈랑곡' && byId('campaign').dataset.phase==='ready'`), '열 문파의 금장 깃발과 네 번째 전장');
  await evaluate("byId('campaign-toggle').click()");
  assert.equal(await evaluate("byId('campaign-sheet').contains(byId('march')) && document.getElementById('app').inert && document.activeElement===byId('campaign-toggle')"), true, '전장 확대와 뒤쪽 잠금');
  await evaluate("byId('rival-banner-9').click()");
  await until(() => evaluate("byId('campaign-name').textContent==='천마교' && byId('campaign').dataset.phase==='locked' && byId('march').textContent.includes('혈랑곡')"), '다른 문파 조회 중에도 출정지 명시');
  assert.equal(await evaluate("byId('rival-info').textContent.includes('혈교 복속 후 개방') && !murim.state.warring && murim.state.rivals === 3"), true, '깃발을 눌러도 출정하지 않는다');
  await evaluate("byId('march').click()");
  await until(() => evaluate("murim.state.warring && byId('war-rival').textContent === '혈랑곡' && byId('war-count').textContent === '공략 중'"), '조회와 무관하게 정해진 순서대로 출정');
  await evaluate("murim.state.warProgress=murim.G.nextRival(murim.state).strength*0.54");
  await until(() => evaluate("byId('campaign-name').textContent==='혈랑곡' && byId('campaign-rank').textContent.includes('54%') && byId('campaign').dataset.phase==='siege'"), '실제 공략 진척과 전장의 일치');
  await call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await delay(550);
  const calmField = await evaluate("byId('campaign-field').toDataURL()");
  await delay(650);
  assert.ok(await evaluate("byId('campaign-field').toDataURL()") === calmField, '연출 줄이기에서 같은 진행률 동안 전장 그림 고정');
  await call('Emulation.setEmulatedMedia', { features: [] });
  await evaluate("murim.state.warProgress=murim.G.nextRival(murim.state).strength-1");
  await until(() => evaluate("murim.state.rivals===4 && byId('rival-banner-3').classList.contains('done') && byId('atlas-road-3').classList.contains('reached')"), '복속 직후 다음 깃발까지 길이 이어진다');
  await until(() => evaluate("byId('campaign').dataset.phase==='victory' && byId('rival-info').textContent.includes('혈랑곡 복속') && byId('rival-info').textContent.includes('은자 수입') && byId('march').textContent.includes('만독문')"), '승전한 문파의 조공과 다음 출정지를 구분');
  await key('Escape', 27);
  assert.equal(await evaluate("byId('campaign-window').hidden && byId('campaign-home').contains(byId('march')) && document.activeElement===byId('campaign-toggle') && !document.getElementById('app').inert"), true, '닫으면 원래 대전 책갈피로 복귀');
  await evaluate("Object.assign(murim.state,{rivals:10,warring:false});byId('rival-banner-9').click()");
  await until(() => evaluate("byId('war-entry').hidden && byId('rival-info').textContent.includes('모든 문파') && document.querySelectorAll('.banner-cell.done').length === 10"), '모든 문파를 복속한 세력도');
  await until(() => evaluate("byId('banner').hidden"), '다음 장면 전에 알림이 걷힘');
  await loadFixture('ascended');
  await until(() => evaluate(`['mentalArt', 'swordArt', 'footwork', 'bodyGuard'].every((id, i) =>
    byId('spine-' + id).textContent === ['태청결','어검술','둔술','금신결'][i] &&
    byId('cover-' + id).naturalWidth === 720 && byId('cover-' + id).currentSrc.includes('manual-heaven-'))`), '선계 네 공법서의 책등과 전용 표지');
  await evaluate("byId('card-swordArt').click()");
  await until(() => evaluate(`byId('forms-pop').getAttribute('aria-label') === '어검술의 초식' &&
    byId('forms-pop').querySelector('img')?.currentSrc === byId('cover-swordArt').currentSrc`), '어검술의 초식에도 같은 이름과 표지');
  await evaluate("byId('card-swordArt').click()");
  await evaluate('Object.assign(murim.state,{stage:26,peak:26,autoBreak:false,qi:1e15,fame:1e12});true');
  await until(() => evaluate("!byId('break').disabled && byId('break-art').src.endsWith('/break-realm-9.webp')"), '선계 돌파 준비');
  await evaluate("byId('break').click()");
  await until(() => evaluate("!byId('banner').hidden && byId('break-art').naturalWidth === 1200 && byId('break-outfit').textContent === '월영 선의' && byId('break-effect').textContent.includes('영력 생산')"), '축기의 월영 선의와 영력 배수');
  await until(() => evaluate("byId('banner').hidden"), '축기 돌파가 걷힘');
  await loadFixture('ascended');
  await evaluate('Object.assign(murim.state,{stage:27, peak:27, autoBreak:false, incense:35000});true');
  await openUnlockedTab('immortal');
  await until(() => evaluate("byId('tribute-price').textContent.includes('청홍검') && parseFloat(byId('tribute-fill').style.width) >= 50"), '첫 법보 향화 목표');
  await until(() => evaluate("byId('chapter-heaven').naturalWidth === 1440 && byId('chapter-heaven').src.endsWith('/atelier-land-1.webp') && byId('heaven-stage').textContent === '축기 초입' && byId('heaven-progress').textContent.includes('0/5')"), '축기 초입 선부와 첫 법보 진행도');
  assert.equal(await evaluate("byId('atelier-refine').hidden && byId('atelier-fire').hidden && byId('atelier-guard').hidden"), true, '축기 초입에는 법보 제작만 연다');
  await checkResourceArt('heaven');
  assert.equal(await evaluate("byId('letter').hidden && byId('artifact-fold').hidden && !byId('artifact-entry').hidden"), true);
  await evaluate("window.scrollTo(0,0);murim.state.incense=100000");
  await until(() => evaluate("!byId('artifact-forge').disabled"), '첫 법보 준비');
  await evaluate("byId('artifact-forge').click()");
  await until(() => evaluate("!byId('banner').hidden && byId('treasure-label').textContent === '법보 완성' && byId('banner-title').textContent === '청홍검' && byId('banner-item').src.endsWith('/atelier-jewel-1.webp') && byId('atelier').dataset.phase === 'complete'"), '실제 벼린 법보의 그림과 이름');
  await until(() => evaluate("byId('heaven-progress').textContent.includes('1/5')"), '벼린 법보 수가 선부에 반영됨');
  await until(() => evaluate("byId('banner').hidden"), '법보 연출이 걷힘');
  await evaluate("Object.assign(murim.state, {stage:30,peak:30,qi:5e10,springs:2,pills:0,baking:false,autoBake:false,autoExplore:false,exploring:false}); true");
  await until(() => evaluate("!byId('atelier-fire').hidden && !byId('artifact-refine').disabled"), '연마와 연단로 해금');
  await evaluate("byId('atelier-refine').click();byId('artifact-refine').click()");
  await until(() => evaluate("murim.state.artifactRefines===1 && byId('atelier-label').textContent==='연마 완료'"), '선부 확대에서 연마');
  await evaluate("byId('atelier-fire').click();byId('bake').click()");
  await until(() => evaluate("byId('atelier').dataset.phase === 'baking' && murim.G.springStock(murim.state)===2 && byId('atelier-action').contains(byId('auto-bake'))"), '영천수는 단약 완성 때 한 병 쓴다');
  await evaluate("byId('auto-bake').click();murim.state.bakeLeft=0.2");
  await until(() => evaluate("murim.state.pills===1 && murim.state.baking && murim.G.springStock(murim.state)===1 && byId('atelier-title').textContent==='단약' && byId('atelier').dataset.phase==='complete'"), '완성 연출 중 다음 단약 이어 굽기');
  await call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await evaluate("byId('atelier-work-6').click()");
  await until(() => evaluate("byId('atelier').dataset.phase==='replay' && byId('atelier-work-1').disabled && byId('chapter-heaven').naturalWidth===1440"), '미보유 법보는 잠겨 있고 단약은 다시 본다');
  await delay(550);
  const stillPill = await evaluate("byId('atelier-canvas').toDataURL()");
  await delay(400);
  assert.ok(await evaluate("byId('atelier-canvas').toDataURL()") === stillPill, '연출 줄이기에서 단약 완성 장면 고정');
  await call('Emulation.setEmulatedMedia', { features: [] });
  await key('Escape', 27);
  await until(() => evaluate("byId('atelier-window').hidden && document.activeElement===byId('atelier-refine') && byId('furnace-entry').closest('[data-panel=immortal]')!==null && murim.state.pills===1 && murim.state.artifacts===1"), '재지급 없이 선부 책갈피의 원래 자리로 돌아간다');
  assert.equal(await evaluate("byId('bond-home').hidden"), true, '원영 전에는 동행을 열지 않는다');
  await loadFixture('kalpa');
  await evaluate(`Object.assign(murim.state,{stage:33,peak:33,beast:99,autoUpgrade:false,autoSect:false,
    autoDuel:false,autoBreak:false,autoKalpa:false,duel:null,qi:3e20});true`);
  await openUnlockedTab('immortal');
  await until(() => evaluate("!byId('bond-home').hidden && byId('bond-avatar').hidden"), '원영의 백호 동행');
  await evaluate("byId('bond-toggle').focus(); byId('bond-toggle').click()");
  await until(() => evaluate("byId('bond-action').contains(byId('beast-buy')) && byId('bond-form-1').disabled"), '수련과 미달성 외형 잠금');
  await evaluate("byId('beast-buy').click()");
  await until(() => evaluate("byId('bond-title').textContent==='청년 백호' && byId('bond-icon-1').naturalWidth>0 && byId('bond-form-2').disabled"), '100레벨 백호');
  await evaluate("Object.assign(murim.state,{stage:36,peak:36,beast:200,seals:0,sealing:true});true");
  await until(() => evaluate("byId('stage').dataset.tiger==='3-sealed' && byId('bond-again').hidden && byId('bond-note').textContent.includes('봉수')"), '봉수 금제 중 도약 없음');
  await evaluate("murim.state.sealing=false;byId('bond-form-0').click()");
  assert.equal(await evaluate("byId('bond').dataset.view==='memory' && !byId('bond-action').children.length && murim.state.beast===200"), true, '과거 모습과 현재 레벨 분리');
  await call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await until(() => evaluate("byId('bond-again').hidden && byId('stage').dataset.tiger==='3-sit'"), '연출 줄이기와 실제 무대의 현재 백호');
  await delay(600);
  const calmTiger = await evaluate("byId('bond-canvas').toDataURL()");
  await delay(420);
  assert.ok(await evaluate("byId('bond-canvas').toDataURL()") === calmTiger, '연출을 줄이면 백호 동행 그림이 멈춘다');
  await call('Emulation.setEmulatedMedia', { features: [] });
  await evaluate("byId('bond-avatar').click();murim.state.silver=1e22;byId('auto-sect').click()");
  await until(() => evaluate("murim.state.avatarRecruits>0 && byId('bond-title').textContent==='제자 맞이' && byId('bond-report').textContent.includes(murim.state.avatarRecruits+'명') && byId('bond-note').textContent.includes('영입')"), '분신이 실제로 들인 제자');
  await evaluate("byId('auto-sect').click()");
  await until(() => evaluate("byId('bond').dataset.view==='rest' && !murim.state.autoSect"), '문파 위임 중단');
  await key('Escape', 27);
  await until(() => evaluate("byId('bond-window').hidden && document.activeElement===byId('bond-toggle') && byId('avatar-entry').closest('[data-panel=immortal]')!==null && byId('beast-entry').closest('[data-panel=immortal]')!==null"), '동행 확대를 닫으면 두 항목과 포커스 복귀');
  await loadFixture('kalpa');
  await evaluate('Object.assign(murim.state, {relics:1, springs:0, pills:0, exploring:false, autoExplore:false, baking:false, autoBake:true, autoSect:false, autoBreak:false, guard:false, avatarRecruits:24}); true');
  await openUnlockedTab('immortal');
  await until(() => evaluate("byId('furnace-note').textContent.includes('유물 7점') && !byId('furnace-to-cave').hidden"), '연단로에서 영천수의 출처 안내');
  await until(() => evaluate("!byId('branch-letters').hidden && byId('branch-letters').length === murim.state.branches"), '세운 분파만큼 서신 공개');
  assert.equal(await evaluate(`(() => {
    const s = murim.state, row = byId('guard-bolts');
    return row.querySelectorAll('.held').length === murim.G.kalpaForecast(s).withstood &&
      row.querySelectorAll('.held, .with-guard').length === murim.G.kalpaForecast({...s, guard:true}).withstood && !s.guard;
  })()`), true, '호심경을 벼리기 전과 후의 천겁 예측');
  await evaluate("byId('branch-letters').focus()");
  await key('Home', 36);
  await until(() => evaluate("byId('letter-line').textContent.includes('물안개') && byId('letter-art').naturalWidth > 0"), '첫 분파의 편지를 키보드로 다시 읽기');
  for (const [index, title] of [[0, '백호'], [1, '24명']]) {
    await evaluate(`document.querySelector('[data-letter="${index}"]').click()`);
    await until(() => evaluate(`byId('letter-title').textContent.includes('${title}') && byId('letter-art').complete && byId('letter-art').naturalWidth > 0`), title + ' 소식');
  }
  assert.equal(await evaluate("byId('artifact-entry').hidden && byId('artifact-refine-entry').hidden"), true);
  await evaluate("byId('artifact-fold').click()");
  assert.equal(await evaluate("!byId('artifact-entry').hidden && !byId('artifact-refine-entry').hidden"), true);
  await evaluate("byId('artifact-fold').click()");
  await setScale(2);
  for (const name of ['train', 'duel', 'war', 'immortal']) {
    await openUnlockedTab(name);
    await delay(400);
    if (name === 'duel') assert.equal(await evaluate("byId('stage').clientHeight <= byId('stage').clientWidth + 1"), true, '360px에서 200%로 키워도 상대와 절초가 무대 안에 남는다');
    assert.equal(await evaluate('document.documentElement.scrollWidth === 360 && visualViewport.scale === 1'), true, '200% 가로 넘침 ' + name);
    if (name === 'train') assert.equal(await evaluate("byId('road-landscape').dataset.world === 'immortal' && byId('road-count').textContent.includes('108명')"), true);
  }
  await evaluate("byId('furnace-to-cave').click()");
  await until(() => evaluate("document.activeElement === byId('explore') && !murim.state.exploring"), '연단로에서 다음 유물 파견으로 이동');
  await until(() => evaluate(`(() => {
    const el = byId('explore'), r = el.getBoundingClientRect();
    return r.bottom <= innerHeight && r.top >= byId('tabs').getBoundingClientRect().bottom &&
      document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === el;
  })()`), '자동 탐험 줄이 있어도 200%에서 파견 단추 노출');
  await evaluate("byId('trail-furnace').click()");
  await until(() => evaluate("document.activeElement === byId('furnace-entry') && murim.state.relics === 1"), '비동에서 연단로로 복귀');
  await setScale(0);
  await evaluate('murim.seclude(42300)');
  await until(() => evaluate("byId('return-action').dataset.target === 'cave-entry' && byId('return-lines').textContent.includes('하계 향화')"), '복귀 족자에서 누락한 파견 안내');
  await evaluate("byId('return-action').click()");
  await until(() => evaluate("document.activeElement === byId('explore') && !murim.state.exploring && !murim.state.autoExplore"), '복귀 안내로 이동해도 자동화 설정 보존');
  await delay(850);
  await tap('explore');
  await until(() => evaluate("murim.state.exploring"), '유물 탐험 재개');
  await evaluate("byId('auto-explore').click(); murim.seclude(42300)");
  await until(() => evaluate("murim.state.relics === 8 && murim.state.pills > 0 && byId('return-lines').textContent.includes('천년 영지') && byId('return-action').dataset.target !== 'cave-entry'"), '심층 개방 후 영천수를 단약으로 가공');
  await evaluate("byId('return-close').click()");
  // 맞수 첫 만남과 첫 승리. 한 틱만 남기는 것은 화면 전환 검사에만 쓴다.
  await loadFixture('peak');
  await evaluate("Object.assign(murim.state, {stage:12, peak:12, rank:48, duel:null, autoDuel:false, autoBreak:false, autoTour:false})");
  await checkOutfit(11, '자란 도포');
  await until(() => evaluate("['meditate','stance','attack','hit'].every(p=>performance.getEntriesByType('resource').some(e=>e.name.endsWith('/hero-11-'+p+'.webp')))"), '초절정 네 자세');
  await evaluate(`Object.assign(murim.state, {stage:23, peak:23, rank:95, rest:0, duel:null, autoDuel:false,
    ultCooldown:0, autoUlt:false, autoUpgrade:false, autoTour:false, autoBreak:false});
    murim.state.skills.swordArt = 100; scrollTo(0,0)`);
  await until(() => evaluate("!byId('challenge').disabled"), '도왕 도전 준비');
  await checkOutfit(9, '현학 도포');
  await checkMeditation(7);
  await openUnlockedTab('duel');
  await until(() => evaluate("byId('next-foe-img').currentSrc.endsWith('/rival-king.webp') && byId('next-foe-img').naturalWidth === 560"), '비무첩의 도왕 초상');
  assert.equal(await evaluate("!byId('bout-arena').hidden && byId('arena-name').textContent === '단풍 고개'"), true, '도왕의 결전지 예고');
  assert.equal(await evaluate("getComputedStyle(byId('bout-arena')).backgroundImage.includes(new URL('./assets/arena-king.webp', document.baseURI).href)"), true, '결전지 예고는 배포 문서 기준으로 그림을 읽는다');
  await evaluate(`(() => {
    const ctx = byId('stage').getContext('2d');
    const paint = ctx.drawImage;
    window.faces = new Set();
    ctx.drawImage = function(image, ...args) {
      if (image.src) faces.add(image.src.split('/').pop());
      return paint.call(this, image, ...args);
    };
    byId('challenge').click();
    murim.state.duel.foeHp = murim.state.duel.heroHp = 1e200;
  })()`);
  await until(() => evaluate("!byId('encounter').hidden && byId('encounter').textContent.includes('발놀림') && byId('encounter').querySelector('img').currentSrc === byId('next-foe-img').currentSrc"), '첫 대면에 같은 초상');
  await until(() => evaluate("faces.has('showdown-king.webp') && faces.has('cutin-phoenix.webp')"), '두 시선이 마주치는 도왕의 등장 그림');
  assert.equal(await evaluate("[...faces].some(f => f.startsWith('meditation-'))"), false, '비무 중에는 좌선이 보이지 않는다');
  await evaluate("delete byId('stage').getContext('2d').drawImage");
  await until(() => evaluate("byId('stage').dataset.arena === 'king'"), '도왕과 비무 중 단풍 고개');
  await until(() => evaluate("byId('stage').dataset.rivalPose === 'attack'"), '도왕이 제 동작으로 나서는 순간');
  await until(() => evaluate("!byId('ult').disabled && byId('ult-sub').textContent === '백홍관일'"), '발동 전 초식 이름');
  const watchForm = () => evaluate(`(() => {
    const ctx = byId('stage').getContext('2d');
    const paint = ctx.drawImage, print = ctx.fillText;
    window.formView = { art: '', label: '', damage: '' };
    const title = byId('ult-sub').textContent;
    ctx.drawImage = function(image, ...args) {
      if (image.src?.includes('/cutin-')) formView.art = image.src.split('/').pop();
      return paint.call(this, image, ...args);
    };
    ctx.fillText = function(text, ...args) {
      if (text === title) formView.label = text;
      if (text.startsWith('피해 ')) formView.damage = text;
      return print.call(this, text, ...args);
    };
    byId('ult').click();
  })()`);
  const stopWatching = () => evaluate("delete byId('stage').getContext('2d').fillText; delete byId('stage').getContext('2d').drawImage");
  await watchForm();
  await until(() => evaluate("murim.state.ultCooldown > 0 && byId('stage').classList.contains('show-form') && getComputedStyle(byId('realm')).visibility === 'hidden'"), '작은 화면에서 절초를 경지 도장 위에 표시');
  await until(() => evaluate("formView.art === 'cutin-phoenix.webp' && formView.label === '백홍관일' && /^피해 [0-9]/.test(formView.damage)"), '봉황 원화에 발동한 초식과 피해 수치 표시');
  await stopWatching();
  await evaluate("murim.state.duel.foeHp = murim.G.duelFoeStats(murim.state.duel).hp * .3");
  await until(() => evaluate("byId('arena-tag').textContent === '최후의 공방'"), '체력이 삼 할이 되면 비무첩에도 알린다');
  await evaluate('murim.state.manuals = 8; murim.state.duel.foeHp = 1');
  await until(() => evaluate("byId('encounter').textContent.includes('산길') && murim.state.duelMemories[95] === 'won'"), '도왕의 승리 대사');
  await until(() => evaluate("byId('stage').dataset.rivalPose === 'bow'"), '승리한 뒤에만 도왕이 인사');
  assert.equal(await evaluate("byId('stage-toasts').childElementCount === 0"), true, '업적 알림과 승리 대사를 겹치지 않게 한다');
  await until(() => evaluate(`byId('duel-stamp').offsetHeight > 0 && byId('verdict-arena').textContent === '단풍 고개' &&
    getComputedStyle(byId('duel-stamp'), '::before').backgroundImage.includes('/showdown-king.webp') &&
    byId('arena-tag').textContent === '결전지' && byId('arena-name').textContent === '비취 폭포'`), '승리 족자는 도왕, 비무첩은 다음 상대 창성');
  await until(() => evaluate("byId('encounter').hidden && byId('stage-toasts').textContent.includes('장경각 만권')"), '대사가 끝나면 업적 알림 다시 표시');
  assert.equal(await evaluate("byId('stage').classList.contains('show-form')"), false, '절초 종료 후 경지 도장 복구');
  assert.equal(await evaluate("!byId('stage').dataset.arena && !byId('stage').dataset.rivalPose && byId('arena-name').textContent === '비취 폭포'"), true, '승리 후 평소 무대 복귀와 창성 예고');
  await evaluate("byId('annals-open').click(); document.querySelector('[data-annals-tab=chronicle]').click()");
  await until(() => evaluate("byId('encounter-book').querySelector('img')?.currentSrc.endsWith('/rival-king.webp')"), '연대기에 남은 도왕 초상');
  assert.equal(await evaluate("byId('encounter-book').querySelectorAll('button:not([hidden])').length === 1 && byId('encounter-book').textContent.includes('산길')"), true);
  await evaluate("byId('annals-close').click()");

  // 아홉 줄기를 감당할 체력을 갖춘 뒤 첫 천겁을 넘긴다. 다시 보기로 회차와 보상이 늘지 않는다.
  await loadFixture('kalpa');
  await evaluate(`Object.assign(murim.state, {stage:45, peak:45, guard:true, lifeQi:3e20,
    autoKalpa:false, autoUpgrade:false, autoDuel:false, autoBreak:false, duel:null});
    murim.state.skills.bodyGuard=408; true`);
  await openUnlockedTab('train');
  await until(() => evaluate("!byId('tribulate').disabled"), '첫 천겁 준비');
  await evaluate("byId('tribulate').click()");
  await until(() => evaluate("byId('tribulate').classList.contains('ready')"), '첫 천겁 확인');
  await evaluate("byId('tribulate').click()");
  const lit = "document.querySelector('.moment.zenith .zenith-count')?.dataset.lit";
  await until(() => evaluate(`${lit} === '9'`), '천겁 아홉 줄기');
  const reward = await evaluate('murim.state.sbone');
  assert.ok(reward > 0);
  await delay(1000);
  await evaluate("document.querySelector('.zenith-replay').focus()");
  await enter();
  await until(() => evaluate(`${lit} === '0'`), '다시 보기에서 구름이 모인다');
  await until(() => evaluate(`Number(${lit}) > 0 && Number(${lit}) < 9`), '번개가 차례로 떨어진다');
  await key('Escape', 27);
  await until(() => evaluate("!document.querySelector('.moment')"), '천겁 화면 닫기');
  assert.deepEqual(await evaluate('[murim.state.kalpas,murim.state.sbone,murim.state.trueAt]'), [1,reward,0]);
  await evaluate("byId('annals-open').click(); document.querySelector('[data-annals-tab=chronicle]').click()");
  await call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await evaluate("document.querySelector('.annal-card[data-moment=kalpa]').click()");
  await until(() => evaluate(`${lit} === '9' && document.querySelector('.zenith-replay').hidden`), '연출 줄이기에서 천겁 완성 장면');
  await delay(1000);
  await key('Escape', 27);
  await until(() => evaluate("!document.querySelector('.moment')"), '연대기로 돌아오기');
  await evaluate("byId('annals-close').click()");
  await call('Emulation.setEmulatedMedia', { features: [] });

  // 복귀 보고를 읽고 나서 결말이 뜬다. 결말은 금제 수와 무관하며 목표 선택으로 자원이 소모되지 않는다.
  await loadFixture('ending');
  await evaluate(`(() => {
    const s = murim.state;
    Object.assign(s, {trueAt:0, rank:207, rest:0, duel:null, autoDuel:false, autoKalpa:false, autoUpgrade:false,
      autoUlt:false, title:'branch-all', seals:0, codexClaimed:0});
    delete s.annals.true;
    localStorage.removeItem('murim-sect-ending');
    murim.G.challenge(s);
    s.duel.foeHp = 1;
    murim.seclude(601);
  })()`);
  await until(() => evaluate("!byId('return').hidden && byId('return-lines').textContent.includes('태고 야차') && murim.state.trueAt > 0"), '폐관 중 선방 1위 격파');
  await delay(1450);
  assert.equal(await evaluate("byId('encounter').hidden && !document.querySelector('.ending')"), true, '복귀 족자 우선');
  await evaluate("byId('return-close').click()");
  const endingReady = () => until(() => evaluate("!!document.querySelector('.ending.ready:not(.closing)')"), '선계의 문');
  const endingClosed = () => until(() => evaluate("!document.querySelector('.ending')"), '결말에서 돌아오기');
  await endingReady();
  await until(() => evaluate("document.querySelector('.ending.zenith .zenith-art')?.width > 0"), '선계의 문과 궁전 원화 준비');
  await key('Escape', 27);
  await until(() => evaluate(`document.querySelector('.ending-final:not([hidden])')?.textContent.includes('소하') &&
    document.querySelector('.ending-home').textContent.includes('십방선종') &&
    document.querySelector('[data-goal=seals]').textContent.includes('5개 남음')`), '금제 없이도 완결과 선택 목표');
  await evaluate("document.querySelector('.ending-skip').click()");
  assert.equal(await evaluate("!document.querySelector('.ending-roll').hidden && document.querySelector('.ending-roll').textContent.includes('만든 이들')"), true);
  await evaluate("document.querySelector('.ending-skip').click()");
  assert.equal(await evaluate(`!document.querySelector('.ending-picture').hasAttribute('src') &&
    !performance.getEntriesByType('resource').some(e => e.name.includes('ending-homecoming')) &&
    !!document.querySelector('.challenge [data-goal=achievements]') && !!document.querySelector('.reward [data-goal=title-reward]') &&
    !document.querySelector('[data-goal=codex]')`), true, '업적 도전과 보상이 함께 보이고 완주 그림은 아직 받지 않는다');
  await evaluate("document.querySelector('[data-goal=codex-reward]').click()");
  await endingClosed();
  assert.equal(await evaluate("document.activeElement.dataset.annalsTab === 'codex' && !murim.state.codexClaimed"), true);
  await evaluate("document.querySelector('[data-folio-view=painting-1]').click()");
  await until(() => evaluate("byId('folio-picture').querySelector('img')?.naturalWidth > 360"), '수령 전 기념화 원본 감상');
  await key('Escape', 27);
  assert.equal(await evaluate("document.activeElement.dataset.folioView === 'painting-1' && !murim.state.codexClaimed"), true);
  await evaluate("byId('annals-close').click(); murim.state.seals = 3");
  await evaluate("byId('ending-again').click()");
  await until(() => evaluate("!!document.querySelector('.ending.ready.settled [data-goal=achievements]')"), '다시 볼 때 결말을 바로 펼친다');
  await evaluate("document.querySelector('[data-goal=achievements]').click()");
  await endingClosed();
  assert.equal(await evaluate(`document.activeElement.dataset.annalsTab === 'achievements' &&
    document.querySelector('[data-folio-filter=locked]').getAttribute('aria-pressed') === 'true' &&
    byId('annals-ach').textContent.includes('오금제 완수')`), true, '업적 도전에서 미달성 목록으로');
  await evaluate("byId('annals-close').click()");
  await checkOutfit(10, '천옥 법의');
  await setScale(2);
  await call('Emulation.setEmulatedMedia', { features: [{ name:'prefers-reduced-motion', value:'reduce' }] });
  await evaluate("byId('ending-again').focus(); byId('ending-again').click()");
  await endingReady();
  await until(() => evaluate(`!!document.querySelector('.ending-final:not([hidden])') &&
    document.querySelector('[data-goal=seals]').textContent.includes('2개 남음')`), '연출 줄이기에서 바로 결말과 남은 금제');
  assert.equal(await evaluate(`(() => {
    const pane = document.querySelector('.ending-window');
    const close = document.querySelector('.ending-close').getBoundingClientRect();
    return document.documentElement.scrollWidth === 360 && pane.scrollWidth <= pane.clientWidth && close.right <= 360 &&
      close.bottom <= innerHeight && close.height >= 44 && [...pane.querySelectorAll('button')].every(b => b.offsetHeight >= 44);
  })()`), true, '360픽셀 200% 결말과 복귀 단추');
  await evaluate("document.querySelector('[data-goal=seals]').focus()");
  await enter();
  await endingClosed();
  assert.equal(await evaluate(`(() => {
    const row = byId('seal-row'), r = row.getBoundingClientRect();
    return document.activeElement === row && !murim.state.sealing && murim.state.seals === 3 &&
      r.top >= byId('tabs').getBoundingClientRect().bottom && r.top < innerHeight && r.right <= innerWidth;
  })()`), true, '금제 시작 없이 책갈피 아래로 이동');
  await evaluate("murim.state.seals = 5; murim.G.syncAchievements(murim.state);true");
  await until(() => evaluate("!byId('seal-done').hidden && document.documentElement.scrollWidth === 360"), '200% 완료한 금제의 다섯 칸');
  await evaluate("byId('ending-again').click()");
  await endingReady();
  await until(() => evaluate("!document.querySelector('.ending-final').hidden && !document.querySelector('[data-goal=seals]')"), '완료한 금제는 제안하지 않음');
  await until(() => evaluate("document.querySelector('.ending-picture').naturalWidth > 1000 && !document.querySelector('.ending-reunion').hidden"), '완주 원화');
  assert.equal(await evaluate(`!document.querySelector('.ending-goals.challenge') &&
    document.querySelector('.ending-record').textContent.includes('화첩 48점') &&
    document.querySelector('.ending-window').scrollWidth <= document.querySelector('.ending-window').clientWidth`), true, '보상이 남아도 완전 정복');
  await evaluate("window.claimsBefore = murim.state.claimedAchievements.length; document.querySelector('.ending-reunion').focus()");
  await enter();
  await until(() => evaluate("document.querySelector('.ending-side').inert && document.querySelector('.ending-reunion').getAttribute('aria-expanded') === 'true'"), '산문 원화 확대');
  await key('Escape', 27);
  assert.equal(await evaluate("!document.querySelector('.ending-side').inert && document.activeElement === document.querySelector('.ending-reunion')"), true, '그림만 접고 결말 유지');
  await evaluate("document.querySelector('[data-goal=painting]').click()");
  await endingClosed();
  await until(() => evaluate("byId('folio-title').textContent === '별궁의 황룡' && byId('folio-picture').querySelector('img')?.naturalWidth > 360"), '완주 기념화 감상');
  await key('Escape', 27);
  assert.equal(await evaluate("document.activeElement.dataset.folioView === 'painting-5' && murim.state.claimedAchievements.length === claimsBefore && !murim.state.codexClaimed"), true, '감상으로 보상을 받지 않음');
  await evaluate("byId('annals-close').click(); byId('ending-again').click()");
  await until(() => evaluate("!!document.querySelector('.ending.ready.settled [data-goal=title-reward]')"), '완주 뒤 남은 보상');
  await evaluate("document.querySelector('[data-goal=title-reward]').click()");
  await endingClosed();
  assert.equal(await evaluate(`document.activeElement.dataset.annalsTab === 'achievements' && murim.state.claimedAchievements.length === claimsBefore &&
    document.querySelector('[data-folio-filter=ready]').getAttribute('aria-pressed') === 'true'`), true, '받을 보상 목록만 표시');
  await evaluate("document.querySelector('[data-ach-claim-all]').click(); murim.G.claimCodex(murim.state)");
  await evaluate("byId('annals-close').click(); byId('ending-again').focus(); byId('ending-again').click()");
  await until(() => evaluate("!!document.querySelector('.ending.ready.settled')"), '끝맺음 다시 보기');
  assert.equal(await evaluate(`!document.querySelector('.ending-goals') && !!document.querySelector('[data-goal=painting]') &&
    murim.state.claimedAchievements.length === murim.state.achievements.length && murim.G.claimCodex(murim.state) === 0 &&
    murim.G.claimAllAchievements(murim.state) === 0`), true, '보상을 모두 받은 뒤 감상과 기록만 남는다');
  await key('Escape', 27);
  await endingClosed();
  assert.equal(await evaluate("document.activeElement === byId('ending-again') && localStorage.getItem('murim-sect-ending') === String(murim.state.trueAt)"), true);
  await call('Emulation.setEmulatedMedia', { features: [] });
  await setScale(0);
  console.log('맞수 대면·답사·연대기, 폐관 중 선계의 문, 금제 0·3·5개, 200%·연출 줄이기·선택 목표·다시 보기 검사 통과');
  // 정산한 뒤 첫 조작 전에 비교를 찾는다. 타 책갈피에서 열어도 실행 단추에 초점을 두지 않는다.
  await call('Emulation.setTouchEmulationEnabled', { enabled: true });
  const progress = () => evaluate('[murim.state.rebirths, murim.state.ascended, murim.state.kalpas, murim.state.bone, murim.state.sbone]');
  for (const [id, button, scale] of [['rebirth', 'rebirth', 2], ['summit', 'ascend', 1], ['kalpa', 'tribulate', 2]]) {
    await viewport(360, 640, 1, true);
    await setScale(scale);
    // 다음 화면 갱신 전에 눌러도 폐관 중 개방된 책갈피가 선택을 덮지 않는다.
    await loadFixture('return-before-' + id, 42300, 'duel');
    await until(() => evaluate(`byId('return-action').dataset.target === '${id}-row' && byId('return-art').naturalWidth > 0`), id + ' 복귀 안내');
    assert.equal(await evaluate(`document.querySelector('[data-panel="duel"]').hidden`), false, id + ' 정산 직후 직접 연 책갈피 유지');
    if (id === 'rebirth') {
      for (const [w, h] of [[320, 568], [640, 360]]) {
        await viewport(w, h, 1, true);
        await delay(450);
        assert.equal(await evaluate(`(() => {
          byId('return-scroll').scrollIntoView({ block: 'start', behavior: 'instant' });
          const footer = byId('return-advice'), action = byId('return-action').getBoundingClientRect();
          return byId('return-body').clientHeight > 0 && footer.scrollWidth <= footer.clientWidth &&
            byId('return-close').getBoundingClientRect().top >= 0 && action.bottom <= innerHeight;
        })()`), true, `${w}×${h} 200% 수확과 두 단추가 함께 보임`);
      }
      await viewport(360, 640, 1, true);
      await delay(250);
    }
    await evaluate("byId('return-scroll').scrollIntoView({block:'nearest',behavior:'instant'})");
    await delay(600);
    const before = await progress();
    assert.equal(await evaluate(`(() => {
      const body = byId('return-body'), action = byId('return-action'), top = action.getBoundingClientRect().top;
      const visible = ['return-close','return-action'].every(id => {
        const el = byId(id), r = el.getBoundingClientRect();
        return r.top >= 0 && r.bottom <= innerHeight && el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      });
      if (body.scrollTop !== 0 || body.scrollHeight <= body.clientHeight) return false;
      body.scrollTop = body.scrollHeight;
      return visible && body.scrollTop > 0 && action.getBoundingClientRect().top === top &&
        document.documentElement.scrollWidth === 360 && byId('return-advice').scrollWidth <= byId('return-advice').clientWidth;
    })()`), true, id + ' 수확을 내려도 비교와 확인이 보임');
    if (id === 'summit') {
      await evaluate("byId('return-action').focus()");
      await enter();
      await until(() => evaluate("!!document.querySelector('.moment.ready')"), '폐관 중 천하제일');
      await leaveMoment('등선 비교로 복귀');
    } else await tap('return-action');
    await until(() => evaluate(`(() => {
      const card = byId('${id}-row'), r = card.getBoundingClientRect();
      return byId('return').hidden && document.activeElement === card && r.top >= 0 && r.top < innerHeight &&
        card.contains(document.elementFromPoint(r.x+r.width/2,r.top+16)) && !byId('${button}').classList.contains('ready');
    })()`), id + ' 비교 카드에 초점');
    assert.deepEqual(await progress(), before, id + ' 이동으로 전환하지 않음');
  }
  await setScale(0);
  console.log('폐관 족자 고정 단추·주인공 책갈피 이동·천하제일 연출 후 초점·환골탈태와 천겁 비교 검사 통과');
  await loadFixture('climb');
  await evaluate('Object.assign(murim.state,{autoDuel:false,autoUpgrade:false,autoBreak:false,autoTour:false,duel:null});true');
  await openUnlockedTab('train');
  await viewport(1280,720,1);
  await evaluate("window.scrollTo({top:0,behavior:'instant'})");
  await until(() => evaluate(`byId('climb-go').textContent === '3단계 돌파' && ['break','climb-go','buy-mentalArt','buy-bodyGuard'].every(id => {
    const r=byId(id).getBoundingClientRect();
    return r.width > 0 && r.top >= 0 && r.bottom <= innerHeight;
  })`), '노트북에서 두 돌파 선택지와 네 권의 강화 단추');
  await viewport(320,568,1,true);
  await setScale(2);
  await delay(400);
  await evaluate("byId('climb').scrollIntoView({block:'center',behavior:'instant'})");
  assert.equal(await evaluate(`document.documentElement.scrollWidth === 320 && byId('climb').scrollWidth <= byId('climb').clientWidth &&
    byId('climb-detail').textContent.includes('12.4만') && byId('climb-detail').textContent.includes('이류 초입')`), true, '200%에서 총 내공과 목적지 표시');
  await tap('climb-go');
  await until(() => evaluate("murim.state.stage === 3 && byId('break-effect').textContent.includes('×8') && byId('climb-go').hidden"), '연속 돌파 효과와 명성 부족에서 멈춤');
  await setScale(0);
  await viewport(360,640,1,true);
  await delay(2200);
  await evaluate('Object.assign(murim.state,{qi:1e24,fame:1e18});true');
  await until(() => evaluate("!byId('break').disabled && byId('climb-go').textContent === '10단계 돌파'"), '단일과 연속 돌파를 모두 선택 가능');
  await evaluate("byId('break').click()");
  await until(() => evaluate("murim.state.stage === 4 && byId('climb-go').textContent === '9단계 돌파'"), '일반 돌파는 한 단계만 진행');
  await evaluate('murim.seclude(601);true');
  await until(() => evaluate("byId('return-action').dataset.target === 'climb' && !byId('return').hidden"), '폐관 뒤 연속 돌파 안내');
  await evaluate("byId('return-action').click()");
  await until(() => evaluate("murim.state.stage === 4 && document.activeElement === byId('climb') && byId('climb-go').textContent === '9단계 돌파'"), '일반 돌파는 한 단계만, 복귀 안내는 이동만');
  await delay(600);
  await tap('climb-go');
  await until(() => evaluate("murim.state.stage === 13 && murim.state.runs.at(-1).returnSeconds > 600 && byId('climb-goal').textContent.includes('복귀 완료') && !byId('break').disabled"), '내공이 남아도 지난 경지에서 정지하고 복귀 시간 기록');
  await until(() => evaluate("!byId('banner').hidden && byId('banner-title').textContent === '초절정 숙련' && byId('break-art').currentSrc.endsWith('/break-realm-4.webp') && byId('break-effect').textContent.includes('×512')"), '숙련에서 멈춘 연속 돌파에도 마지막 경지와 합산 효과를 적는다');
  // 이 크기에서는 복귀 띠가 사라져도 #app 높이는 같다. 창을 다시 조절하지 않아도 무대가 빈자리를 채워야 한다.
  await viewport(2048, 983, 1.25);
  const climbLayoutFits = () => evaluate(`(() => {
    const app = document.getElementById('app');
    const bottom = app.getBoundingClientRect().bottom - parseFloat(getComputedStyle(app).paddingBottom);
    const left = document.querySelector('.left').getBoundingClientRect().bottom;
    const right = document.querySelector('.right').getBoundingClientRect().bottom;
    return Math.abs(left - right) < 1 && Math.abs(bottom - left) < 5;
  })()`);
  await until(climbLayoutFits, '복귀 완료 안내가 보일 때 양쪽 단의 하단 정렬');
  assert.equal(await evaluate("byId('climb').hidden"), false);
  await until(() => evaluate("byId('banner').hidden"), '연속 돌파가 걷힘');
  await until(() => evaluate("byId('climb').hidden"), '복귀 완료 안내가 사라짐');
  assert.ok(await climbLayoutFits(), '복귀 완료 안내가 사라진 뒤 무공 아래에 빈칸이 남지 않는다');
  assert.ok(await stageIsStable(), '복귀 안내가 사라진 뒤에도 무대 높이가 안정된다');
  await viewport(360, 640, 1, true);
  console.log('환골탈태 결정 취소·연속 돌파·폐관 후 남은 단계와 복귀 기록·복귀 완료 후 배치 검사 통과');
  await loadFixture('peak');
  await evaluate(`Object.assign(murim.state,{stage:20,peak:20,meridians:8,qi:1e54,fame:1e20,
    autoMeridian:true,autoBreak:false,autoDuel:false,autoUpgrade:false,duel:null});true`);
  await until(() => evaluate("!byId('break').disabled && byId('break-art').currentSrc.endsWith('/break-realm-7.webp')"), '생사경 돌파 준비');
  await evaluate("byId('break').click()");
  await until(() => evaluate("murim.state.meridians===9 && byId('banner-title').textContent==='생사경 초입' && !byId('banner').hidden"), '생사현관이 자동으로 열려도 생사경이 먼저 보인다');
  await until(() => evaluate("byId('banner').hidden && byId('stage-toasts').textContent.includes('생사현관 타통')"), '돌파 뒤 생사현관 타통 알림');
  await setScale(2);
  await evaluate("byId('annals-open').click();document.querySelector('[data-annals-tab=chronicle]').click()");
  await until(() => evaluate(`byId('rise-name').textContent==='생사경' && byId('annals-body').scrollWidth<=byId('annals-body').clientWidth+1`), '200%에서 연대기와 돌파의 기록이 같은 폭에 들어온다');
  await evaluate("byId('annals-close').click()");
  await setScale(0);
  await loadFixture('first-duel');
  await openUnlockedTab('duel');
  await viewport(320,568,1,true);
  await setScale(2);
  await delay(450);
  await evaluate("byId('ladder-toggle').scrollIntoView({block:'center',behavior:'instant'})");
  assert.ok(await tabsFit() && await evaluate("innerWidth === 320 && document.documentElement.scrollWidth === 320"), '320px에서 200%로 확대한 책갈피와 초상');
  await tap('ladder-toggle');
  await until(() => evaluate(`byId('ladder-toggle').getAttribute('aria-expanded') === 'true' &&
    byId('ladder-rows').children.length === 6 && document.documentElement.scrollWidth === 320 && !murim.state.duel`), '확대 화면에서 여섯 상대를 모두 펼친다');
  await setScale(0);
  console.log('책갈피·비무첩·도전 보기·선계 공법서와 320px 확대 검사 통과');
  await evaluate(`Object.assign(murim.state, { stage:2, peak:2, rank:10, autoDuel:false, autoBreak:false,
    skills:{mentalArt:44, swordArt:24, footwork:24, bodyGuard:20} }); window.scrollTo(0,0)`);
  await until(() => evaluate(`byId('master-name').textContent==='삼류\u00a0· 적풍객' &&
    byId('next-foe-img').currentSrc.endsWith('/foe-master-1.webp') && byId('next-foe-img').naturalWidth===560`), '삼류의 마지막 낭인과 입장 초상');
  // 이 대결에서 실제로 캔버스에 찍힌 피해 숫자와 인물 그림을 확인한다.
  await evaluate(`(() => {
    const ctx = byId('stage').getContext('2d');
    const print = ctx.fillText;
    window.heavyHit = '';
    const paint = ctx.drawImage;
    window.heroMoves = new Set();
    window.opponentMoves = new Set();
    window.masterFaces = new Set();
    window.dustCount = 0;
    ctx.drawImage = function(image, ...args) {
      if (image.src?.endsWith('/duel-dust.webp')) window.dustCount++;
      if (image.src?.includes('/motion-')) window.heroMoves.add(image.src.split('/').pop());
      if (image.src?.includes('/opponent-')) window.opponentMoves.add(image.src.split('/').pop());
      if (image.src?.includes('/foe-master-')) window.masterFaces.add(image.src.split('/').pop());
      return paint.call(this, image, ...args);
    };
    ctx.fillText = function(text, ...args) {
      if (text.startsWith('강타 ')) window.heavyHit = text;
      return print.call(this, text, ...args);
    };
    byId('challenge').click();
  })()`);
  await until(() => evaluate(`byId('stage').dataset.arrival==='적풍객' &&
    masterFaces.has('foe-master-1.webp') && getComputedStyle(byId('realm')).visibility === 'hidden' &&
    byId('stage').dataset.opponent==='foe-challenger-19.webp' && !byId('stage').dataset.arena`), '결전지와 겹치지 않는 고수 입장');
  await until(() => evaluate("!byId('stage').dataset.arrival && murim.state.duel?.foe===10"), '입장 효과만 걷히고 비무는 계속된다');
  await until(() => evaluate("/^강타 [0-9]/.test(window.heavyHit) && murim.state.duel?.foe===10"), '강타는 승리 전에도 뜨며 피해량을 함께 적는다');
  await until(() => evaluate('window.heroMoves.size >= 3'), '주인공의 공격·회피·반격');
  assert.deepEqual(await evaluate('Array.from(window.heroMoves).sort()'), ['motion-1-counter.webp', 'motion-1-evade.webp', 'motion-1-strike.webp']);
  assert.deepEqual(await evaluate('Array.from(window.opponentMoves).sort()'), ['opponent-challenger-19-attack.webp', 'opponent-challenger-19-hit.webp'], '적풍객은 겨루는 동안 공격과 피격만 보인다');
  assert.ok(await evaluate('window.dustCount > 0'), '타격 순간 무대에 흙먼지를 그린다');
  assert.equal(await evaluate("byId('stage-toasts').childElementCount"), 0, '좁은 화면에서는 업적 알림이 비무를 가리지 않는다');
  await call('Emulation.setEmulatedMedia', { features: [{name:'prefers-reduced-motion', value:'reduce'}] });
  await loadFixture('kalpa');
  await evaluate(`Object.assign(murim.state, { stage:47, peak:47, rank:195, autoDuel:false, autoUlt:false,
    autoBreak:false, duel:null, rest:0, ultCooldown:0 }); window.scrollTo(0,0)`);
  await until(() => evaluate("byId('master-name').textContent==='도겁\u00a0· 벽해' && byId('next-foe-img').currentSrc.endsWith('/foe-master-16.webp')"), '선방 13위 벽해');
  await evaluate("window.dustCount = 0; byId('challenge').click()");
  await until(() => evaluate("byId('stage').dataset.opponent==='foe-challenger-34.webp' && !byId('stage').dataset.arrival && !byId('stage').dataset.rivalPose && !byId('stage').dataset.heroMove && murim.state.duel?.elapsed>0.3 && murim.state.duel.elapsed<1"), '연출을 줄이면 선계 고수의 모습만 남는다');
  assert.equal(await evaluate('window.dustCount'), 0, '연출을 줄이면 지면 효과도 사라진다');
  assert.equal(await evaluate("masterFaces.has('foe-master-16.webp')"), false, '연출을 줄이면 비무첩에서만 벽해의 큰 초상을 쓴다');
  await stopWatching();
  await watchForm();
  await until(() => evaluate("formView.label && /^피해 [0-9]/.test(formView.damage)"), '연출을 줄여도 초식과 피해 수치는 읽을 수 있다');
  assert.equal(await evaluate('formView.art'), '', '연출 줄이기에서는 일러스트를 펼치지 않는다');
  await stopWatching();
  await call('Emulation.setEmulatedMedia', { features: [] });
  await until(() => evaluate("!byId('stage').classList.contains('show-form')"), '정지한 초식 걷기');
  await evaluate("Object.assign(murim.state, { duel:null, rank:195, rest:0, ultCooldown:0 })");
  await until(() => evaluate("!byId('challenge').disabled"), '선계의 절초로 마지막 일격 준비');
  await evaluate("byId('challenge').click(); murim.state.duel.heroHp = 1e200; murim.state.duel.foeHp = 1e200");
  await until(() => evaluate("!byId('ult').disabled && murim.state.duel.elapsed > 0.3"), '선계의 절초 준비');
  await watchForm();
  await until(() => evaluate("formView.art === 'cutin-dragon.webp' && formView.label && /^피해 [0-9]/.test(formView.damage)"), '청룡 원화와 초식');
  await stopWatching();
  await evaluate("murim.state.duel.foeHp = 1");
  await until(() => evaluate("!byId('duel-stamp').hidden && byId('stage').classList.contains('show-form') && !byId('duel-stamp').offsetHeight"), '컷인을 읽는 동안 승리 족자 보류');
  await until(() => evaluate("byId('duel-stamp').offsetHeight > 0 && !byId('stage').classList.contains('show-form')"), '컷인 뒤 보상 표시');
  console.log('강호와 선계 고수의 비무첩·입장·전신·연출 줄이기 검사 통과');
  await viewport(360, 740, 1, true);
  await call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await evaluate(`Object.assign(murim.state, { autoUpgrade:false, autoBreak:false, autoDuel:false, qi:1e100 });
    murim.state.skills.bodyGuard = 949; murim.state.forms.bodyGuard = 16;
    byId('amount').querySelector('[data-amount="1"]').click();`);
  await setScale(2);
  await until(() => evaluate(`byId('spine-bodyGuard').dataset.stars === '11성' && !byId('buy-bodyGuard').disabled &&
    byId('cover-bodyGuard').currentSrc.endsWith('manual-heaven-aegis-awake.webp')`), '금신결 11성 표지');
  await evaluate("byId('buy-bodyGuard').click()");
  await until(() => evaluate(`byId('spine-bodyGuard').dataset.stars === '12성' &&
    byId('awaken-bodyGuard').textContent.includes('12성') && byId('awaken-gain-bodyGuard').offsetWidth > 0`), '연출을 줄여도 12성 승급과 효과를 표지에 적는다');
  assert.equal(await evaluate(`!byId('card-bodyGuard').getAnimations({subtree:true}).some(a=>a.animationName?.startsWith('awaken-')) &&
    document.documentElement.scrollWidth === 360 && byId('top').scrollWidth <= byId('top').clientWidth + 1`), true, '200%에서 큰 영력과 12성 승급을 화면 안에 담는다');
  await until(() => evaluate(`byId('ms-bodyGuard').offsetWidth > 0 && byId('ms-bodyGuard').textContent.includes('×')`), '승급 뒤 누적 효과를 적는다');
  // 방금 이긴 선방 13위 벽해의 정규 기록을 비무첩에서 바로 열어 본다.
  await openUnlockedTab('duel');
  await until(() => evaluate("byId('people-open').offsetWidth > 0"), '비무첩에서 인물첩 바로가기');
  await evaluate("byId('people-open').click()");
  await until(() => evaluate(`byId('person-name').textContent === '벽해' && byId('person-stamp').textContent === '격파' &&
    byId('person-best').textContent.includes(murim.state.duelBests[195].toFixed(1)) &&
    byId('person').querySelector('img').naturalWidth === 560`), '벽해의 초상과 최단 시간');
  assert.equal(await evaluate(`['annals-panel','annals-body','people'].every(id=>byId(id).scrollWidth <= byId(id).clientWidth + 1)`), true, '200%에서도 인물첩의 가로 넘침이 없다');
  await until(() => evaluate("byId('person-print').querySelector('img').naturalWidth===280"), '벽해의 작은 후일담');
  await evaluate("byId('person-print').click()");
  await until(() => evaluate(`byId('folio-title').textContent==='놓아준 물결' &&
    byId('folio-picture').querySelector('img')?.naturalWidth===1240`), '격파한 벽해의 후일담 감상');
  assert.equal(await evaluate("!!byId('folio-picture').querySelector('canvas')"), false, '연출 줄이기에서는 정지 원화만 보인다');
  assert.equal(await evaluate(`byId('folio-next').hidden && byId('folio-prev').hidden &&
    byId('folio-viewer').scrollWidth <= byId('folio-viewer').clientWidth + 1 &&
    !byId('folio-picture').getAnimations({subtree:true}).length`), true, '한 장이면 넘김 단추가 없고 연출 줄이기에서도 그림이 보인다');
  await key('Escape', 27);
  assert.equal(await evaluate("document.activeElement === byId('person-print')"), true, '후일담을 닫으면 선택한 인물의 감상 단추로 복귀');
  await evaluate(`byId('people').querySelector('[data-world="0"]').click()`);
  await until(() => evaluate(`byId('person').querySelector('img').naturalWidth === 960`), '아직 만나지 않은 강호 인물의 표지');
  assert.equal(await evaluate(`[...byId('people').querySelectorAll('[data-person]:not([hidden])')].every(card=>
    card.disabled && !card.querySelector('img').hasAttribute('src') &&
    getComputedStyle(card).backgroundImage.includes(byId('person').querySelector('img').src))`), true, '미대면 인물은 원화 대신 표지만 보인다');
  await evaluate("murim.state.duelMemories[10] = 'met'");
  await until(() => evaluate("byId('person-name').textContent==='적풍객' && byId('person-best').hidden"), '읽는 중 대면 기록 갱신');
  assert.equal(await evaluate(`byId('person-print').hidden && !byId('person-print').dataset.folioView &&
    !byId('person-print').querySelector('img').hasAttribute('src')`), true, '첫 대면에는 후일담 그림을 받지 않는다');
  await evaluate("Object.assign(murim.state.duelMemories,{10:'won',22:'won'})");
  await until(() => evaluate("byId('person-best').innerText==='격파 시간 미기록' && byId('person-name').textContent==='적풍객'"), '첫 승리 후일담과 선택 유지');
  await evaluate(`byId('people').querySelector('[data-person="22"]').click()`);
  assert.equal(await evaluate("byId('person-name').textContent"), '청립');
  await evaluate("byId('person-print').click()");
  await until(() => evaluate("byId('folio-picture').querySelector('img')?.currentSrc.endsWith('/afterword-2.webp')"), '청립의 후일담');
  await call('Emulation.setEmulatedMedia', { features: [] });
  await until(() => evaluate("byId('folio-picture').querySelectorAll('canvas').length === 1"), '감상 중 연출 줄이기를 풀면 빗줄기를 그린다');
  await key('ArrowRight', 39);
  assert.equal(await evaluate("byId('folio-title').textContent"), '놓아준 물결', '잠긴 장을 건너 선방으로');
  await key('ArrowRight', 39);
  assert.equal(await evaluate("byId('folio-title').textContent"), '지워진 이름', '마지막 그림 뒤 첫 장으로');
  await key('Escape', 27);
  assert.equal(await evaluate("byId('person-name').textContent"), '청립', '감상 뒤 인물첩 선택을 유지한다');
  assert.equal(await evaluate("byId('folio-picture').childElementCount"), 0, '닫은 그림과 연출이 남지 않는다');
  await key('Escape', 27);
  assert.equal(await evaluate("document.activeElement === byId('people-open')"), true, '인물첩을 닫으면 비무첩으로 돌아간다');
  console.log('인물첩의 대면·격파·후일담·이전 기록과 200%·초점 복귀 검사 통과');
  await setScale(0);
  await call('Emulation.setEmulatedMedia', { features: [] });
  await loadFixture('peak');
  await evaluate("Object.assign(murim.state, {disciples:[1,0,0,0], autoSect:false, silver:1e9})");
  await openUnlockedTab('sect');
  await until(() => evaluate("byId('life-day-name').textContent === '소하의 첫날'"), '소하의 첫날 열림');
  await evaluate("byId('life-read').click()");
  await until(() => evaluate(`document.activeElement.dataset.folioView === 'sect-life-1' &&
    byId('life-day-0').querySelector('img').naturalWidth === 280`), '첫날의 작은 그림');
  assert.equal(await evaluate("byId('life-day-1').hidden && !byId('life-day-1').querySelector('img[src]')"), true, '다섯 명이 되기 전에는 동문 그림을 받지 않는다');
  await evaluate("document.activeElement.click()");
  await until(() => evaluate("byId('folio-picture').querySelector('img')?.naturalWidth === 1240"), '첫날의 새벽 수련');
  await evaluate("murim.G.recruit(murim.state, 0, 4)");
  await until(() => evaluate("!byId('life-day-1').hidden"), '감상 도중 동문이 들어옴');
  await key('ArrowLeft', 37);
  assert.equal(await evaluate("byId('folio-title').textContent"), '처마 밑 첫 벗', '감상 중에는 첫날 세 장을 유지한다');
  await key('Escape', 27);
  await evaluate("byId('life-day-1').querySelector('button').click()");
  await until(() => evaluate(`byId('folio-title').textContent === '나란한 발소리' &&
    byId('folio-picture').querySelectorAll('canvas').length === 1`), '동문과 함께 수련하는 장면');
  await call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await until(() => evaluate("!byId('folio-picture').querySelector('canvas')"), '문파의 하루에서도 연출 줄이기 즉시 적용');
  await key('Escape', 27);
  assert.equal(await evaluate("document.activeElement.dataset.folioView"), 'sect-life-4');
  await key('Escape', 27);
  assert.equal(await evaluate("document.activeElement === byId('life-read')"), true, '문파의 하루에서 문파로 초점 복귀');
  await call('Emulation.setEmulatedMedia', { features: [] });
  console.log('문파의 하루 여섯 장과 영입 중 순서 유지 검사 통과');
  await evaluate("murim.state.disciples=[32,27,22,18]");
  await until(() => evaluate("byId('prosperity-next').textContent.includes('1명')"), '99명');
  await evaluate("byId('life-read').click()");
  assert.equal(await evaluate("byId('life-volumes').hidden && !byId('life-day-2').querySelector('img[src]')"), true, '99명에서는 축제 그림을 요청하지 않는다');
  await evaluate("murim.state.disciples[0]++");
  await until(() => evaluate("!byId('life-volumes').hidden && !byId('life-day-1').hidden"), '영입은 일상에서 축제로 자동 전환하지 않는다');
  await evaluate("byId('life-festival').click()");
  await until(() => evaluate(`byId('life-day-2').querySelector('img').naturalWidth === 280 &&
    byId('life-day-3').hidden && !byId('life-day-3').querySelector('img[src]')`), '등불제 세 장만 펼친다');
  await evaluate("byId('life-day-2').querySelector('button').click(); murim.state.disciples=[140,130,120,110]");
  await until(() => evaluate("!byId('life-day-3').hidden"), '감상 중 500명 도달');
  await key('ArrowLeft', 37);
  assert.equal(await evaluate("byId('folio-title').textContent"), '물길 따라', '먼저 열어 둔 등불제 세 장 유지');
  await key('Escape', 27);
  await key('Escape', 27);
  await evaluate("byId('life-read').click()");
  await until(() => evaluate("document.activeElement.dataset.folioView === 'festival-4'"), '문파에서 오백 대연회 첫 장으로');
  await evaluate("byId('life-day-3').querySelectorAll('button')[2].click()");
  await until(() => evaluate(`byId('folio-title').textContent === '쌍봉의 불꽃' &&
    byId('folio-picture').querySelector('img')?.naturalWidth === 1240 &&
    byId('folio-picture').querySelectorAll('canvas').length === 1`), '쌍봉 위의 불꽃놀이');
  await call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await until(() => evaluate("!byId('folio-picture').querySelector('canvas')"), '연출 줄이기로 불꽃 멈춤');
  await key('Escape', 27);
  assert.equal(await evaluate("document.activeElement.dataset.folioView"), 'festival-6');
  await evaluate("byId('life-daily').click()");
  assert.equal(await evaluate("!byId('life-day-0').hidden && byId('life-day-3').hidden"), true, '소하의 첫날도 다시 본다');
  await key('Escape', 27);
  await call('Emulation.setEmulatedMedia', { features: [] });
  console.log('백인 등불제와 오백 대연회의 개방·넘김·다시 보기 검사 통과');
  await reload('future', "document.querySelector('#app p')?.textContent.includes('더 새로운 판')");
  await evaluate("window.dispatchEvent(new Event('pagehide'))");
  assert.equal(await evaluate("JSON.parse(localStorage.getItem('murim-sect-save')).version"), 4);
  assert.deepEqual(connection.pageErrors, []);
  console.log('첫 호흡·강화, 무대 밖 비무·패배·첫 승리, 폐관 복귀와 200% 이동, 키보드·화면 배율, 큰 순간·알림·사다리, 자동 저장·초기화·복구, 소하의 수기·환골탈태·비동 충원·연단로, 향화·분파 서신·탐험 재개·단약 검사 통과');
});
