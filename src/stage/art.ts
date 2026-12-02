import meditate from '../../design-lab/assets/e/play/meditate.webp';
import stance from '../../design-lab/assets/e/play/stance.webp';
import attack from '../../design-lab/assets/e/play/attack.webp';
import hit from '../../design-lab/assets/e/play/hit.webp';
import yaksha from '../../design-lab/assets/e/play/yaksha.webp';
import terrace from '../../design-lab/assets/e/play/wide.webp';
import compactTerrace from '../../design-lab/assets/e/play/compact.webp';
import portrait from '../../design-lab/assets/e/hero-head.webp';
import dial from '../../design-lab/assets/e/clock.webp';

export { compactTerrace };

// 원래 그림의 식별자는 저장·복장·상대 선택에 그대로 쓰고, 무대와 서랍이 같은 원화를 가리키게 한다.
const gilded: Record<string, string> = {
  'hero-7-meditate.webp': meditate,
  'hero-7-stance.webp': stance,
  'hero-7-attack.webp': attack,
  'hero-7-hit.webp': hit,
  'foe-immortal-3-tough.webp': yaksha,
  'portrait-7.webp': portrait,
  'hud-dial.webp': dial,
  'bg-9.jpg': terrace,
};

export function assetUrl(file: string): string {
  return gilded[file] ?? `${import.meta.env.BASE_URL}assets/${file}`;
}
