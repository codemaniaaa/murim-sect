/** 낮의 마당과 비, 밤을 잇는다. 시간은 기존 누적 수련 시간(초)을 쓴다. */
export const yardHours = [
  { id: 'dawn', label: '새벽', title: '새벽 안개', sound: 17 },
  { id: 'noon', label: '한낮', title: '한낮의 햇살', sound: 10 },
  { id: 'rain', label: '비', title: '산중의 비', sound: 2 },
  { id: 'dusk', label: '노을', title: '저녁노을', sound: 23 },
  { id: 'night', label: '밤', title: '등불 켜진 밤', sound: 4 },
] as const;
export type YardHour = typeof yardHours[number];
export type YardLight = YardHour['id'];
export const secondsPerView = 24;

export function yardHourAt(seconds: number): YardHour {
  return yardHours[Math.floor(seconds / secondsPerView) % yardHours.length];
}

// 봄과 겨울은 원래 해 뜰 무렵, 여름은 한낮, 가을은 노을이 그려진 원화다.
export const yardOriginals: Record<string, YardLight> = {
  'yard-spring.webp': 'dawn', 'yard-summer.webp': 'noon',
  'yard-autumn.webp': 'dusk', 'yard-winter.webp': 'dawn',
};

export function yardFile(landscape: string, light: YardLight) {
  return yardOriginals[landscape] === light ? landscape : landscape.replace('.webp', `-${light}.webp`);
}

export interface YardView {
  hour: YardHour;
  file: string;
  image: HTMLImageElement;
}
export interface YardBlend {
  current: YardView;
  previous?: YardView;
  mix: number;
}

/** 아직 도착하지 않은 그림을 기다리는 동안 이전 마당을 유지한다.
 * 산문을 나갈 때 전용 원화 참조를 놓는다. 닫힌 뒤 그림이 도착해도 화면을 바꾸지 않는다. */
export function createYardSky() {
  let pending: YardView | undefined;
  let current: YardView | undefined;
  let previous: YardView | undefined;
  let start = 0;
  let duration = 0;

  function view(landscape: string, hour: YardHour, now: number, automatic: boolean, calm: boolean): YardBlend {
    const file = yardFile(landscape, hour.id);
    if (pending?.file !== file) {
      const image = new Image();
      image.src = `${import.meta.env.BASE_URL}assets/${file}`;
      pending = { file, image, hour };
    }
    if (pending.image.complete && !pending.image.naturalWidth && file !== landscape) {
      // 요청했던 시각의 조명과 날씨를 원래 계절 그림에 적용한다.
      const fallback = `${import.meta.env.BASE_URL}assets/${landscape}`;
      if (pending.image.getAttribute('src') !== fallback) pending.image.src = fallback;
    }
    if (!current || (pending !== current && pending.image.complete)) {
      if (!previous || now - start >= duration / 2) previous = current;
      current = pending;
      start = now;
      duration = automatic ? 3000 : 950;
    }
    const t = previous && !calm ? Math.min(1, (now - start) / duration) : 1;
    if (t >= 1) previous = undefined;
    return { current, previous, mix: t*t*(3-2*t) };
  }

  function clear() { pending = current = previous = undefined; }
  return { view, clear };
}
