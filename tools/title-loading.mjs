import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';

/** 모바일 표지의 실제 표시와 입문 전 전송량을 잰다. 속도 제약이 있는 환경에서만 따로 돌린다. */
export async function measureTitle({ call, evaluate, viewport, url, until }) {
  const rate = 5_000_000 / 8;
  await viewport(390, 844, 2, true);
  await call('Network.enable');
  await call('Network.setCacheDisabled', { cacheDisabled: true });
  await call('Network.emulateNetworkConditions', {
    offline: false, latency: 80, downloadThroughput: rate, uploadThroughput: rate,
  });
  const script = await call('Page.addScriptToEvaluateOnNewDocument', { source: `
    performance.setResourceTimingBufferSize(2000);
    window.measure = { menu: 0, picture: 0 };
    new PerformanceObserver(list => {
      for (const entry of list.getEntries()) {
        if (entry.identifier === 'title-art') measure.picture = entry.renderTime;
      }
    }).observe({ type: 'element', buffered: true });
    requestAnimationFrame(function check(t) {
      const menu = document.querySelector('.title-menu');
      if (menu && Number(getComputedStyle(menu).opacity) >= 0.9) measure.menu = Math.round(t);
      else requestAnimationFrame(check);
    });
  ` });
  const results = [];
  try {
    for (let i = 1; i <= 5; i++) {
      await call('Page.navigate', { url: url + '?measure=' + i });
      await until(async () => {
        try {
          return await evaluate(`location.search === '?measure=${i}' && window.measure?.menu`);
        } catch (error) {
          if (/Execution context was destroyed|Cannot find context/.test(error.message)) return false;
          throw error;
        }
      }, '표지 메뉴 표시');
      await delay(Math.max(0, 13500 - await evaluate('performance.now()')));
      const result = await evaluate(`(() => {
        const entries = performance.getEntriesByType('resource').filter(e => e.responseEnd <= 13500);
        const groups = ['road', 'bout', 'manual', 'tabs', 'foe-challenger', 'duel', 'motion', 'opponent', 'chapter', 'break', 'folio', 'bond', 'zenith', 'atelier', 'grotto', 'cave', 'war', 'campaign', 'reward', 'rival', 'art', 'cutin', 'showdown', 'sect', 'pupil', 'yard', 'works', 'resources', 'actions', 'head', 'practice', 'victory', 'arena'];
        const art = entries.filter(e => /[/]assets[/](?:bond|atelier)-paint-.*[.]js/.test(e.name) || groups.some(group => e.name.includes('/assets/' + group + '-')) ||
          /[/]assets[/](?:hero|portrait)-1[1-7][.-]/.test(e.name));
        const stage = entries.filter(e => e.name.includes('/assets/bg-1-')).map(e => e.name.split('/').pop());
        const cover = entries.filter(e => e.name.includes('/assets/title')).map(e => e.name.split('/').pop());
        return { ...measure, cover, requests: entries.length, bytes: entries.reduce((n, r) => n + r.encodedBodySize, 0), bookArt: art.length, stage };
      })()`);
      console.log(`표지 ${i}회차`, result);
      results.push(result);
    }
    for (const { picture, menu, bytes, bookArt, stage, cover } of results) {
      assert.deepEqual(cover, ['title-jianghu-tall.webp'], '입문 전에는 강호의 세로 표지 한 장만 받는다');
      assert.deepEqual(stage, ['bg-1-narrow.webp'], '좁은 화면은 세로 구도 한 장만 받는다');
      assert.equal(bookArt, 0, '입문 전에 본문 전용 삽화를 받음');
      assert.ok(picture > 0 && picture < menu, '메뉴보다 먼저 그려지지 않은 표지');
      assert.ok(bytes <= 3_500_000, '13.5초 전송량이 3.5MB를 넘음');
    }
  } finally {
    await call('Page.removeScriptToEvaluateOnNewDocument', script);
    await call('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    await call('Network.setCacheDisabled', { cacheDisabled: false });
    await call('Network.disable');
  }
}
