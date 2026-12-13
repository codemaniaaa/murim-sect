import { FINISHER_CROSS, FINISHER_MS, type DuelCue } from './resonance';
import { noise, tone } from './synth';

/** 무대와 미리 듣기가 같은 연주를 쓴다. 음량과 잔향은 기존 효과음 경로에서 조절한다. */
export function playDuelSound(ctx: BaseAudioContext, out: AudioNode, cue: DuelCue, at: number): void {
  // 방향 이동은 바람에만 준다. 가운데의 타격과 저음은 한쪽 스피커로 들어도 남는다.
  function wind(t: number, pan: number, from: number, to: number, gain: number, attack: number, decay: number) {
    let bus = out;
    if (ctx.createStereoPanner) {
      const node = ctx.createStereoPanner();
      node.pan.setValueAtTime(pan, t);
      node.pan.linearRampToValueAtTime(-pan, t + attack + decay * .24);
      node.connect(out);
      bus = node;
    }
    noise(ctx, bus, t, { kind: 'bandpass', from, to, glide: attack + decay * .36, gain, attack, decay, swell: true });
  }

  switch (cue) {
    case 'sword':
      // 세 가지 녹음 위로 가늘게 남는 쇳소리. 짧은 고음 둘이 서로 비껴 간다.
      tone(ctx, out, at + .014, { from: 2349, to: 2217, glide: .04, gain: .029, decay: .27 });
      tone(ctx, out, at + .016, { from: 3520, to: 3322, glide: .045, gain: .014, decay: .16 });
      break;
    case 'palm':
      // 손바닥에 닿는 첫 박자에서 공기가 세 겹으로 밀려 나간다.
      tone(ctx, out, at, { from: 192, to: 67, glide: .052, gain: .30, decay: .31 });
      noise(ctx, out, at, { kind: 'lowpass', from: 3600, to: 540, glide: .073, gain: .52, decay: .18 });
      wind(at + .016, -.25, 1850, 340, .49, .036, .38);
      wind(at + .091, -.38, 1350, 235, .44, .045, .35);
      break;
    case 'qi':
      // 옥빛 소용돌이가 흩어지는 동안 두 음이 완전5도로 모인다.
      wind(at, -.29, 3100, 670, .22, .012, .26);
      tone(ctx, out, at, { from: 228, to: 93, glide: .048, gain: .24, decay: .25 });
      tone(ctx, out, at + .008, { from: 510, to: 440, glide: .046, gain: .131, attack: .011, decay: .41 });
      tone(ctx, out, at + .021, { from: 548, to: 660, glide: .075, gain: .081, attack: .019, decay: .59 });
      tone(ctx, out, at + .042, { from: 1320, gain: .023, decay: .51 });
      break;
    case 'evade':
      // 몸을 뒤로 빼는 쪽으로 옷깃만 스친다. 다음 반격의 첫 박자 전에 잦아든다.
      wind(at, .69, 4100, 780, .34, .044, .19);
      wind(at + .015, .51, 850, 230, .59, .032, .17);
      break;
    case 'counter':
      // 주먹이 먼저 닿고 이어서 짧고 낮은 울림이 온다.
      noise(ctx, out, at, { kind: 'bandpass', from: 3100, to: 910, glide: .031, gain: .39, decay: .095 });
      tone(ctx, out, at, { from: 495, to: 214, glide: .016, gain: .13, decay: .095 });
      tone(ctx, out, at + .009, { from: 153, to: 62, glide: .039, gain: .39, decay: .32 });
      wind(at + .018, -.28, 1750, 510, .29, .008, .12);
      break;
    case 'finisher': {
      // 두 획의 교차를 들려주되 뒤이은 승리의 북과 화음에는 자리를 비운다.
      const cross = at + FINISHER_MS * FINISHER_CROSS / 1000;
      wind(at, -.55, 5800, 1100, .34, .006, .15);
      wind(cross, .55, 4500, 470, .44, .006, .26);
      tone(ctx, out, at, { from: 1175, to: 880, glide: .04, gain: .072, decay: .22 });
      tone(ctx, out, cross, { from: 1760, to: 1319, glide: .047, gain: .067, decay: .34 });
      tone(ctx, out, cross, { from: 235, to: 73, glide: .061, gain: .32, decay: .33 });
      tone(ctx, out, cross + .018, { from: 1319, gain: .043, decay: .63 });
      tone(ctx, out, cross + .021, { from: 2638, gain: .017, decay: .39 });
      break;
    }
  }
}
