/** 장면을 처음 펼칠 때 그리기 코드만 받는다. 기다리는 동안에도 책갈피의 조작은 그대로 둔다. */
export function scenePainter<T extends unknown[]>(load: () => Promise<(...args: T) => void>) {
  let paint: ((...args: T) => void) | undefined;
  let retryAt = 0;
  return (...args: T) => {
    if (paint) return paint(...args);
    if (performance.now() < retryAt) return;
    retryAt = Infinity;
    void load().then(draw => { paint = draw; }).catch(() => { retryAt = performance.now() + 15000; });
  };
}
