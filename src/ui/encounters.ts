import * as G from '../core/game';
import { arenaFor } from '../stage/arena';
import { masterFor } from '../stage/challengers';
import { foeLook, originalFoe, sceneArtUrl } from '../stage/stage';
import { FOE_FACES } from '../stage/hud';
import { prefersCalm } from '../timing';
import './encounters.css';

// 대면과 첫 승리에서 한 마디씩 이어진다. 이름과 서열은 비무와 같은 표를 읽는다.
export const VOICES: Record<string, [string, string]> = {
  도왕: ['그 발놀림, 누가 가르쳤나?', '산길이 자네 스승이었군.'],
  창성: ['내 그림자에 발이 닿겠느냐?', '허, 벌써 내 뒤에 섰구나.'],
  권황: ['한 호흡에 몇 수나 두는가?', '한 수면 족했군.'],
  마존: ['네가 떠나면 산문은 누가 지키지?', '산 아래에 등불이 저리 많았나.'],
  검신: ['천하제일이 되면 누구와 겨룰 텐가?', '그 첫 제자, 나도 만나 보고 싶군.'],
  '태고 야차': ['저 문 너머까지 네 이름이 들릴까?', '들리는구나. 장문인을 부르는 소리가.'],
};

/** 같은 모습의 선방 맞수라도 마지막 서열에서만 태고 야차의 원화를 쓴다. */
export function rivalPortrait(foe: number): string | undefined {
  const arena = arenaFor(foe);
  return arena && `rival-${arena.id}.webp`;
}

/** 비무첩과 무대, 연대기의 공통 초상. 원화를 못 받으면 기존 전신으로 돌아간다. */
export function showOpponent(img: HTMLImageElement, foe: number, small = false): void {
  const portrait = small ? undefined : rivalPortrait(foe);
  const master = small ? undefined : masterFor(foe);
  const figure = foeLook(foe).info.file;
  const file = portrait ?? master?.portrait ?? figure;
  if (img.dataset.file === file) return;
  img.dataset.file = file;
  img.classList.toggle('rival-portrait', !!portrait);
  img.classList.toggle('master-portrait', !!master);
  const paint = (src: string) => {
    const face = FOE_FACES[src];
    if (face) {
      img.style.setProperty('--face-x', `${-face[0] * 100}%`);
      img.style.setProperty('--face-y', `${-face[1] * 100}%`);
      img.style.setProperty('--face-size', String(face[2]));
    }
    img.src = sceneArtUrl(src);
  };
  const fallback = originalFoe(foe).info.file;
  // 큰 초상이 없을 때도 고유한 얼굴을 먼저 쓰고, 전신화마저 없으면 같은 체형으로 돌아간다.
  const plain = figure !== fallback ? () => {
    img.onerror = null;
    paint(fallback);
  } : null;
  img.onerror = file !== figure ? () => {
    img.onerror = plain;
    img.classList.remove('rival-portrait', 'master-portrait');
    paint(figure);
  } : plain;
  paint(file);
}

export const encounterStrip = `
  <div class="encounter" data-id="encounter" role="status" aria-atomic="true" hidden>
    <img alt="" />
    <div><b></b><small></small><p hidden></p><p></p></div>
  </div>`;

export const encounterBook = `
  <section class="sect-book" data-id="encounter-book" aria-label="맞수의 한마디" hidden>
    <div class="story-rail">
      <b>맞수의 한마디</b>
      ${G.STORY_FOES.map((foe) => `<button data-foe="${foe}" hidden>${G.foeTitle(foe)}</button>`).join('')}
    </div>
    <div class="story-page" aria-live="polite" aria-atomic="true">
      <div class="encounter-art"><img alt="" /></div>
      <div class="story-copy"><small></small><p></p><b></b></div>
    </div>
  </section>`;

export function createEncounters(find: (id: string) => HTMLElement, getState: () => G.GameState) {
  const strip = find('encounter');
  const book = find('encounter-book');
  const pages = [...book.querySelectorAll<HTMLButtonElement>('[data-foe]')];
  let selected: number | undefined;
  let drawn = '';
  let until = 0;
  let opening: { foe: number; at: number } | null = null;

  function read(s: G.GameState) {
    const known = G.STORY_FOES.filter((foe) => s.duelMemories[foe]);
    const foe = selected !== undefined && known.includes(selected) ? selected : known.at(-1);
    book.hidden = foe === undefined;
    if (foe === undefined) return;
    const key = `${foe}|${known.map((id) => `${id}${s.duelMemories[id]}`).join()}`;
    if (drawn === key) return;
    drawn = key;
    for (const page of pages) {
      const id = Number(page.dataset.foe);
      page.hidden = !known.includes(id);
      page.setAttribute('aria-pressed', String(foe === id));
    }
    const [question, answer] = VOICES[G.foeTitle(foe)];
    const won = s.duelMemories[foe] === 'won';
    showOpponent(book.querySelector('img')!, foe);
    book.querySelector('small')!.textContent = `${G.foeName(foe)} · ${won ? '첫 승리' : '첫 대면'}`;
    book.querySelector('p')!.textContent = `“${question}”`;
    book.querySelector('.story-copy b')!.textContent = won ? `“${answer}”` : '이기면 다음 말을 듣는다';
  }
  for (const page of pages) page.addEventListener('click', () => {
    selected = Number(page.dataset.foe);
    read(getState());
  });

  function hide() {
    strip.hidden = true;
    until = 0;
    opening = null;
  }

  return {
    read,
    reset() {
      hide();
      selected = undefined;
      drawn = '';
    },
    event(e: G.GameEvent) {
      if (e.type === 'rebirth' || e.type === 'ascend' || e.type === 'tribulation') return hide();
      if (e.type === 'tourStart' || (e.type === 'duelStart' && !e.firstMeeting && !e.repeat)) return hide();
      if (!(e.type === 'duelStart' && e.firstMeeting) && !(e.type === 'duelEnd' && e.firstVictory)) return;
      const won = e.type === 'duelEnd';
      const title = G.foeTitle(e.foe);
      const now = performance.now();
      const quick = won && opening?.foe === e.foe && now - opening.at < 1500;
      opening = won ? null : { foe: e.foe, at: now };
      showOpponent(strip.querySelector('img')!, e.foe);
      strip.querySelector('b')!.textContent = title;
      strip.querySelector('small')!.textContent = `${G.immortalFoe(e.foe) ? '선방' : '천하오절'} ${G.foeRank(e.foe)}위 · ${won ? '첫 승리' : '첫 대면'}`;
      // 절초로 바로 끝나도 첫 마디를 읽을 수 있다.
      const [first, line] = strip.querySelectorAll('p');
      first.hidden = !quick;
      first.textContent = quick ? `“${VOICES[title][0]}”` : '';
      line.textContent = `“${VOICES[title][won ? 1 : 0]}”`;
      strip.classList.toggle('victory', won);
      strip.classList.toggle('celestial', G.immortalFoe(e.foe));
      strip.hidden = false;
      if (!prefersCalm() && !quick) strip.animate?.([
        { opacity: 0, clipPath: 'inset(0 100% 0 0)' },
        { opacity: 1, clipPath: 'inset(0 0 0 0)' },
      ], { duration: 320, easing: 'cubic-bezier(.18,.72,.25,1)' });
      until = now + (won ? 3100 : 4000);
    },
    update(now: number) {
      if (until && (now >= until || !find('return').hidden)) hide();
    },
  };
}
