import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { until, withBrowser } from './browser-harness.mjs';

// 벽시계를 바꾸지 않는다. 실제 기기 측정과 구분할 수 있도록 브라우저와 프레임 수를 함께 적는다.
const minutes = Number(process.argv[2] ?? 30);
assert.ok(Number.isSafeInteger(minutes) && minutes >= 1, '분 단위로 지정한다');
const fixture = JSON.parse(await readFile(new URL('./fixtures/journey/kalpa.json', import.meta.url), 'utf8'));
const saveKey = 'murim-sect-save';
await withBrowser({ base: '/murim-sect/' }, async ({ url, call, evaluate, pageErrors }) => {
  await call('Runtime.enable');
  await call('Page.enable');
  await call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await call('Page.addScriptToEvaluateOnNewDocument', { source: `
    if (!localStorage.getItem('${saveKey}')) localStorage.setItem('${saveKey}', ${JSON.stringify(JSON.stringify(fixture))});
  ` });
  await call('Page.navigate', { url });
  const ready = () => until(() => evaluate("!!document.querySelector('.title.ready')"), '대승 표지');
  await ready();
  console.log((await call('Browser.getVersion')).product, await evaluate("document.querySelector('.title-edition').textContent"), '390×844 DPR 2');
  await evaluate(`
    document.querySelector('.title-enter').click();
    window.sample = { start: performance.now(), frames: 0, slow: 0, longest: 0, fights: 0 };
    let lastFrame = sample.start, fighting = false;
    function measure(now) {
      const dt = now - lastFrame;
      sample.frames++;
      if (dt > 50) sample.slow++;
      sample.longest = Math.max(sample.longest, dt);
      const active = !!document.querySelector('.stage-wrap.dueling');
      if (active && !fighting) sample.fights++;
      fighting = active;
      lastFrame = now;
      requestAnimationFrame(measure);
    }
    requestAnimationFrame(measure);
  `);
  const stamp = performance.now();
  let previous = fixture.state.time;
  const read = () => evaluate(`(() => {
    const { seq, savedAt, state } = JSON.parse(localStorage.getItem('${saveKey}'));
    const seconds = (performance.now() - sample.start) / 1000;
    const { frames, slow, longest, fights } = sample;
    return { seconds: Math.floor(seconds), game: Math.round(state.time - ${fixture.state.time}), seq,
      age: Date.now() - savedAt, frames, fps: +(frames / seconds).toFixed(1), slow, longest: Math.round(longest),
      fights, elements: document.getElementsByTagName('*').length, width: document.documentElement.scrollWidth };
  })()`);
  for (let n = 1; n <= minutes; n++) {
    await delay(Math.max(0, stamp + n * 60000 - performance.now()));
    const row = await read();
    assert.deepEqual(pageErrors, []);
    assert.ok(row.game + fixture.state.time > previous && row.age < 15000, '자동 저장 지연 또는 중단');
    assert.ok(Math.abs(row.game - row.seconds) < 16, '벽시계와 자동 저장의 경과 시간 차이');
    assert.equal(row.width, 390);
    previous = row.game + fixture.state.time;
    if (n === 1 || n % 5 === 0 || n === minutes) {
      // 수거한 뒤의 값끼리 비교한다. 성능 수치는 측정 환경의 영향도 받는다.
      await call('HeapProfiler.collectGarbage');
      const { usedSize } = await call('Runtime.getHeapUsage');
      console.log(JSON.stringify({ ...row, heapMiB: +(usedSize / 1048576).toFixed(1) }));
    }
  }
  const last = await read();
  assert.ok(last.fights > 0 && last.frames > minutes * 60, '자동 비무와 화면 갱신');
  await call('Page.reload');
  await until(async () => {
    try { return await evaluate("!window.sample && !!document.querySelector('.title.ready')"); }
    catch (err) { if (/context/i.test(err.message)) return false; throw err; }
  }, '장기 실행 뒤 재접속');
  assert.ok(await evaluate(`JSON.parse(localStorage.getItem('${saveKey}')).state.time >= ${previous - 1}`));
  assert.equal(await evaluate("document.querySelector('.title-enter b').textContent"), '이어 하기');
  assert.deepEqual(pageErrors, []);
  console.log('장기 실행과 재접속 통과');
});
