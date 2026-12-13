import { fireworkPeriod, fireworks } from '../stage/festival';
import { drift, glow, lantern, smoke } from './afterword-motion';

type Brush = CanvasRenderingContext2D;
const { sin, cos, PI, exp } = Math;
const tau = PI * 2;
const gold = '#ffd078';
const white = '#fff3cc';
const colors = [gold, '#ffa186', '#7ee8ff', '#ffcbf4'];
const fraction = (v: number) => v - Math.floor(v);
const seed = (i: number) => fraction(sin(i * 17.371 + 2.3) * 4732.61);

function lotus(c: Brush, t: number, x: number, y: number, r: number, pink = false) {
  const color = pink ? '#ff859c' : gold;
  const phase = t * 2 + x;
  glow(c,x,y,r*1.4,color,.31 + .12*sin(phase));
  c.strokeStyle = color;
  c.lineWidth = .33;
  for (let i = 0; i < 2; i++) {
    const p = fraction(.42*t + x*.076 + i*.5);
    c.beginPath();
    c.ellipse(x,y+1,r*(.86+p*.95),r*(.13+p*.19),0,0,tau);
    c.globalAlpha = .75*sin(PI*p);
    c.stroke();
  }
  for (let i = 0; i < 14; i++) {
    const w = r*(.38 + .25*sin(phase+i*3.7));
    c.fillStyle = i%4 === 0 ? white : color;
    c.globalAlpha = (.31 + .25*cos(phase*.74 + i*2))*(1-i/14);
    c.fillRect(x-w + 1.4*sin(phase+i*4),y+2+i*.94,w*2,.42);
  }
}

// 보이는 불꽃 하나에 여러 겹의 꼬리를 남긴다. 바깥으로 퍼지는 속도는 줄고 낙하 거리는 시간의 제곱으로 는다.
function burst(c: Brush, t: number, x: number, y: number, radius: number, index: number) {
  const age = t - fireworkPeriod * Math.floor((t + .59) / fireworkPeriod);
  if (age > 2.16) return;
  const color = colors[index % colors.length];
  if (age < 0) {
    const height = Math.min(57, y+34);
    const py = y + (height-y) * (-age/.59)**1.6;
    const px = x - age*7;
    glow(c,px,py,2.6,gold,.65);
    c.globalAlpha = .74;
    c.fillStyle = white;
    c.fillRect(px-.23,py,.46,2.1);
    return;
  }
  const light = exp(-age*4);
  glow(c,x,y,radius*1.35,color,light*.31);
  glow(c,x,y,6,white,light*.98);
  c.lineCap = 'round';
  for (let i=0; i<72; i++) {
    const k = seed(i + index*41);
    const a = i*2.39996 + index;
    const span = radius * (.73+.36*k) * (i%3 ? 1 : .59);
    const dx = cos(a)*span, dy = sin(a)*span;
    const life = 1.1 + k*1.03;
    if (age >= life) continue;
    const fade = (1-age/life)**.8;
    const speed = 1.8 + k*.6;
    const gravity = 5.6 + k*1.6;
    let u = age;
    let sx = x + dx*(1-exp(-u*speed));
    let sy = y + dy*(1-exp(-u*speed)) + gravity*u*u;
    for (let j=0; j<4 && u>0; j++) {
      u = Math.max(0, u-.055-age*.017);
      const tailX = x + dx*(1-exp(-u*speed));
      const tailY = y + dy*(1-exp(-u*speed)) + gravity*u*u;
      c.strokeStyle = !j && i%3 ? white : color;
      c.lineWidth = (.61+.23*k) * (1-j*.18);
      c.globalAlpha = fade * (1-j*.24) * (.84+.16*sin(age*22+i));
      c.beginPath();
      c.moveTo(sx,sy); c.lineTo(tailX,tailY); c.stroke();
      sx = tailX; sy = tailY;
    }
  }
}

function sky(c: Brush, t: number) {
  // 왼쪽 단풍과 아래쪽 능선 사이의 하늘. 오른쪽 원화의 불꽃에서는 잔광이 내려온다.
  c.save();
  c.beginPath();
  c.moveTo(22,17); c.lineTo(83,0); c.lineTo(193,0); c.lineTo(178,36);
  c.lineTo(155,40); c.lineTo(139,55); c.lineTo(83,61); c.lineTo(57,67);
  c.lineTo(26,50); c.closePath(); c.clip();
  fireworks.forEach(([at,x,y,r],i) => burst(c,t-at,x,y,r,i));
  c.restore();
  glow(c,223,24,35,gold,.13+.09*sin(2.1*t));
  for (let i=0; i<82; i++) {
    const p = fraction(seed(i)+t*(.37+seed(i+10)*.23));
    const a = tau*seed(i+170);
    const span = (18+seed(i+7)*31)*(1-exp(-p*2.9));
    c.globalAlpha = sin(PI*p)*(.69+.3*sin(t*7+i));
    c.fillStyle = i%2 ? white : gold;
    c.fillRect(223+cos(a)*span,24+sin(a)*span*.66+p*p*16,.44,.77);
  }
  lantern(c,t,161,85,18);
}

export function paintFestival(c: Brush, scene: number, t: number) {
  c.save();
  c.clearRect(0,0,280,140);
  switch (scene) {
    case 1:
      lantern(c,t,163,67,24);
      glow(c,165,57,34,gold,.14+.08*sin(t*1.8));
      drift(c,t,'mote',14,3,185,91,52);
      break;
    case 2:
      for (const [x,y,r] of [[8,9,10],[36,57,12],[77,20,11],[100,29,10],[120,41,7],[136,48,6],[52,94,9],[31,94,10],[162,84,8]]) {
        lantern(c,t,x,y,r);
      }
      for (let i=0; i<18; i++) {
        const x = 124+i*8;
        glow(c,x,53+9*sin(i*.21),4,gold,.29+.24*sin(t*2.3-i*.63));
      }
      drift(c,t,'mote',32,5,0,280,90);
      break;
    case 3:
      lotus(c,t,35,114,8); lotus(c,t,60,102,7,true);
      lotus(c,t,109,113,8,true); lotus(c,t,151,132,10);
      lotus(c,t,17,95,5); lotus(c,t,94,101,4);
      drift(c,t,'mote',31,3,0,153,84);
      break;
    case 4:
      drift(c,t,'maple',11,9,0,85,101);
      drift(c,t,'maple',8,-7,212,68,125);
      lantern(c,t,40,135,13); lantern(c,t,140,123,10); lantern(c,t,165,58,18);
      smoke(c,t,109,121,18); smoke(c,t+.5,105,121,16);
      break;
    case 5:
      lantern(c,t,69,10,13); lantern(c,t,38,130,19);
      smoke(c,t,147,104,18); smoke(c,t+.7,158,104,21); smoke(c,t+1,170,104,16);
      drift(c,t,'maple',6,-4,182,93,34);
      break;
    case 6: sky(c,t); break;
  }
  c.restore();
}
