import * as B from '../core/balance';
import type { GameState } from '../core/game';
import { sceneImage } from './scene-image';
import { clamp, halo, turn, type Brush } from './zenith';
import sprites from './sprites.json';

/** 공격 배수와 무관한 외형. 100, 200레벨의 기존 공법 이정표를 따라 바뀐다. */
export const forms = [
  { name: '어린 백호', at: 1, size: 66 },
  { name: '청년 백호', at: B.FORM_MILESTONES[3], size: 84 },
  { name: '신수 백호', at: B.FORM_MILESTONES[4], size: 103 },
] as const;
export function formOf(level: number) {
  for (let i = forms.length - 1; i >= 0; i--) if (level >= forms[i].at) return i;
  return -1;
}
export const tigerFile = (form: number, pose = 0) => `bond-form-${form + 1}-${pose}.webp`;
export const stewardFile = (pose: number) => `bond-steward-${pose}.webp`;

/** 걸을 때의 발은 지나온 거리를 따라 바뀐다. 0은 앉기, 1은 도약, 2~5는 네 걸음이다. */
export function tigerStep(distance: number, calm: boolean, sealed: boolean, beat = 0) {
  const phase = beat % 1;
  if (calm || sealed) return { pose: 0, leap: 0 };
  if (Math.floor(beat) % 2 === 1 && phase < 0.42) {
    return { pose: 1, leap: Math.sin(phase / 0.42 * Math.PI) };
  }
  return { pose: distance > 0 ? 2 + Math.floor(distance * 5) % 4 : 0, leap: 0 };
}

export function shadow(ctx: Brush, x: number, y: number, width: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, 0.15);
  halo(ctx, 0, 0, width, '#140e21cf');
  ctx.restore();
}

/** 원화가 달라도 네 발과 꼬리의 위치를 기준으로 땅에 붙인다. */
export function paintTiger(ctx: Brush, form: number, x: number, y: number, height: number,
  pose: number, lift: number, flipped: boolean, sealed: boolean) {
  const still = sceneImage(tigerFile(form), sprites.beast.sit.file);
  const action = pose ? sceneImage(tigerFile(form, pose), pose === 1 ? sprites.beast.pounce.file : undefined) : null;
  const image = action ?? still;
  if (!image) return false;
  const h = height * (!action ? 1 : pose === 1 ? 0.79 : 0.73);
  const w = h * image.naturalWidth / image.naturalHeight;
  shadow(ctx, x, y, height * (action ? 0.53 : 0.43));
  ctx.save();
  ctx.translate(x, y - lift);
  if (flipped) ctx.scale(-1, 1);
  if (sealed) ctx.globalAlpha *= 0.64;
  if (!sealed && form === 2) halo(ctx, 0, -h * 0.4, h * 0.73, '#6bffef9c');
  ctx.drawImage(image, -w * (action ? 0.56 : 0.53), -h * (action ? 1 : 0.962), w, h);
  ctx.restore();
  return true;
}

export function roster(s: GameState) {
  return { pupils: s.avatarRecruits, training: s.halls.trainingGround, escort: s.halls.escortAgency, branches: s.branches };
}
type Roster = ReturnType<typeof roster>;

/** 최초 영입 알림과 별개로, 같은 한 초 동안 들인 제자와 전각을 한 장면에 모은다. */
export function reportWork(previous: Roster, current: Roster) {
  const lines: string[] = [];
  const students = current.pupils - previous.pupils;
  if (students > 0) lines.push(`제자 ${students}명 영입`);
  if (current.training > previous.training) lines.push(`연무장 ${current.training}레벨`);
  if (current.escort > previous.escort) lines.push(`표국 ${current.escort}레벨`);
  if (current.branches > previous.branches) lines.push('분파 설립');
  return { pose: students > 0 ? 2 : 3, text: lines.join(' · ') };
}

export function paintSteward(ctx: Brush, pose: number, x: number, y: number, h: number, t: number) {
  const image = sceneImage(stewardFile(pose));
  if (!image) return false;
  const w = h * image.naturalWidth / image.naturalHeight;
  shadow(ctx, x, y, h * 0.34);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, 0.22);
  ctx.strokeStyle = '#b1fbff';
  ctx.lineWidth = h * 0.006;
  ctx.beginPath();
  ctx.arc(0, 0, h * 0.246, 0, turn);
  ctx.stroke();
  ctx.setLineDash([h * 0.036, h * 0.014]);
  ctx.lineDashOffset = -h * (t / 9000 % 1);
  ctx.beginPath();
  ctx.arc(0, 0, h * 0.273, 0, turn);
  ctx.stroke();
  ctx.restore();
  halo(ctx, x, y - h * 0.5, h * 0.69, '#b9fffdbb');
  ctx.drawImage(image, x - w * [0.49, 0.39, 0.28, 0.29][pose], y - h, w, h);
  return true;
}

export function approach(ms: number) {
  const p = clamp(ms / 1820);
  return p * (2 - p);
}
