// 무대와 책갈피에서 쓰는 그림은 실제로 그릴 때만 요청한다.
const cache = new Map<string, HTMLImageElement>();
function requestImage(file: string): HTMLImageElement {
  let image = cache.get(file);
  if (!image) {
    image = new Image();
    image.src = `${import.meta.env.BASE_URL}assets/${file}`;
    cache.set(file, image);
  }
  return image;
}

/** 여러 겹을 함께 그리는 장면은 한 장이라도 실패하면 기존 삽화를 유지한다. */
export async function prepareScene(files: readonly string[]): Promise<boolean> {
  try {
    await Promise.all(files.map(file => requestImage(file).decode()));
    return true;
  } catch {
    return false;
  }
}

export function sceneImage(file: string, fallback?: string): HTMLImageElement | null {
  const image = requestImage(file);
  if (!image.complete) return null;
  if (image.naturalWidth) return image;
  return fallback ? sceneImage(fallback) : null;
}
