import * as B from '../core/balance';
import * as G from '../core/game';
import { formatNumber, formatRate } from '../core/format';
import sprites from '../stage/sprites.json';
import { incenseLedger } from './sect-progress';

const labels = [B.BEAST_NAME, '분신', '분파'];
/** 한 번의 폐관 중 여러 분파가 서도 먼저 온 편지를 다시 읽을 수 있다. */
const branchLetters = [
  '강을 건너온 첫 향에 물안개 냄새가 났다. “이곳에도 본산과 같은 현판을 달았습니다.”',
  '“바람이 거세 향불이 자꾸 꺼집니다.” 편지 끝에 누군가 바람막이 담을 그려 두었다.',
  '대숲에 들어선 도장에서 대나무 잎 한 장이 왔다. 잎맥을 따라 첫 문도들의 이름이 빼곡했다.',
  '“해가 산 너머로 뜨기 전에 마당을 쓸었습니다.” 먹이 마르기도 전에 빗자루 자국이 겹쳤다.',
  '찻잎에 싸인 향 한 묶음이 도착했다. 소하는 잔을 두 개 놓고 그중 하나를 비워 두었다.',
  '“첫눈 위에서 보법을 익혔습니다.” 동봉한 종이에는 열 사람의 발자국이 한 줄로 이어졌다.',
  '모랫바람에 봉인이 닳았다. “낙타 방울이 멎으면 이곳에서도 본산의 저녁 종이 들립니다.”',
  '밀물에 잠기는 돌계단 끝에 산문을 세웠다. 물때를 적은 종이 뒷면에는 수련 시간이 적혀 있었다.',
  '“얼음이 두꺼워져 호수 한가운데서도 수련합니다.” 향을 싼 천에 서리가 얇게 남아 있었다.',
  '열 번째 향로에 불이 들었다. 소하가 처음 산문 밖에 섰던 날을 적은 낡은 수기가 함께 왔다.',
];
export const immortalLetter = `
  <section class="tribute" aria-label="하계 문파">
    <div class="tribute-head"><b>하계 문파</b><strong data-id="tribute-total"></strong></div>
    <div class="tribute-calc"><span data-id="tribute-source"></span><span data-id="tribute-gain"></span></div>
    <div class="tribute-goal" data-id="tribute-goal">
      <span data-id="tribute-price"></span>
      <div class="meter small" aria-hidden="true"><div class="meter-fill" data-id="tribute-fill"></div></div>
    </div>
    <div class="letter" data-id="letter" hidden>
      <div class="letter-land"><img data-id="letter-art" alt="" /></div>
      <div class="letter-copy">
        <b data-id="letter-title"></b>
        <select data-id="branch-letters" aria-label="읽을 분파 서신" hidden></select>
        <span data-id="letter-line"></span>
      </div>
      <div class="letter-tabs" data-id="letter-tabs" role="group" aria-label="하계 소식">
        ${labels.map((name, i) => `<button data-letter="${i}" aria-pressed="false">${name}</button>`).join('')}
      </div>
    </div>
  </section>
  <button class="artifact-fold" data-id="artifact-fold" hidden></button>`;

/** 진행에 따라 열리는 세 장의 짧은 소식. 옛 저장에서 분신의 과거 영입 인원은 짐작하지 않는다. */
export function letters(s: G.GameState, requested = -1) {
  const index = requested >= 0 && requested < s.branches ? requested : s.branches - 1;
  const branch = B.BRANCHES[index];
  return [
    G.beastUnlocked(s) && {
      art: sprites.beast.sit.file, title: `원영 · ${B.BEAST_NAME}의 첫 동행`,
      line: '구름 위에 발자국이 두 줄로 늘었다. 흰 범이 내 걸음에 맞춰 속도를 늦췄다.',
    },
    G.avatarUnlocked(s) && s.avatarRecruits > 0 && {
      art: 'tier-1.webp', title: `분신의 영입 기록 · ${formatNumber(s.avatarRecruits)}명`,
      line: '“오늘은 장문인께서 직접 새 제자를 맞으셨습니다.” 소하의 편지에 내 얼굴을 한 분신이 그려져 있다.',
    },
    G.branchUnlocked(s) && branch && {
      art: sprites.gates[index].file, title: `${branch.name}의 첫 향화`,
      line: branchLetters[index],
    },
  ];
}

type Find = (id: string) => HTMLElement;
export function createImmortalLetter(find: Find, state: () => G.GameState,
  write: (node: HTMLElement, text: string) => void, meter: (node: HTMLElement, ratio: number) => void) {
  const buttons = [...find('letter-tabs').querySelectorAll<HTMLButtonElement>('[data-letter]')];
  const fold = find('artifact-fold');
  const archive = find('branch-letters') as HTMLSelectElement;
  let branch = -1;
  let selected = -1;
  let expanded = false;
  let stamp = '';
  function update(s: G.GameState) {
    const ledger = incenseLedger(s);
    write(find('tribute-total'), `초당 향화 +${formatRate(ledger.total)}`);
    write(find('tribute-source'), ledger.source);
    write(find('tribute-gain'), ledger.gain);
    find('tribute-goal').hidden = !ledger.goal;
    if (ledger.goal) {
      write(find('tribute-price'), ledger.goal);
      meter(find('tribute-fill'), ledger.ratio);
    }
    const done = s.artifactRefines === B.ARTIFACTS.length && s.artifacts === B.ARTIFACTS.length;
    fold.hidden = !done;
    if (done) {
      const label = G.sealed(s, 'artifact') ? '금제 적용 중' : '연마 완료';
      write(fold, `법보 ${s.artifacts}점 · ${label}　${expanded ? '접기 ▴' : '효과 보기 ▾'}`);
      fold.setAttribute('aria-expanded', String(expanded));
    }
    find('artifact-entry').hidden = done && !expanded;
    find('artifact-refine-entry').hidden = !G.artifactRefineUnlocked(s) || (done && !expanded);

    const key = `${s.beast > 0}|${formatNumber(s.avatarRecruits)}|${s.branches}|${selected}|${branch}`;
    if (key === stamp) return;
    stamp = key;
    const pages = letters(s, branch);
    const index = pages[selected] ? selected : pages[2] ? 2 : pages[1] ? 1 : 0;
    const page = pages[index];
    find('letter').hidden = !page;
    if (!page) return;
    const image = find('letter-art') as HTMLImageElement;
    if (image.dataset.file !== page.art) {
      image.dataset.file = page.art;
      image.src = `${import.meta.env.BASE_URL}assets/${page.art}`;
      find('letter').style.backgroundImage = `url("${import.meta.env.BASE_URL}assets/thumb-bg-2.webp")`;
    }
    write(find('letter-title'), page.title);
    write(find('letter-line'), page.line);
    const choosing = index === 2 && s.branches > 1;
    find('letter-title').hidden = choosing;
    archive.hidden = !choosing;
    if (choosing) {
      if (archive.length !== s.branches) {
        archive.replaceChildren(...B.BRANCHES.slice(0, s.branches).map(({ name }, i) => new Option(`${name} 서신`, String(i))));
      }
      archive.selectedIndex = branch >= 0 && branch < s.branches ? branch : s.branches - 1;
    }
    find('letter-tabs').hidden = pages.filter(Boolean).length <= 1;
    buttons.forEach((b, i) => {
      b.hidden = !pages[i];
      b.setAttribute('aria-pressed', String(i === index));
    });
  }
  archive.addEventListener('change', () => {
    branch = archive.selectedIndex;
    selected = 2;
    update(state());
  });
  buttons.forEach((b, i) => b.addEventListener('click', () => {
    selected = i;
    update(state());
  }));
  fold.addEventListener('click', () => {
    expanded = !expanded;
    update(state());
  });
  return {
    update,
    newest() { selected = branch = -1; },
    reset() { selected = branch = -1; expanded = false; stamp = ''; },
  };
}
