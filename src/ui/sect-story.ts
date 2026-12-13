import type { GameEvent, GameState } from '../core/game';
import { CHAPTERS, chapterCount, chapterFact } from './sect-journey';

type Find = (id: string) => HTMLElement;

/** 표지와 입문 때는 이 장면들의 그림을 요청하지 않는다. */
function paint(node: HTMLElement, chapter: number) {
  const page = CHAPTERS[chapter];
  node.dataset.chapter = String(chapter);
  // 상대 주소를 CSS 변수에 그대로 넣으면 배포판에서 스타일시트가 든 assets/를 두 번 찾는다.
  const folder = new URL(`${import.meta.env.BASE_URL}assets/`, document.baseURI);
  node.style.setProperty('--story-land', `url("${new URL(page.art, folder)}")`);
  node.style.setProperty('--story-person', `url("${new URL('pupil-1.webp', folder)}")`);
}

export const storyNote = `
  <aside class="sect-voice" data-id="sect-voice" hidden>
    <div class="sect-portrait" aria-hidden="true"></div>
    <button data-id="voice-open" class="voice-open">
      <small data-id="voice-speaker"></small>
      <strong data-id="voice-quote"></strong>
      <span data-id="voice-detail"></span>
    </button>
    <button class="voice-close" data-id="voice-close" aria-label="소하의 이야기 닫기">×</button>
  </aside>`;

export const storyBook = `
  <section class="sect-book" data-id="sect-book" aria-label="첫 제자의 수기" hidden>
    <div class="story-rail" data-id="story-rail">
      <b>소하의 수기</b>
      ${CHAPTERS.map((p, i) => `<button type="button" data-page="${i}" hidden>${p.title}</button>`).join('')}
    </div>
    <div class="story-page" data-id="story-page" aria-live="polite" aria-atomic="true">
      <div class="sect-portrait" aria-hidden="true"></div>
      <div class="story-copy">
        <b data-id="story-quote"></b>
        <p data-id="story-scene"></p>
        <small data-id="story-fact"></small>
      </div>
    </div>
  </section>`;

/** 첫 두 장은 본문에서 잠깐 읽고, 셋째 장은 원래의 환골탈태 장면에서 읽는다. 지난 장은 연대기에만 둔다. */
export function createSectStory(find: Find, getState: () => GameState, openBook: (from: HTMLElement) => void) {
  const note = find('sect-voice');
  const book = find('sect-book');
  const pages = [...find('story-rail').querySelectorAll<HTMLButtonElement>('[data-page]')];
  const stage = find('stage-wrap');
  let until = 0;
  let pausedAt: number | null = null;
  let selected: number | null = null;
  let drawn = '';

  function hide() {
    if (note.contains(document.activeElement)) {
      const focus = note.classList.contains('below-stage') ? find('breath') : stage;
      focus.focus({ preventScroll: true });
    }
    note.hidden = true;
    pausedAt = null;
    until = 0;
  }

  function read(s: GameState) {
    const count = chapterCount(s);
    book.hidden = !count;
    if (!count) return;
    const index = Math.min(selected ?? count - 1, count - 1);
    const fact = chapterFact(s, index);
    const key = `${count}|${index}|${fact}`;
    if (drawn === key) return;
    drawn = key;
    pages.forEach((button, i) => {
      button.hidden = i >= count;
      button.setAttribute('aria-pressed', String(i === index));
    });
    const page = CHAPTERS[index];
    paint(find('story-page'), index);
    find('story-quote').textContent = `“${page.quote}”`;
    find('story-scene').textContent = page.scene;
    find('story-fact').textContent = fact;
  }

  function show(chapter: number) {
    const page = CHAPTERS[chapter];
    selected = null;
    paint(note, chapter);
    find('voice-speaker').textContent = `${page.speaker} · ${page.title}`;
    find('voice-quote').textContent = `“${page.quote}”`;
    find('voice-detail').textContent = chapter === 0 ? '수기 읽기 ›' : `${chapterFact(getState(), chapter)} ›`;
    // 무대를 지나 아래로 내려왔으면 조작 뒤에 두고, 읽는 도중 화면이 밀리지 않게 스스로 걷지 않는다.
    const box = stage.getBoundingClientRect();
    const below = box.bottom < box.height / 2 || box.top > window.innerHeight || box.width < 550;
    note.classList.toggle('below-stage', below);
    if (below) find('breath').parentElement!.after(note);
    else stage.append(note);
    until = below ? 0 : performance.now() + 12000;
    pausedAt = null;
    note.hidden = false;
  }

  function open(button: HTMLElement, index: number) {
    selected = index;
    openBook(button);
    pages[index].focus({ preventScroll: true });
    book.scrollIntoView({ block: 'nearest' });
  }
  find('voice-close').addEventListener('click', hide);
  find('voice-open').addEventListener('click', () => open(find('voice-open'), Number(note.dataset.chapter)));
  find('sect-read').addEventListener('click', () => open(find('sect-read'), chapterCount(getState()) - 1));
  pages.forEach((button, i) => button.addEventListener('click', () => {
    selected = i;
    read(getState());
  }));

  return {
    read,
    reset() {
      hide();
      selected = null;
      drawn = '';
    },
    event(e: GameEvent) {
      const s = getState();
      if (e.type === 'duelEnd' && e.won && !e.repeat && e.foe === 0 && !s.rebirths && !s.ascended) show(0);
      else if (e.type === 'unlock' && e.what === 'sect') show(1);
      else if (e.type === 'rebirth' || e.type === 'ascend') {
        selected = null;
        hide();
      } else if (e.type === 'duelStart' && note.dataset.chapter === '0') hide();
    },
    update(now: number, scrollVisible: boolean) {
      if (note.hidden && pausedAt === null) return;
      if (!find('return').hidden) return hide();
      // 조작 줄 아래에 놓인 대사는 족자와 겹치지 않는다. 무대 위의 대사만 읽던 시간을 보존한다.
      if (until && scrollVisible && !note.matches(':focus-within')) {
        pausedAt ??= now;
        note.hidden = true;
        return;
      }
      if (pausedAt !== null) {
        until += now - pausedAt;
        pausedAt = null;
        note.hidden = false;
      }
      if (until && now > until && !note.closest('[inert]') && !note.matches(':focus-within, :hover')) hide();
    },
  };
}
