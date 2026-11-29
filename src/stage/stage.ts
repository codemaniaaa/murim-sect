/**
 * 무대. 배경과 주인공, 비무 상대는 그림으로, 그 밖의 것은 도형과 효과로 그린다.
 * 코어의 상태를 읽기만 한다. 여기의 난수와 시간은 연출에만 쓰이고 게임 결과에 닿지 않는다.
 * 그림을 아직 읽지 못했거나 읽지 못하는 환경에서는 도형만으로 그린다.
 */
import * as B from '../core/balance';
import type { FoeKind } from '../core/balance';
import * as G from '../core/game';
import sprites from './sprites.json';

const HEIGHT = 320;
/** 인물의 발이 닿는 높이. 무대 높이에 대한 비율 */
const GROUND_RATIO = 0.88;
/** 원본 그림의 한 픽셀이 화면에서 차지하는 크기. 선 자세가 165픽셀쯤 되게 맞춘다 */
const UNIT = 165 / sprites.hero.stance.sourceHeight;
/** 앉은 자세는 원본이 선 자세보다 크게 그려져 있다. 머리 크기가 선 자세와 비슷해지게 줄여 그린다 */
const MEDITATE_SCALE = 0.68;

/** 무대 위의 작은 글자와 붓글씨. 화면의 글꼴과 맞춘다 */
const LABEL_FONT = '"Gowun Dodum", system-ui, sans-serif';
const BRUSH_FONT = '"East Sea Dokdo", "Song Myung", "Nanum Myeongjo", serif';

const PAPER = '#f2ede0';
const INK = '#26231f';
const INK_SOFT = 'rgba(38, 35, 31, 0.45)';
const INK_FAINT = 'rgba(38, 35, 31, 0.12)';
const WARN = '#a8432f';

/** 경지별 기운의 색 */
const AURA = ['120, 116, 108', '92, 132, 176', '44, 104, 196', '24, 70, 160', '92, 58, 168'];

type Pose = keyof typeof sprites.hero;

interface SpriteInfo {
  file: string;
  width: number;
  height: number;
  sourceHeight: number;
  anchorX: number;
}

/** 상대의 그림은 주인공과 같은 배율로 그린다. 발밑 그림자의 너비만 유형마다 다르다 */
const FOE_SHADOW: Record<FoeKind, number> = { tough: 58, fast: 62, heavy: 46 };

interface Floater {
  text: string;
  x: number;
  y: number;
  born: number;
  color: string;
  size: number;
}

interface Ring {
  born: number;
}

interface Mote {
  angle: number;
  dist: number;
  speed: number;
}

function assetUrl(file: string): string {
  return `${import.meta.env.BASE_URL}assets/${file}`;
}

/** 그림을 한 색으로 칠한 그림자를 만든다 */
function silhouette(image: HTMLImageElement, color: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.drawImage(image, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  return canvas;
}

export class Stage {
  private readonly ctx: CanvasRenderingContext2D;
  private width = 600;
  private floaters: Floater[] = [];
  private rings: Ring[] = [];
  private motes: Mote[] = [];
  private foeFlash = 0;
  private heroFlash = 0;

  private readonly hero = new Map<Pose, HTMLImageElement>();
  private background: HTMLImageElement | null = null;
  private readonly foes = new Map<FoeKind, { image: HTMLImageElement; struck: HTMLCanvasElement }>();
  private discipleShade: HTMLCanvasElement | null = null;

  constructor(private readonly canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('캔버스를 쓸 수 없다');
    this.ctx = ctx;
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.loadArt();
    // 캔버스는 글꼴을 스스로 불러오지 않는다. 무대에 쓰는 글자를 미리 불러 둔다
    void document.fonts?.load(`64px ${BRUSH_FONT}`, '승패');
    void document.fonts?.load(`12px ${LABEL_FONT}`, `서열위초${B.FOE_TITLES.join('')}`);
  }

  private loadArt(): void {
    for (const pose of Object.keys(sprites.hero) as Pose[]) {
      const image = new Image();
      image.onload = () => {
        this.hero.set(pose, image);
        if (pose === 'meditate') this.discipleShade = silhouette(image, INK);
      };
      image.src = assetUrl(sprites.hero[pose].file);
    }
    for (const kind of B.FOE_KIND_ORDER) {
      const image = new Image();
      image.onload = () => {
        this.foes.set(kind, { image, struck: silhouette(image, WARN) });
      };
      image.src = assetUrl(sprites.foe[kind].file);
    }
    const bg = new Image();
    bg.onload = () => {
      this.background = bg;
    };
    bg.src = assetUrl(sprites.background.file);
  }

  private get artReady(): boolean {
    return (
      this.hero.size === Object.keys(sprites.hero).length &&
      this.foes.size === B.FOE_KIND_ORDER.length &&
      this.discipleShade !== null
    );
  }

  private resize(): void {
    const ratio = window.devicePixelRatio || 1;
    this.width = Math.max(320, this.canvas.clientWidth || 600);
    this.canvas.width = Math.round(this.width * ratio);
    this.canvas.height = Math.round(HEIGHT * ratio);
    this.canvas.style.height = `${HEIGHT}px`;
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.ctx.imageSmoothingQuality = 'high';
  }

  onEvents(events: G.GameEvent[], now: number): void {
    for (const e of events) {
      if (e.type === 'breakthrough') {
        this.rings.push({ born: now });
      } else if (e.type === 'duelEnd') {
        const x = this.width * 0.56;
        if (e.won && !e.repeat) {
          this.floaters.push({ text: '승', x, y: 130, born: now, color: INK, size: 72 });
        } else if (!e.won) {
          this.floaters.push({ text: '패', x, y: 130, born: now, color: WARN, size: 72 });
        }
      } else if (e.type === 'milestone' || e.type === 'meridian' || e.type === 'manual') {
        this.rings.push({ born: now });
      } else if (e.type === 'rebirth') {
        // 몸을 새로 짓는 순간. 기운이 여러 겹으로 퍼진다
        for (let i = 0; i < 3; i++) this.rings.push({ born: now + i * 180 });
      }
    }
    if (this.floaters.length > 12) this.floaters.splice(0, this.floaters.length - 12);
  }

  draw(s: G.GameState, now: number): void {
    if (Math.abs((this.canvas.clientWidth || this.width) - this.width) > 1) this.resize();
    const ctx = this.ctx;
    const w = this.width;
    const ground = Math.round(HEIGHT * GROUND_RATIO);
    const t = now / 1000;
    const art = this.artReady;

    this.drawBackground(w, ground);
    this.drawSect(w, ground, s);

    // 좁은 화면에서는 인물을 줄이고 사이를 벌린다
    const fit = Math.max(0.6, Math.min(1, w / 620));
    const heroX = w * (fit < 1 ? 0.34 : 0.4);
    const foeX = w * (fit < 1 ? 0.76 : 0.72);
    const duel = s.duel;
    const hero = G.heroStats(s);
    const realm = Math.min(AURA.length - 1, Math.floor(s.stage / B.SUBSTAGE_NAMES.length));

    // 공격 동작. 실제 피해는 틱마다 이어지고, 동작은 보기 좋은 빠르기로만 보여 준다
    let pose: Pose = 'meditate';
    let heroShift = 0;
    let foeShift = 0;
    let foeStruck = false;
    if (duel) {
      const heroBeat = Math.min(hero.spd, 2);
      const foeBeat = Math.min(G.foeStats(duel.foe).spd, 1.8);
      const hp = (t * heroBeat) % 1;
      const fp = (t * foeBeat + 0.5) % 1;
      const attacking = hp < 0.34;
      const struck = !attacking && fp < 0.22;
      pose = attacking ? 'attack' : struck ? 'hit' : 'stance';
      heroShift = attacking ? Math.sin((hp / 0.34) * Math.PI) * 12 : struck ? -6 : 0;
      foeShift = fp < 0.25 ? Math.sin((fp / 0.25) * Math.PI) * 16 : 0;
      if (hp > 0.12 && hp < 0.3) this.foeFlash = now;
      if (struck) this.heroFlash = now;
      foeStruck = now - this.foeFlash < 110;
    }

    // 주인공의 기운
    const auraY = ground - (pose === 'meditate' ? 46 : 78) * fit;
    const breath = G.breathActive(s);
    const pulse = 0.5 + 0.5 * Math.sin(t * (breath ? 6 : 1.6));
    const radius = (62 + Math.min(s.stage, 7) * 5 + pulse * (breath ? 9 : 4)) * fit;
    const strength = 0.2 + Math.min(s.stage, 8) * 0.035 + (breath ? 0.12 : 0);
    const glow = ctx.createRadialGradient(heroX, auraY, radius * 0.15, heroX, auraY, radius);
    glow.addColorStop(0, `rgba(${AURA[realm]}, ${strength})`);
    glow.addColorStop(0.7, `rgba(${AURA[realm]}, ${strength * 0.45})`);
    glow.addColorStop(1, `rgba(${AURA[realm]}, 0)`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(heroX, auraY, radius, 0, Math.PI * 2);
    ctx.fill();

    // 뚫은 경맥은 기운의 둘레를 도는 점으로 보인다
    for (let i = 0; i < s.meridians; i++) {
      const angle = t * 0.8 + (i / B.MERIDIANS.length) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(heroX + Math.cos(angle) * radius * 0.82, auraY + Math.sin(angle) * radius * 0.82, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = `rgb(${AURA[realm]})`;
      ctx.fill();
    }

    this.drawMotes(heroX, auraY, radius * 0.8, t, s);

    // 발밑의 옅은 그림자. 인물이 바닥에 붙어 보이게 한다
    if (art) {
      ctx.fillStyle = 'rgba(38, 35, 31, 0.16)';
      ctx.beginPath();
      ctx.ellipse(heroX + heroShift, ground + 2, (pose === 'meditate' ? 50 : 44) * fit, 7 * fit, 0, 0, Math.PI * 2);
      ctx.fill();
      if (G.duelUnlocked(s) && !G.allFoesBeaten(s) && duel) {
        ctx.beginPath();
        ctx.ellipse(foeX - foeShift, ground + 2, FOE_SHADOW[G.foeKind(duel.foe)] * fit, 7 * fit, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 주인공
    if (art) {
      const image = this.hero.get(pose)!;
      this.drawSprite(image, sprites.hero[pose], heroX + heroShift, ground, (pose === 'meditate' ? MEDITATE_SCALE : 1) * fit, false, 1);
    } else {
      this.drawFigure(heroX + heroShift, ground, {
        color: `rgb(${AURA[realm]})`,
        seated: !duel,
        facing: 1,
        sword: G.duelUnlocked(s),
        weapon: s.weapon,
        build: 'hero',
        flash: now - this.heroFlash < 90 && !!duel,
      });
    }

    // 상대
    const top = ground - 205 * fit;
    if (G.duelUnlocked(s) && !G.allFoesBeaten(s)) {
      const foe = duel ? duel.foe : s.rank;
      const kind = G.foeKind(foe);
      if (art) {
        // 그림은 오른쪽을 보고 있어서 좌우를 뒤집는다. 겨루기 전에는 옅게 보인다
        const foeArt = this.foes.get(kind)!;
        const info = sprites.foe[kind];
        this.drawSprite(foeArt.image, info, foeX - foeShift, ground, fit, true, duel ? 1 : 0.4);
        // 맞는 순간에는 붉은 기를 살짝 얹는다
        if (foeStruck) this.drawSprite(foeArt.struck, info, foeX - foeShift, ground, fit, true, 0.35);
      } else {
        ctx.globalAlpha = duel ? 1 : 0.38;
        this.drawFigure(foeX - foeShift, ground, {
          color: INK,
          seated: false,
          facing: -1,
          sword: true,
          weapon: 0,
          build: kind,
          flash: foeStruck,
        });
        ctx.globalAlpha = 1;
      }
      this.drawLabel(`서열 ${G.foeRank(foe)}위 ${G.foeTitle(foe)}`, foeX, top - 8, duel ? 1 : 0.6);
    }

    if (duel) {
      const f = G.foeStats(duel.foe);
      this.drawBar(heroX, top, Math.max(0, duel.heroHp) / hero.hp, `rgb(${AURA[realm]})`);
      this.drawBar(foeX, top, Math.max(0, duel.foeHp) / f.hp, INK);
      const left = Math.max(0, B.DUEL_TIME_LIMIT - duel.elapsed);
      this.drawLabel(`${Math.ceil(left)}초`, (heroX + foeX) / 2, top + 7, 1, left < 5 ? WARN : INK);
    }

    this.drawRings(heroX, auraY, now);
    this.drawFloaters(now);
  }

  /** 발의 위치를 기준으로 그림을 그린다 */
  private drawSprite(
    image: CanvasImageSource,
    info: SpriteInfo,
    x: number,
    ground: number,
    scale: number,
    flip: boolean,
    alpha: number,
  ): void {
    const ctx = this.ctx;
    const h = info.sourceHeight * UNIT * scale;
    const w = (h * info.width) / info.height;
    ctx.save();
    ctx.translate(x, ground + 2);
    if (flip) ctx.scale(-1, 1);
    ctx.globalAlpha = alpha;
    ctx.drawImage(image, -w * info.anchorX, -h, w, h);
    ctx.restore();
  }

  private drawBackground(w: number, ground: number): void {
    const ctx = this.ctx;
    const bg = this.background;
    if (bg) {
      // 무대를 꽉 채우게 잘라 그린다. 바닥이 보이도록 아래쪽을 남긴다
      const stageAspect = w / HEIGHT;
      const bgAspect = bg.naturalWidth / bg.naturalHeight;
      if (stageAspect >= bgAspect) {
        const sh = bg.naturalWidth / stageAspect;
        ctx.drawImage(bg, 0, bg.naturalHeight - sh, bg.naturalWidth, sh, 0, 0, w, HEIGHT);
      } else {
        const sw = bg.naturalHeight * stageAspect;
        const sx = (bg.naturalWidth - sw) * 0.2;
        ctx.drawImage(bg, sx, 0, sw, bg.naturalHeight, 0, 0, w, HEIGHT);
      }
      return;
    }

    // 그림이 없을 때의 배경. 먼 산, 초가 한 채, 땅
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, w, HEIGHT);
    ctx.beginPath();
    const peaks = [0.0, 0.62, 0.12, 0.42, 0.24, 0.58, 0.38, 0.34, 0.52, 0.56, 0.66, 0.38, 0.8, 0.6, 0.92, 0.44, 1.0, 0.58];
    for (let i = 0; i < peaks.length; i += 2) {
      const x = peaks[i] * w;
      const y = peaks[i + 1] * (ground - 40) + 10;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = INK_FAINT;
    ctx.lineWidth = 2;
    ctx.stroke();

    const hx = w * 0.08;
    ctx.strokeStyle = INK_SOFT;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(hx - 26, ground - 34, 52, 34);
    ctx.beginPath();
    ctx.moveTo(hx - 38, ground - 34);
    ctx.lineTo(hx, ground - 58);
    ctx.lineTo(hx + 38, ground - 34);
    ctx.closePath();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, ground);
    ctx.lineTo(w, ground);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  /** 문파의 건물과 제자. 아직 그림이 없어서 먹선으로 그린다 */
  private drawSect(w: number, ground: number, s: G.GameState): void {
    const ctx = this.ctx;
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = INK_SOFT;
    ctx.fillStyle = this.background ? 'rgba(38, 35, 31, 0.2)' : 'rgba(246, 242, 232, 0.85)';

    const house = (x: number, base: number, half: number, height: number, roof: number) => {
      ctx.beginPath();
      ctx.rect(x - half, base - height, half * 2, height);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - half * 1.5, base - height);
      ctx.lineTo(x, base - height - roof);
      ctx.lineTo(x + half * 1.5, base - height);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };

    // 먼 뒤쪽의 전각들. 약방과 연무장, 표국이 서면 하나씩 늘어난다
    const far: number[] = [];
    if (G.elixirUnlocked(s)) far.push(0.53, 0.59);
    if (G.hallUnlocked(s, 'escortAgency')) far.push(0.65);
    for (const fx of far) house(w * fx, ground - 22, 11, 13, 10);
    // 장경각은 이층이라 조금 높다. 폐관실은 외따로 작게 선다
    if (G.libraryUnlocked(s)) {
      house(w * 0.47, ground - 22, 12, 15, 9);
      house(w * 0.47, ground - 46, 9, 10, 9);
    }
    if (G.hallUnlocked(s, 'seclusionRoom')) house(w * 0.82, ground - 20, 8, 10, 8);

    // 대장간. 병기가 열리면 오른쪽에 선다
    if (G.weaponUnlocked(s)) {
      const fx = w * 0.9;
      house(fx, ground - 4, 22, 28, 14);
      ctx.beginPath();
      ctx.rect(fx + 10, ground - 62, 9, 18);
      ctx.fill();
      ctx.stroke();
    }

    // 뒤뜰에서 수련하는 제자들. 수가 늘면 줄이 길어진다
    const shown = Math.min(10, G.totalDisciples(s));
    const start = this.background ? w * 0.27 : w * 0.08 + 50;
    for (let i = 0; i < shown; i++) {
      const row = i % 2;
      const dx = start + Math.floor(i / 2) * 15 + row * 7;
      const dy = ground - 10 - row * 9;
      if (this.discipleShade) {
        // 좌선하는 주인공의 그림자를 작게 찍어 제자로 쓴다
        this.drawSprite(this.discipleShade, sprites.hero.meditate, dx, dy, 0.2, false, 0.5);
        continue;
      }
      ctx.beginPath();
      ctx.moveTo(dx - 5, dy);
      ctx.lineTo(dx - 2, dy - 12);
      ctx.lineTo(dx + 2, dy - 12);
      ctx.lineTo(dx + 5, dy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(dx, dy - 15, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  /** 그림 위에서도 읽히게 옅은 테두리를 두른 글자 */
  private drawLabel(text: string, x: number, y: number, alpha: number, color = INK): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `12px ${LABEL_FONT}`;
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(242, 237, 224, 0.9)';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  /** 그림을 읽지 못했을 때 쓰는 도형 인물 */
  private drawFigure(
    x: number,
    ground: number,
    o: { color: string; seated: boolean; facing: 1 | -1; sword: boolean; weapon: number; build: 'hero' | FoeKind; flash: boolean },
  ): void {
    const ctx = this.ctx;
    const scale = o.build === 'tough' ? 1.25 : o.build === 'heavy' ? 1.1 : 1;
    const half = (o.build === 'tough' ? 22 : o.build === 'fast' ? 11 : 15) * (o.seated ? 1.5 : 1);
    const height = (o.seated ? 34 : 56) * scale;
    const headR = 10 * scale;
    const top = ground - height;

    ctx.lineWidth = 2;
    ctx.strokeStyle = o.color;
    ctx.fillStyle = o.flash ? 'rgba(168, 67, 47, 0.35)' : PAPER;

    ctx.beginPath();
    ctx.moveTo(x - half, ground);
    ctx.lineTo(x - half * 0.45, top);
    ctx.lineTo(x + half * 0.45, top);
    ctx.lineTo(x + half, ground);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x, top - headR - 1, headR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (o.sword) {
      const len = (o.build === 'heavy' ? 46 : 34) + o.weapon * 5;
      ctx.lineWidth = (o.build === 'heavy' ? 4 : 2) + o.weapon;
      ctx.beginPath();
      if (o.seated) {
        ctx.moveTo(x - 20, ground - 8);
        ctx.lineTo(x + 20, ground - 8);
      } else {
        ctx.moveTo(x + o.facing * 6, top + 22);
        ctx.lineTo(x + o.facing * (6 + len), top + 4);
      }
      ctx.stroke();
    }
  }

  private drawBar(x: number, y: number, ratio: number, color: string): void {
    const ctx = this.ctx;
    const w = 84;
    ctx.fillStyle = PAPER;
    ctx.fillRect(x - w / 2, y, w, 7);
    ctx.fillStyle = color;
    ctx.fillRect(x - w / 2, y, w * Math.max(0, Math.min(1, ratio)), 7);
    ctx.strokeStyle = INK_SOFT;
    ctx.lineWidth = 1;
    ctx.strokeRect(x - w / 2, y, w, 7);
  }

  /** 수련할 때 주인공에게 모여드는 기운 */
  private drawMotes(cx: number, cy: number, radius: number, t: number, s: G.GameState): void {
    const ctx = this.ctx;
    const want = s.duel ? 0 : Math.min(26, 6 + s.stage * 2 + (G.breathActive(s) ? 8 : 0));
    while (this.motes.length < want) {
      this.motes.push({ angle: Math.random() * Math.PI * 2, dist: 0.4 + Math.random() * 0.6, speed: 0.25 + Math.random() * 0.35 });
    }
    if (this.motes.length > want) this.motes.length = want;
    const boost = G.breathActive(s) ? 2 : 1;
    ctx.fillStyle = INK_SOFT;
    for (const m of this.motes) {
      const phase = (m.dist - ((t * m.speed * boost) % 1) + 1) % 1;
      const r = radius * (0.4 + phase * 1.5);
      const x = cx + Math.cos(m.angle + t * 0.3) * r;
      const y = cy + Math.sin(m.angle + t * 0.3) * r * 0.8;
      ctx.globalAlpha = Math.min(1, phase * 1.6);
      ctx.beginPath();
      ctx.arc(x, y, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  private drawRings(cx: number, cy: number, now: number): void {
    const ctx = this.ctx;
    this.rings = this.rings.filter((r) => now - r.born < 1200);
    for (const r of this.rings) {
      const p = (now - r.born) / 1200;
      if (p < 0) continue;
      ctx.beginPath();
      ctx.arc(cx, cy, 30 + p * 220, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(38, 35, 31, ${0.5 * (1 - p)})`;
      ctx.lineWidth = 3 * (1 - p) + 0.5;
      ctx.stroke();
    }
  }

  private drawFloaters(now: number): void {
    const ctx = this.ctx;
    this.floaters = this.floaters.filter((f) => now - f.born < 1100);
    for (const f of this.floaters) {
      const p = (now - f.born) / 1100;
      ctx.globalAlpha = 1 - p * p;
      ctx.fillStyle = f.color;
      ctx.font = `${f.size}px ${BRUSH_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(f.text, f.x, f.y - p * 18);
    }
    ctx.globalAlpha = 1;
  }
}
