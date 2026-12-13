import * as B from '../core/balance';
import * as G from '../core/game';
import type { TitleTier } from '../core/achievements';
import type { CodexEntry } from '../core/codex';
import { workFile, GUARD_INDEX } from '../stage/atelier';
import { formOf, tigerFile } from '../stage/bond';
import { treasureFile } from '../stage/grotto';
import { thumbOf } from './thumbs';
import { afterword } from './people-stories';
import { lifePages } from './sect-life';

export const folioAsset = (file: string) => `${import.meta.env.BASE_URL}assets/${file}`;

export const grades: Record<TitleTier, string> = {
  wood: '목패', silver: '은패', crimson: '주홍금패', jade: '청옥패', imperial: '자금선패',
};

export function medal(seal: string, tier: TitleTier): string {
  return `<span class="folio-seal" aria-hidden="true" style="background-image:url('${folioAsset(`folio-${tier}.webp`)}')">${seal}</span>`;
}

export type FolioFilter = 'all' | 'got' | 'missing' | 'ready' | 'owned' | 'locked';

export function filters(choices: Partial<Record<FolioFilter, string>>, current: FolioFilter): string {
  return `<div class="folio-filter" role="group" aria-label="목록 필터">${Object.entries(choices).map(([id, name]) =>
    `<button data-folio-filter="${id}" aria-pressed="${current === id}">${name}</button>`).join('')}</div>`;
}

export interface Page {
  id: string;
  group: string;
  title: string;
  detail: string;
  art: string;
  fallback: string;
  wide: boolean;
  afterword?: number;
  life?: { scene: number; sound: number; festival: boolean };
}

const paintings = [
  ['봄날의 첫걸음', '꽃잎이 먼저 다리를 건너 산문으로 향했다.'],
  ['강물 위의 등불', '배를 띄운 그 자리에, 오늘 밤은 소원을 띄운다.'],
  ['단풍 아래 문파', '홀로 밟던 뜰에 이제는 수많은 발소리가 울린다.'],
  ['설산을 넘는 학', '흰 깃이 한 번 펴지자 눈 덮인 산들이 발아래로 물러섰다.'],
  ['별궁의 황룡', '하늘 끝 궁궐에 불이 켜지고, 별들 사이에서 황룡이 눈을 떴다.'],
];

export const souvenirs: Page[] = B.CODEX_TIERS.map((score, i) => ({
  id: `painting-${i + 1}`, group: `기념화 · ${score}점`,
  title: paintings[i][0], detail: paintings[i][1], wide: true,
  art: `folio-painting-${i + 1}.webp`, fallback: `folio-mini-${i + 1}.webp`,
}));

/** 해금 수는 기존 화첩 이정표를 따른다. 보상을 받기 전에도 그림을 열 수 있다. */
export function gallery(reach: number): string {
  const landscape = folioAsset(thumbOf('bg-1-dawn.jpg'));
  const prints = souvenirs.map((page, i) => i < reach
    ? `<button data-folio-view="${page.id}" aria-haspopup="dialog" aria-label="${page.group} · ${page.title}">
         <img src="${folioAsset(page.fallback)}" alt="" decoding="async"><span>${page.title}</span>
       </button>`
    : `<div class="folio-locked" style="background-image:url('${landscape}');background-position:${i * 25}% center">
         <img src="${folioAsset('folio-lock.webp')}" alt="잠김"><span>${B.CODEX_TIERS[i]}점</span>
       </div>`);
  return `<section class="folio-gallery">
    <div class="codex-group-head"><b>기념화</b><span>${reach}/${souvenirs.length}</span><small>${reach ? '그림을 눌러 감상' : '이정표마다 한 점씩 개방'}</small></div>
    <div class="folio-prints">${prints.join('')}</div>
  </section>`;
}

function fullArt(entry: CodexEntry, s: G.GameState) {
  if (entry.id === 'beast') return tigerFile(formOf(s.beast));
  if (entry.id === 'guard') return workFile(GUARD_INDEX);
  if (entry.id.startsWith('artifact-')) return workFile(Number(entry.id.slice(9)));
  if (entry.id.startsWith('relic-')) return treasureFile(Number(entry.id.slice(6)));
  return entry.file;
}

/** 감상창에는 현재 볼 수 있는 그림만 넣는다. 목록을 넘겨도 미수집 원화는 요청하지 않는다. */
export function pages(s: G.GameState, id: string): Page[] {
  if (id.startsWith('festival-')) return lifePages(G.totalDisciples(s), true);
  if (id.startsWith('sect-life-')) return lifePages(G.totalDisciples(s));
  if (id.startsWith('afterword-')) return G.ALBUM_FOES.filter(foe => s.duelMemories[foe] === 'won').map(afterword);
  if (id.startsWith('painting-')) return souvenirs.slice(0, G.codexReachableTier(s));
  return G.CODEX_CATEGORIES.flatMap(cat => G.CODEX_ENTRIES
    .filter(e => e.category === cat.id && (!e.immortal || s.ascended) && e.unlocked(s))
    .map(e => ({
      id: e.id, group: cat.label, title: e.name, detail: e.hint, art: fullArt(e, s),
      fallback: thumbOf(e.file), wide: e.category === 'scene',
    })));
}
