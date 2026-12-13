import type { DuelState } from '../core/game';

const CONTACT = 0.2;
const START = 0.075;
const END = 0.36;
export type HeroMove = 'strike' | 'evade' | 'counter';
export type OpponentMove = 'attack' | 'hit' | 'bow';

function step(before: number, beat: number, dt: number) {
  const clock = before + beat * dt;
  const index = Math.floor(clock);
  const phase = clock - index;
  const hit = Math.floor(clock - CONTACT) > Math.floor(before - CONTACT);
  const swing = phase >= START && phase < END ? (phase - START) / (END - START) : -1;
  // 딛기, 가속, 접촉, 회수. 뒷발이 출발점으로 돌아오고 나서야 다음 수가 이어진다.
  const reach = phase < START ? -0.07 * Math.sin(phase / START * Math.PI)
    : phase < CONTACT ? ((phase - START) / (CONTACT - START)) ** 2
    : phase < 0.24 ? 1 : Math.max(0, (0.51 - phase) / 0.27) ** 2;
  const recoil = phase < CONTACT || phase >= 0.39 ? 0 : Math.sin(Math.sqrt((phase - CONTACT) / 0.19) * Math.PI);
  return { clock, index, phase, hit, swing, reach, recoil, beat };
}

/** 화면에 보이는 박자만 관리한다. 승패와 체력은 게임 틱이 전담한다. */
export class DuelMotion {
  private last: DuelState | null = null;
  private opponent = -1;
  private heroClock = 0;
  private foeClock = 0;
  private elapsed = 0;
  private counterAt = -1;
  private evadeAt = -Infinity;

  advance(duel: DuelState | null, dt: number, heroSpeed: number, foeSpeed: number,
    gap: number, fit: number, calm: boolean, allowMoves = true) {
    // 대회는 같은 비무 객체 안에서 상대 번호만 바뀐다.
    const started = !!duel && (this.last !== duel || duel.foe !== this.opponent);
    this.last = duel;
    if (!duel) return null;
    if (started) {
      this.opponent = duel.foe;
      this.heroClock = -0.12;
      this.foeClock = -0.49;
      this.elapsed = 0;
      dt = 0;
    }
    this.elapsed += dt;
    const hero = step(this.heroClock, Math.min(2, heroSpeed), dt);
    const foe = step(this.foeClock, Math.min(1.8, foeSpeed), dt);
    this.heroClock = hero.clock;
    this.foeClock = foe.clock;
    const room = Math.max(0, gap - 126 * fit);
    const travel = calm ? 0 : Math.min(room / Math.max(1, hero.reach + foe.reach), 102 * fit);
    let move: HeroMove | null = null;
    let retreat = 0;
    const active = !calm && !duel.repeat && allowMoves;
    // 맞붙은 수는 양쪽의 동작을 끝까지 보여 준다. 피격은 주인공의 타격과 같은 시계로 멈춘다.
    const opponentMove: OpponentMove | null = !active ? null : foe.swing >= 0 ? 'attack'
      : hero.phase >= CONTACT && hero.phase < 0.39 ? 'hit' : null;
    if (started || !active) {
      this.counterAt = -1;
      this.evadeAt = -Infinity;
    }
    if (active) {
      // 한 프레임 안에서 상대가 닿은 시점까지 되감아, 공속과 화면 주사율이 달라도 같은 수에 반응한다.
      if (foe.hit) {
        const after = (foe.phase - CONTACT) / foe.beat;
        const at = hero.clock - after * hero.beat;
        const index = Math.floor(at);
        const phase = at - index;
        // 양쪽이 동시에 수를 내면 그대로 맞붙는다. 반격 직후는 한 수 쉬어 연달아 예약하지 않는다.
        if (index >= 0 && phase >= 0.4 && phase < 0.94 && index !== this.counterAt) {
          this.evadeAt = this.elapsed - after;
          this.counterAt = index + 1;
        }
      }
      const age = this.elapsed - this.evadeAt;
      if (hero.phase >= START && hero.phase < 0.4) {
        move = hero.index === this.counterAt ? 'counter' : 'strike';
      } else if (age < 0.22 && hero.clock < this.counterAt + START) {
        move = 'evade';
        retreat = Math.sin(Math.sqrt(Math.max(0, age) / 0.22) * Math.PI);
      }
    }
    return {
      started, elapsed: this.elapsed, hero, foe, move, opponentMove,
      heroShift: calm ? 0 : hero.reach * travel - (foe.recoil * 13 + retreat * 16) * fit,
      foeShift: calm ? 0 : foe.reach * travel - hero.recoil * 16 * fit,
    };
  }
}

/** 검끝과 장풍, 기공이 실제로 같은 박자에 상대에게 닿도록 한 시계를 쓴다. */
export function passFrame(phase: number, end = END) {
  if (phase < START || phase >= end) return null;
  return {
    progress: Math.min(1, (phase - START) / (CONTACT - START)),
    fade: Math.min(1, (end - phase) / (end - CONTACT)),
  };
}

/** 상대의 반격과 원화를 받기 전의 기본 궤적. 타격 뒤에는 꼬리부터 지워진다. */
export function drawPass(ctx: CanvasRenderingContext2D, stroke: ReturnType<typeof step>,
  from: number, to: number, ground: number, fit: number, color: string) {
  const phase = stroke.phase;
  const frame = passFrame(phase);
  if (!frame) return;
  const { progress, fade } = frame;
  const dir = to > from ? 1 : -1;
  const span = Math.abs(to - from) - 30 * fit;
  if (span <= 0) return;
  const turn = stroke.index % 2 ? 1 : -1;
  const length = progress * span;
  const tail = (1 - fade) * length;
  const mid = (tail + length) * 0.5;
  const bend = 50 * turn * fit * fade;
  const tip = (1 - progress) * bend;
  ctx.save();
  ctx.translate(from + dir * 30 * fit, ground - (dir === 1 ? 92 : 86) * fit);
  ctx.scale(dir, 1);
  ctx.globalAlpha = progress * fade;
  ctx.lineCap = 'round';
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(tail, -bend * 0.45);
  ctx.quadraticCurveTo(mid, bend, length, tip);
  ctx.quadraticCurveTo(mid, bend + 20 * fit * turn, tail, -bend * 0.45);
  ctx.fill();
  ctx.strokeStyle = '#fff5ce';
  ctx.lineWidth = 2 * fit;
  ctx.beginPath();
  ctx.moveTo(tail, -bend * 0.45);
  ctx.quadraticCurveTo(mid, bend, length, tip);
  ctx.stroke();
  if (phase >= CONTACT) {
    // 접점에서 짧게 흩어지는 금빛 파편.
    ctx.translate(span, 0);
    ctx.strokeStyle = '#ffdd89';
    ctx.lineWidth = 2.5 * fit;
    for (let i = 0; i < 7; i++) {
      ctx.rotate(Math.PI * 2 / 7);
      const r = (10 + (1 - fade) * 35) * fit;
      ctx.beginPath();
      ctx.moveTo(r, 0);
      ctx.lineTo(r + (i % 2 ? 22 : 13) * fit * fade, 0);
      ctx.stroke();
    }
  }
  ctx.restore();
}
