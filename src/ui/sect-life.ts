import type { Page } from './folio';
import type { ElementById } from './scene-window';
import { festivals } from '../stage/festival';

const days = [{ at: 1, name: '소하의 첫날' }, { at: 5, name: '동문과 함께' }, ...festivals];
// 각 날에 그림 세 장. 마지막 열은 감상창 환경음 번호다.
const scenes = [
  ['새벽 수련', '소하는 해가 뜨기도 전에 마당에 나왔다. 발을 옮길 때마다 꽃잎이 한 장씩 따라왔다.', 17],
  ['밥 한 그릇', '밥을 한술 크게 떴다. 산 아래 집에서 먹던 밥과 꼭 같은 냄새가 났다.', 1],
  ['처마 밑 첫 벗', '소하가 옆으로 비켜 주자 마루에 조그만 발자국이 찍혔다. 둘은 한참 비를 구경했다.', 2],
  ['나란한 발소리', '뒤에서 한 박자 늦게 발 구르는 소리가 났다. 소하는 다음 걸음을 조금 늦췄다.', 5],
  ['한 솥 가득', '“누가 밥을 이렇게 많이 지었어?” 그 말을 한 소하가 제일 먼저 두 그릇을 비웠다.', 1],
  ['빗속의 낮잠', '“비 그치면 일어날 거야?” 소하가 무릎을 내려다보았다. “얘가 깨면.”', 2],
  ['매화등', '백 번째 제자가 그린 매화였다. 소하는 그 등을 산문에서 제일 잘 보이는 자리에 달았다.', 23],
  ['산문의 밤', '맨 끝의 등까지 불이 들어오자 산 아래서도 북소리가 들려왔다.', 24],
  ['물길 따라', '다들 소원을 빌었다. 소하의 연등은 돌에 걸린 막내의 등을 톡 밀고 함께 흘러갔다.', 25],
  ['긴 잔칫상', '상을 잇고 또 이었다. 마지막 상은 첫날 소하가 혼자 밥을 먹던 그 마루에 닿았다.', 26],
  ['처음 그 자리', '“한 솥이면 다 먹던 때가 있었지.” 다섯이 잔을 들자, 상 밑에서 한 녀석이 더 고개를 들었다.', 27],
  ['쌍봉의 불꽃', '첫 불꽃에 오백 명이 한꺼번에 탄성을 터뜨렸다. 소하는 뒤를 돌아 그 얼굴들을 보았다.', 28],
] as const;

const pictures: Page[] = scenes.map(([title, detail, sound], i) => {
  const festival = i >= 6;
  const series = festival ? 'festival' : 'sect-life';
  const scene = i % 6 + 1;
  const id = `${series}-${scene}`;
  return {
    id, group: `문파의 하루 · ${days[Math.floor(i / 3)].name}`, title, detail, wide: true,
    art: `${id}.webp`, fallback: `${series}-mini-${scene}.webp`, life: { scene, sound, festival },
  };
});

function dayCount(count: number) {
  const next = days.findIndex(day => day.at > count);
  return next < 0 ? days.length : next;
}

export function lifePages(count: number, festival = false) {
  const start = festival ? 6 : 0;
  return pictures.slice(start, Math.min(start + 6, dayCount(count) * 3));
}

export const lifeGallery = `
  <section class="sect-life" data-id="life-gallery" aria-label="문파의 하루" hidden>
    <header><b>문파의 하루</b><span data-id="life-hint"></span></header>
    <div class="life-volumes" data-id="life-volumes" role="group" aria-label="그림 모음" hidden>
      <button type="button" data-id="life-daily">제자들의 일상</button>
      <button type="button" data-id="life-festival">축제와 연회</button>
    </div>
    ${days.map(({ name }, i) => `<div class="life-row" data-id="life-day-${i}" role="group" aria-label="${name}" hidden>
      <strong>${name}</strong>
      ${pictures.slice(i * 3, i * 3 + 3).map(p => `<button data-folio-view="${p.id}" aria-haspopup="dialog">
        <img alt="" decoding="async"><span>${p.title}</span></button>`).join('')}
    </div>`).join('')}
  </section>`;

/** 열려 있는 감상창은 처음 펼친 순서를 지키고, 뒤쪽 목록에만 새 그림을 건다. */
export function createSectLife($: ElementById, asset: (file: string) => string, turn: () => void) {
  const gallery = $('life-gallery');
  const link = $('life-read');
  const rows = days.map((_, i) => $(`life-day-${i}`));
  let shown = -1;
  let festival = false;
  function select(next: boolean) {
    festival = next;
    gallery.classList.toggle('celebrating', festival);
    $('life-daily').setAttribute('aria-pressed', String(!festival));
    $('life-festival').setAttribute('aria-pressed', String(festival));
    rows.forEach((row, i) => {
      row.hidden = i >= shown || (i >= 2) !== festival;
      row.querySelectorAll('img').forEach((img, j) => {
        if (i >= shown) img.removeAttribute('src');
        else if (!row.hidden && !img.hasAttribute('src')) img.src = asset(pictures[i * 3 + j].fallback);
      });
    });
  }
  for (const [button, next] of [[$('life-daily'), false], [$('life-festival'), true]] as const) {
    button.addEventListener('click', () => {
      if (shown <= 2 || festival === next) return;
      select(next);
      turn();
    });
  }
  return {
    link(count: number) {
      const day = days[dayCount(count) - 1]?.name;
      if (link.hidden !== !day) link.hidden = !day;
      if (!day) return;
      if ($('life-day-name').textContent !== day) $('life-day-name').textContent = day;
    },
    read(count: number) {
      const available = dayCount(count);
      if (available === shown) return;
      const firstOpen = shown < 0;
      shown = available;
      gallery.hidden = !shown;
      $('life-volumes').hidden = shown <= 2;
      const next = days[shown];
      $('life-hint').textContent = next ? `제자 ${next.at}명부터 ${next.name}` : '그림을 눌러 감상';
      select(shown > 2 && (firstOpen || festival));
    },
    close() { shown = -1; },
    focus() {
      if (festival !== (shown > 2)) select(shown > 2);
      const first = rows[shown - 1]?.querySelector('button');
      if (!first) return;
      first.focus({ preventScroll: true });
      // 목록이 한 화면에 들어오면 첫날부터, 큰 글씨로 길어지면 새로 열린 날의 첫 그림부터 본다.
      const space = Math.min($('annals-body').clientHeight, window.innerHeight);
      const target = gallery.offsetHeight <= space ? gallery : first;
      target.scrollIntoView({ block: 'center', behavior: 'instant' });
    },
  };
}
