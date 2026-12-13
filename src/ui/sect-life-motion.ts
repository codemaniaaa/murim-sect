import { drift, glow, lantern, ripples, shower, smoke } from './afterword-motion';

type Brush = CanvasRenderingContext2D;

/** 빗물은 기와 끝에서 잠시 맺혔다가 떨어진다. 마당에 닿은 자리에서 파문을 키운다. */
function eaves(c: Brush, t: number, together: boolean) {
  const floor = together ? 136 : 130;
  c.save();
  // 두 번째 날에는 왼쪽 기둥 앞으로 제자 한 명이 더 나와 앉는다.
  c.beginPath();
  if (together) {
    c.moveTo(0,0); c.lineTo(28,0); c.lineTo(103,18); c.lineTo(103,64);
    c.lineTo(83,87); c.lineTo(81,140);
  } else {
    c.moveTo(0,0); c.lineTo(44,0); c.lineTo(110,15); c.lineTo(110,140);
  }
  c.lineTo(0,140); c.closePath(); c.clip();
  shower(c,t);
  ripples(c,t,0,floor-8,110,16,20,5);
  for (const [i, x] of [18, 48, 69, 76, 91].entries()) {
    const y = Math.max(1,(x - (together ? 26 : 44)) * .24);
    const p = (t * (.72 + i * .08) + .62 * i) % 1;
    const fall = Math.max(0,(p - .25) / .38);
    c.beginPath();
    c.fillStyle = c.strokeStyle = '#e4f9ff';
    if (fall < 1) {
      c.globalAlpha = Math.min(.84, p * 4);
      c.ellipse(x, y + (floor-y)*fall**2, .48, .85 + fall*2, 0,0,Math.PI*2);
      c.fill();
    } else {
      const age = (p - .63) / .37;
      c.globalAlpha = .8 * (1 - age);
      c.lineWidth = .32;
      c.ellipse(x, floor, 1 + 7*age, .25 + 1.5*age, 0,0,Math.PI*2);
      c.stroke();
    }
  }
  c.restore();
  lantern(c,t,together ? 181 : 183,together ? 13 : 16,19);
  if (!together) glow(c,184,134,11,'#ffbc56',.15+.07*Math.sin(4*t));
}

export function paintSectLife(c: Brush, scene: number, t: number) {
  c.save();
  c.clearRect(0,0,280,140);
  const together = scene > 3;
  switch (scene) {
    case 1: case 4:
      glow(c,30,together ? 16 : 27,58,'#fff3ac',.18 + .09*Math.sin(t*1.4));
      drift(c,t,'plum',together ? 19 : 14,18);
      drift(c,t,'mote',19,6,0,104,100);
      break;
    case 2:
      drift(c,t,'mote',20,-3,176,94,112);
      smoke(c,t,154,70,17);
      smoke(c,t+.6,170,120,27);
      break;
    case 5:
      drift(c,t,'mote',12,-3,0,104,43);
      smoke(c,t,173,117,19);
      smoke(c,t+.8,184,115,17);
      smoke(c,t+.5,79,110,14);
      break;
    case 3: case 6: eaves(c,t,together); break;
  }
  c.restore();
}
