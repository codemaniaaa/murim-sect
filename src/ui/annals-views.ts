/**
 * 강호 기록의 두 번째·세 번째 탭: 강호 화첩(도감)과 업적·칭호 HTML 생성기.
 * 순수 문자열만 돌려주므로 ui.ts가 캐시 비교로 DOM을 최소 갱신할 수 있다.
 */
import * as B from '../core/balance';
import { formatMultiplier } from '../core/format';
import * as G from '../core/game';
import { thumbOf } from './thumbs';

/**
 * 화첩에 지금 보이는 그림의 파일 이름. 수집한 것만이다. 화면이 이것을 미리 받아 두어서 화첩을 처음 열 때 그림이 뒤늦게 뜨지 않는다.
 * 같은 그림을 두 칸에 쓰는 것(호신 법보)은 한 번만 넣는다
 */
export function codexArt(s: G.GameState): string[] {
  const files = G.CODEX_ENTRIES.filter((entry) => (!entry.immortal || s.ascended) && entry.unlocked(s)).map((entry) => thumbOf(entry.file));
  return [...new Set(files)];
}

/** 등선으로 닫힌 하계의 수집과 그 업적 */
const LEFTOVER_ACHIEVEMENT: Record<G.MortalLeftover['kind'], string> = {
  weapon: 'weapon-master',
  manuals: 'manual-all',
  tour: 'tour-ten',
};

/** 강호 화첩(도감) 탭 본문 */
export function codexViewHtml(s: G.GameState, assetUrl: (file: string) => string): string {
  const count = G.codexCount(s);
  const total = G.CODEX_ENTRIES.length;
  const reach = G.codexReachableTier(s);
  const claimable = Math.max(0, reach - s.codexClaimed);
  const nextReq = B.CODEX_TIERS[s.codexClaimed] ?? null;
  const pctPerTier = Math.round(B.CODEX_TIER_BONUS * 100);
  const nextText =
    nextReq === null
      ? '모든 이정표 달성'
      : `다음 이정표 ${nextReq}점 (+${pctPerTier}%)`;

  const bar = `<div class="annals-bar codex-bar">
    <div class="annals-bar-info">
      <span>수집 <b>${count}/${total}</b>점</span>
      <span>화첩 배수 <b>${formatMultiplier(G.codexMult(s))}</b></span>
      <span class="annals-bar-hint">${nextText}</span>
    </div>
    <button class="annals-claim${claimable > 0 ? ' ready' : ''}" data-codex-claim ${claimable > 0 ? '' : 'disabled'}>${
      claimable > 0 ? `보상 받기 (+${claimable * pctPerTier}%)` : nextReq === null ? '수령 완료' : `${nextReq}점에 열림`
    }</button>
  </div>`;

  const groups = G.CODEX_CATEGORIES.map((cat) => {
    const items = G.CODEX_ENTRIES.filter((e) => e.category === cat.id);
    // 등선 전에는 선계 전용 기보 갈래를 스포일러 없이 접어 둔다
    if (cat.id === 'immortal' && !s.ascended) {
      return `<section class="codex-group">
        <div class="codex-group-head"><b>${cat.label}</b><span>0/${items.length}</span></div>
        <p class="codex-veiled">등선한 뒤 선계 기보 화첩이 열린다</p>
      </section>`;
    }
    const visible = items.filter((e) => !e.immortal || s.ascended);
    const got = visible.filter((e) => e.unlocked(s)).length;
    const cards = visible
      .map((entry) => {
        const open = entry.unlocked(s);
        if (open) {
          // 칸에는 줄인 그림을 놓는다. 화면이 미리 받아 두므로 보일 때 받게 미루지 않는다(미루면 굴릴 때마다 한 박자 늦게 떴다)
          const scene = entry.category === 'scene' ? ' scene' : '';
          return `<figure class="codex-card">
            <div class="codex-thumb${scene}"><img src="${assetUrl(thumbOf(entry.file))}" alt="${entry.name}" decoding="async" /></div>
            <figcaption class="codex-name">${entry.name}</figcaption>
          </figure>`;
        }
        return `<figure class="codex-card locked">
          <div class="codex-thumb locked" aria-hidden="true"><span>？</span></div>
          <figcaption class="codex-name">미수집</figcaption>
          <span class="codex-hint">${s.ascended && entry.sealedHint ? entry.sealedHint : entry.hint}</span>
        </figure>`;
      })
      .join('');
    return `<section class="codex-group">
      <div class="codex-group-head"><b>${cat.label}</b><span>${got}/${visible.length}</span></div>
      <div class="codex-grid">${cards}</div>
    </section>`;
  }).join('');

  return `${bar}<div class="codex-sections">${groups}</div>`;
}

/** 업적 · 칭호 탭 본문 */
export function achievementsViewHtml(s: G.GameState): string {
  const unlockedSet = new Set(s.achievements);
  const claimedSet = new Set(s.claimedAchievements);
  const unclaimed = G.unclaimedAchievementCount(s);
  const equipped = G.equippedTitle(s);
  const pct = Math.round(B.ACHIEVEMENT_BONUS * 100);
  // 등선한 뒤에는 적힌 조건대로 이룰 수 없는 업적. 어떻게 얻는지를 조건 뒤에 덧붙인다
  const sealed = new Set(s.ascended ? G.mortalLeftovers(s).map((item) => LEFTOVER_ACHIEVEMENT[item.kind]) : []);

  const bar = `<div class="annals-bar ach-bar">
    <div class="annals-bar-info">
      <span>달성 <b>${s.achievements.length}/${G.ACHIEVEMENTS.length}</b></span>
      <span>업적 배수 <b>${formatMultiplier(G.achievementMult(s))}</b></span>
      <span class="annals-bar-hint">장착 칭호 <b>${equipped ? equipped.title : '없음'}</b></span>
    </div>
    <button class="annals-claim${unclaimed > 0 ? ' ready' : ''}" data-ach-claim-all ${unclaimed > 0 ? '' : 'disabled'}>${
      unclaimed > 0 ? `모두 받기 (${unclaimed})` : '모두 수령'
    }</button>
  </div>`;

  const renderCards = (list: readonly G.AchievementDef[]) =>
    list
      .map((def) => {
        const unlocked = unlockedSet.has(def.id);
        const claimed = claimedSet.has(def.id);
        const isEq = s.title === def.id && unlocked;
        const cls = !unlocked ? 'locked' : !claimed ? 'ready' : isEq ? 'equipped' : 'done';
        let action = '<span class="ach-locked-tag">미달성</span>';
        if (unlocked && !claimed) {
          action = `<button class="ach-btn claim" data-ach-claim="${def.id}">수령 +${pct}%</button>`;
        } else if (unlocked) {
          action = `<button class="ach-btn equip${isEq ? ' on' : ''}" data-ach-equip="${isEq ? '' : def.id}">${isEq ? '장착 중' : '칭호 장착'}</button>`;
        }
        return `<div class="ach-card ${cls}">
          <span class="ach-seal" aria-hidden="true">${def.seal}</span>
          <div class="ach-body">
            <div class="ach-head"><b>${def.name}</b><span class="ach-title-tag" data-tier="${def.tier}">${def.title}</span></div>
            <p class="ach-desc">${def.desc}${!unlocked && sealed.has(def.id) ? `. 등선한 뒤에는 ${G.RECALL_HINT}` : ''}</p>
          </div>
          <div class="ach-act">${action}</div>
        </div>`;
      })
      .join('');

  const mortal = G.ACHIEVEMENTS.filter((a) => a.world === 'mortal');
  const immortal = G.ACHIEVEMENTS.filter((a) => a.world === 'immortal');
  const mortalGot = mortal.filter((a) => unlockedSet.has(a.id)).length;
  const immortalGot = immortal.filter((a) => unlockedSet.has(a.id)).length;

  const mortalSection = `<section class="ach-group" data-ach-world="mortal">
    <div class="codex-group-head"><b>무협편</b><span>${mortalGot}/${mortal.length}</span></div>
    <div class="ach-grid">${renderCards(mortal)}</div>
  </section>`;

  const immortalSection = s.ascended
    ? `<section class="ach-group" data-ach-world="immortal">
        <div class="codex-group-head"><b>선협편</b><span>${immortalGot}/${immortal.length}</span></div>
        <div class="ach-grid">${renderCards(immortal)}</div>
      </section>`
    : `<section class="ach-group" data-ach-world="immortal">
        <div class="codex-group-head"><b>선협편</b><span>0/${immortal.length}</span></div>
        <p class="codex-veiled">등선한 뒤 선계의 업적이 열린다</p>
      </section>`;

  return `${bar}<div class="ach-sections">${mortalSection}${immortalSection}</div>`;
}
