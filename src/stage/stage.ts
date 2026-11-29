/**
 * 무대. 그림 없이 도형으로 주인공과 비무 상대를 그린다.
 * 코어의 상태를 읽기만 한다. 여기의 난수와 시간은 연출에만 쓰이고 게임 결과에 닿지 않는다.
 */
import * as B from '../core/balance';
import type { FoeKind } from '../core/balance';
import * as G from '../core/game';

const HEIGHT = 280;
const PAPER = '#f6f2e8';
const INK = '#26231f';
const INK_SOFT = 'rgba(38, 35, 31, 0.28)';
const INK_FAINT = 'rgba(38, 35, 31, 0.12)';
const WARN = '#a8432f';

/** 경지별 기운의 색 */
const AURA = ['120, 116, 108', '92, 132, 176', '44, 104, 196', '24, 70, 160'];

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

export class Stage {
  private readonly ctx: CanvasRenderingContext2D;
  private width = 600;
  private floaters: Floater[] = [];
  private rings: Ring[] = [];
  private motes: Mote[] = [];
  private foeFlash = 0;
  private heroFlash = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('캔버스를 쓸 수 없다');
    this.ctx = ctx;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  private resize(): void {
    const ratio = window.devicePixelRatio || 1;
    this.width = Math.max(320, this.canvas.clientWidth || 600);
    this.canvas.width = Math.round(this.width * ratio);
    this.canvas.height = Math.round(HEIGHT * ratio);
    this.canvas.style.height = `${HEIGHT}px`;
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  onEvents(events: G.GameEvent[], now: number): void {
    for (const e of events) {
      if (e.type === 'breakthrough') {
        this.rings.push({ born: now });
      } else if (e.type === 'duelEnd') {
        const x = this.width / 2;
        if (e.won && !e.repeat) {
          this.floaters.push({ text: '승', x, y: 120, born: now, color: INK, size: 44 });
        } else if (!e.won) {
          this.floaters.push({ text: '패', x, y: 120, born: now, color: WARN, size: 44 });
        }
      } else if (e.type === 'milestone') {
        this.rings.push({ born: now });
      }
    }
    if (this.floaters.length > 12) this.floaters.splice(0, this.floaters.length - 12);
  }

  draw(s: G.GameState, now: number): void {
    if (Math.abs((this.canvas.clientWidth || this.width) - this.width) > 1) this.resize();
    const ctx = this.ctx;
    const w = this.width;
    const ground = HEIGHT - 44;
    const t = now / 1000;

    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, w, HEIGHT);
    this.drawBackground(w, ground, s);

    const heroX = w * 0.32;
    const foeX = w * 0.68;
    const duel = s.duel;
    const hero = G.heroStats(s);

    // 주인공의 기운
    const realm = Math.min(AURA.length - 1, Math.floor(s.stage / B.SUBSTAGE_NAMES.length));
    const pulse = G.breathActive(s) ? 0.5 + 0.5 * Math.sin(t * 6) : 0.5 + 0.5 * Math.sin(t * 1.6);
    // 기운은 일류까지 커지고, 그 뒤로는 색과 경맥의 점으로 달라진다
    const radius = 34 + Math.min(s.stage, 7) * 4 + pulse * (G.breathActive(s) ? 7 : 3);
    const alpha = 0.1 + Math.min(s.stage, 8) * 0.025 + (G.breathActive(s) ? 0.08 : 0);
    ctx.beginPath();
    ctx.arc(heroX, ground - 34, radius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${AURA[realm]}, ${alpha})`;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = `rgba(${AURA[realm]}, ${Math.min(1, 0.35 + s.stage * 0.05)})`;
    ctx.stroke();

    // 뚫은 경맥은 기운의 둘레를 도는 점으로 보인다
    for (let i = 0; i < s.meridians; i++) {
      const angle = t * 0.8 + (i / B.MERIDIANS.length) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(heroX + Math.cos(angle) * radius, ground - 34 + Math.sin(angle) * radius, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = `rgb(${AURA[realm]})`;
      ctx.fill();
    }

    this.drawMotes(heroX, ground - 34, radius, t, s);

    // 공격 동작. 실제 피해는 틱마다 이어지고, 동작은 보기 좋은 빠르기로만 보여 준다
    let heroLunge = 0;
    let foeLunge = 0;
    if (duel) {
      const heroBeat = Math.min(hero.spd, 4.5);
      const foeBeat = Math.min(G.foeStats(duel.foe).spd, 4.5);
      const hp = (t * heroBeat) % 1;
      const fp = (t * foeBeat + 0.5) % 1;
      heroLunge = hp < 0.25 ? Math.sin((hp / 0.25) * Math.PI) * 26 : 0;
      foeLunge = fp < 0.25 ? Math.sin((fp / 0.25) * Math.PI) * 22 : 0;
      if (hp < 0.08) this.foeFlash = now;
      if (fp < 0.08) this.heroFlash = now;
    }

    // 주인공
    const seated = !duel;
    this.drawFigure(heroX + heroLunge, ground, {
      color: `rgb(${AURA[realm]})`,
      seated,
      facing: 1,
      sword: G.duelUnlocked(s),
      weapon: s.weapon,
      build: 'hero',
      flash: now - this.heroFlash < 90 && !!duel,
    });

    // 상대
    if (G.duelUnlocked(s) && !G.allFoesBeaten(s)) {
      const foe = duel ? duel.foe : s.rank;
      ctx.globalAlpha = duel ? 1 : 0.38;
      this.drawFigure(foeX - foeLunge, ground, {
        color: INK,
        seated: false,
        facing: -1,
        sword: true,
        weapon: 0,
        build: G.foeKind(foe),
        flash: now - this.foeFlash < 90 && !!duel,
      });
      ctx.globalAlpha = 1;
      ctx.fillStyle = INK;
      ctx.font = '12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`서열 ${G.foeRank(foe)}위 ${G.foeTitle(foe)}`, foeX, ground - 104);
    }

    if (duel) {
      const f = G.foeStats(duel.foe);
      this.drawBar(heroX, ground - 92, Math.max(0, duel.heroHp) / hero.hp, `rgb(${AURA[realm]})`);
      this.drawBar(foeX, ground - 92, Math.max(0, duel.foeHp) / f.hp, INK);
      // 남은 시간
      const left = Math.max(0, B.DUEL_TIME_LIMIT - duel.elapsed);
      ctx.fillStyle = left < 5 ? WARN : INK_SOFT;
      ctx.font = '12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${Math.ceil(left)}초`, w / 2, ground - 88);
    }

    this.drawRings(heroX, ground - 34, now);
    this.drawFloaters(now);
  }

  private drawBackground(w: number, ground: number, s: G.GameState): void {
    const ctx = this.ctx;
    // 먼 산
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

    // 초가 한 채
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

    // 대장간. 병기가 열리면 초가 옆에 선다
    if (G.weaponUnlocked(s)) {
      const fx = w * 0.9;
      ctx.strokeRect(fx - 24, ground - 30, 48, 30);
      ctx.beginPath();
      ctx.moveTo(fx - 32, ground - 30);
      ctx.lineTo(fx - 32, ground - 42);
      ctx.lineTo(fx + 32, ground - 42);
      ctx.lineTo(fx + 32, ground - 30);
      ctx.stroke();
      // 굴뚝
      ctx.strokeRect(fx + 10, ground - 58, 10, 16);
    }

    // 먼 뒤쪽의 전각들. 약방과 연무장, 표국이 서면 하나씩 늘어난다
    const far: number[] = [];
    if (G.elixirUnlocked(s)) far.push(0.47, 0.54);
    if (G.hallUnlocked(s, 'escortAgency')) far.push(0.4);
    for (const fx of far) {
      const x = w * fx;
      const base = ground - 46;
      ctx.strokeRect(x - 12, base - 14, 24, 14);
      ctx.beginPath();
      ctx.moveTo(x - 18, base - 14);
      ctx.lineTo(x, base - 25);
      ctx.lineTo(x + 18, base - 14);
      ctx.closePath();
      ctx.stroke();
    }

    // 뒤뜰에서 수련하는 제자들. 수가 늘면 줄이 길어진다
    const shown = Math.min(10, G.totalDisciples(s));
    for (let i = 0; i < shown; i++) {
      const row = i % 2;
      const dx = hx + 50 + Math.floor(i / 2) * 13 + row * 6;
      const dy = ground - 3 - row * 11;
      ctx.beginPath();
      ctx.moveTo(dx - 5, dy);
      ctx.lineTo(dx - 2, dy - 12);
      ctx.lineTo(dx + 2, dy - 12);
      ctx.lineTo(dx + 5, dy);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(dx, dy - 15, 3, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 땅
    ctx.beginPath();
    ctx.moveTo(0, ground);
    ctx.lineTo(w, ground);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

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
        // 좌선할 때는 검을 무릎에 눕힌다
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
      ctx.font = `700 ${f.size}px "Nanum Myeongjo", "Noto Serif KR", "Noto Serif CJK KR", serif`;
      ctx.textAlign = 'center';
      ctx.fillText(f.text, f.x, f.y - p * 18);
    }
    ctx.globalAlpha = 1;
  }
}
