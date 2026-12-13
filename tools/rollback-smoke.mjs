import assert from 'node:assert/strict';
import { access, cp, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { until, withBrowser } from './browser-harness.mjs';

// 두 판을 같은 출처의 서로 다른 경로에 올린다. 브라우저는 하나, 저장소와 예비본도 한 벌이다.
assert.ok(process.argv[2], '비교할 이전 공개 빌드 디렉터리를 지정한다');
const previous = resolve(process.argv[2]);
const current = resolve('dist');
assert.notEqual(previous, current);
for (const dir of [previous, current]) await access(join(dir, 'index.html'));
const fixture = JSON.parse(await readFile(new URL('./fixtures/journey/kalpa.json', import.meta.url), 'utf8'));
Object.assign(fixture.state.runs[0], { keptDisciples: 103, returnSeconds: 1000 });
const folder = await mkdtemp(join(tmpdir(), 'murim-compat-'));
try {
  await cp(previous, join(folder, 'previous'), { recursive: true });
  await cp(current, join(folder, 'current'), { recursive: true });
  await withBrowser({ base: '/murim-sect/', outDir: folder }, async ({ call, evaluate, url, pageErrors }) => {
    await call('Page.enable');
    await call('Runtime.enable');
    const seed = await call('Page.addScriptToEvaluateOnNewDocument', { source: `
      localStorage.setItem('murim-sect-save', ${JSON.stringify(JSON.stringify(fixture))});
    ` });
    let last = fixture;
    let memories;
    const versions = [];
    for (const path of ['current', 'previous', 'current']) {
      const target = url + path + '/';
      await call('Page.navigate', { url: target });
      await until(async () => {
        try {
          return await evaluate(`location.href === '${target}' && !!document.querySelector('.title.ready')`);
        } catch (err) { if (/context/i.test(err.message)) return false; throw err; }
      }, '표지 진입 실패. 이전 판이 저장을 읽지 못하면 복귀 금지');
      if (!versions.length) await call('Page.removeScriptToEvaluateOnNewDocument', seed);
      assert.equal(await evaluate("document.querySelector('.title-enter b').textContent"), '이어 하기');
      versions.push(await evaluate("document.querySelector('.title-edition').textContent"));
      await evaluate("document.querySelector('.title-enter').click()");
      await until(() => evaluate("!document.querySelector('.title') && !!document.querySelector('.stage-wrap')"), '입장');
      await delay(1200);
      const saved = await evaluate(`window.dispatchEvent(new Event('pagehide')); JSON.parse(localStorage.getItem('murim-sect-save'))`);
      assert.equal(saved.app, 'murim-sect');
      assert.equal(saved.version, fixture.version);
      assert.ok(saved.seq > (last.seq ?? 0) && saved.state.time > last.state.time, '시간과 순서가 증가해야 함');
      for (const key of ['stage', 'peak', 'rank', 'rebirths', 'kalpas', 'relics', 'branches']) {
        assert.ok(saved.state[key] >= last.state[key], key + ' 감소');
      }
      assert.deepEqual(saved.state.runs, fixture.state.runs, '이전 회차의 제자와 복귀 시간');
      if (memories) assert.deepEqual(saved.state.duelMemories, memories, '맞수 기록');
      else {
        memories = saved.state.duelMemories;
        assert.ok(Object.keys(memories).length >= 5);
      }
      assert.deepEqual(pageErrors, []);
      console.log(versions.at(-1), '저장 순서', saved.seq, '시간', saved.state.time.toFixed(1), '경지', saved.state.stage, '서열', saved.state.rank);
      last = saved;
    }
    assert.notEqual(versions[0], versions[1], '같은 게임 판으로는 이전 판의 호환성을 확인할 수 없다');
    assert.equal(versions[0], versions[2]);
    console.log(versions.join(' → '), '같은 브라우저 복귀 검사 통과');
  });
} finally {
  await rm(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
