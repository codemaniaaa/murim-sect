import * as G from '../core/game';
import { masterFor } from '../stage/challengers';
import { sceneArtUrl } from '../stage/stage';
import { showOpponent } from './encounters';
import { afterword, LIVES, personName } from './people-stories';
import './people.css';

const worlds = ['강호', '선방'];
const rosters = worlds.map((_, index) => G.ALBUM_FOES.filter(foe => Number(G.immortalFoe(foe)) === index));

export const peopleTemplate = `
  <section class="people" data-id="people" aria-label="무림 인물첩">
    <div class="people-nav">
      ${worlds.map((name, index) => `<button data-world="${index}">${name} <span></span></button>`).join('')}
      <strong data-id="people-count"></strong>
    </div>
    <div class="person" data-id="person" tabindex="-1" aria-live="polite" aria-atomic="true">
      <div class="person-art"><img alt="" /></div>
      <div class="person-scroll">
        <small data-id="person-rank"></small>
        <div class="person-title">
          <h3 data-id="person-name"></h3><b data-id="person-stamp"></b>
          <strong data-id="person-best"></strong>
        </div>
        <p data-id="person-life"></p>
        <p data-id="person-after"></p>
        <button type="button" class="person-print" data-id="person-print" aria-haspopup="dialog" hidden>
          <img alt="" decoding="async" />
          <span><small>후일담 감상</small><b></b></span><i aria-hidden="true">›</i>
        </button>
      </div>
    </div>
    <div class="people-grid" role="group" aria-label="서열별 인물">
      ${G.ALBUM_FOES.map(foe => `<button data-person="${foe}" disabled>
        <img alt="" loading="lazy" hidden /><small>${G.foeRank(foe)}위</small><span>미대면</span><i hidden>격파</i>
      </button>`).join('')}
    </div>
  </section>`;

export function createPeople(find: (id: string) => HTMLElement, state: () => G.GameState, onPage: () => void) {
  const book = find('people');
  const detail = find('person');
  const art = detail.querySelector('img')!;
  const print = find('person-print');
  const preview = print.querySelector('img')!;
  preview.onerror = () => { preview.hidden = true; };
  const tabs = [...book.querySelectorAll<HTMLButtonElement>('[data-world]')];
  const cards = [...book.querySelectorAll<HTMLButtonElement>('[data-person]')];
  let world: number | undefined;
  let selected: number | undefined;
  let drawn = '';

  function reset(foe?: number) {
    selected = foe;
    world = foe === undefined ? undefined : Number(G.immortalFoe(foe));
    drawn = '';
  }

  function read(s: G.GameState) {
    const seen = G.ALBUM_FOES.filter(id => s.duelMemories[id]);
    world ??= Number(G.immortalFoe(seen.at(-1) ?? s.rank));
    const roster = rosters[world];
    if (selected === undefined || !s.duelMemories[selected]) {
      selected = roster.filter(id => s.duelMemories[id]).at(-1);
    }
    const key = `${world}|${selected}|${seen.map(id => `${id}:${s.duelMemories[id]}:${s.duelBests[id]}`).join()}`;
    if (drawn === key) return false;
    drawn = key;
    // CSS와 img가 배포 하위 경로에서도 같은 파일을 읽도록 문서 기준으로 한 번만 푼다.
    const cover = new URL(sceneArtUrl('album-cover.webp'), document.baseURI).href;
    book.style.setProperty('--album-cover', `url("${cover}")`);
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-pressed', String(world === i));
      tab.querySelector('span')!.textContent = `${rosters[i].filter(id => s.duelMemories[id]).length}/${rosters[i].length}`;
    });
    const wins = seen.filter(id => s.duelMemories[id] === 'won').length;
    find('people-count').textContent = `격파 ${wins}/${G.ALBUM_FOES.length}`;
    for (const card of cards) {
      const id = Number(card.dataset.person);
      const memory = s.duelMemories[id];
      card.hidden = !roster.includes(id);
      card.disabled = !memory;
      card.setAttribute('aria-pressed', String(selected === id));
      card.querySelector('span')!.textContent = memory ? personName(id) : '미대면';
      card.querySelector('i')!.hidden = memory !== 'won';
      const img = card.querySelector('img')!;
      img.hidden = !memory;
      if (!memory) {
        img.onerror = null;
        img.removeAttribute('src');
        delete img.dataset.file;
      } else if (!card.hidden) showOpponent(img, id);
    }

    const foe = selected;
    const won = foe !== undefined && s.duelMemories[foe] === 'won';
    detail.classList.toggle('won', won);
    const best = find('person-best');
    const stamp = find('person-stamp');
    stamp.hidden = foe === undefined;
    best.hidden = !won;
    // 지금 고른 한 명의 작은 그림만 받는다. 큰 그림은 감상창에서 요청한다.
    print.hidden = !won;
    if (won) {
      const page = afterword(foe);
      if (print.dataset.folioView !== page.id) {
        print.dataset.folioView = page.id;
        print.querySelector('b')!.textContent = page.title;
        preview.hidden = false;
        preview.src = sceneArtUrl(page.fallback);
      }
    } else {
      delete print.dataset.folioView;
      print.querySelector('b')!.textContent = '';
      preview.removeAttribute('src');
    }
    if (foe === undefined) {
      stamp.textContent = best.textContent = '';
      art.hidden = false;
      art.onerror = () => { art.hidden = true; };
      delete art.dataset.file;
      art.className = 'cover';
      art.src = cover;
      find('person-rank').textContent = worlds[world];
      find('person-name').textContent = '무림 인물첩';
      find('person-life').textContent = `${worlds[world]} ${G.foeRank(roster[0])}위 상대와 정규 비무를 시작하면 첫 초상과 이야기가 펼쳐집니다.`;
      find('person-after').textContent = '승리하면 후일담 삽화가 열리고 최단 격파 시간이 기록됩니다.';
    } else {
      art.classList.remove('cover');
      art.hidden = false;
      showOpponent(art, foe);
      const name = personName(foe);
      const master = masterFor(foe);
      const title = master ? `${master.realm} · ${G.foeTitle(foe)}` : world ? '진선' : '천하오절';
      find('person-rank').textContent = `${worlds[world]} ${G.foeRank(foe)}위 · ${title}`;
      find('person-name').textContent = name;
      stamp.textContent = won ? '격파' : '대면';
      find('person-life').textContent = LIVES[name][0];
      find('person-after').textContent = won ? LIVES[name][1] : '정규 비무에서 이기면 후일담과 삽화가 열립니다.';
      const seconds = s.duelBests[foe];
      best.textContent = !won ? '' : !seconds ? '격파 시간 미기록'
        : `최단 격파 ${seconds < 0.05 ? '0.1초 미만' : seconds.toFixed(1) + '초'}`;
    }
    return true;
  }

  function turn(focusDetail: boolean) {
    read(state());
    onPage();
    if (focusDetail) {
      detail.focus({ preventScroll: true });
      detail.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  }
  tabs.forEach((tab, i) => tab.addEventListener('click', () => {
    if (world === i) return;
    world = i;
    selected = undefined;
    turn(false);
  }));
  for (const card of cards) card.addEventListener('click', () => {
    selected = Number(card.dataset.person);
    turn(true);
  });

  return { read, reset };
}
