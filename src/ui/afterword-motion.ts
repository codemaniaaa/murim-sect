/**
 * 후일담의 등불, 물결, 낙엽. 미리보기와 같은 280×140 좌표로 각 그림 속 자리를 짚는다.
 * 초상에는 손대지 않고 투명한 한 겹만 그린다. 크기가 다른 감상창에서도 원화와 같은 비율로 맞춘다.
 */
type Brush = CanvasRenderingContext2D;
const tau = Math.PI * 2;
const { sin, cos } = Math;
const frac = (x: number) => x - Math.floor(x);
const noise = (i: number) => frac(sin(i * 73.735 + 6.28) * 4358.654);
const pulse = (t: number) => .5 + .5 * sin(t);
const warm = '#ffbe5c', ice = '#a5ebff', light = '#fff7cc';

export function glow(c: Brush, x: number, y: number, r: number, color: string, a: number) {
  const g = c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);
  g.addColorStop(.34,color+'99');
  g.addColorStop(1,color+'00');
  c.globalAlpha = a;
  c.fillStyle = g;
  c.fillRect(x-r,y-r,r*2,r*2);
}

function sparkle(c: Brush, x: number, y: number, size: number, color: string, a: number) {
  c.globalAlpha = a;
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x-size,y);
  c.quadraticCurveTo(x,y-.18,x,y-size*1.35);
  c.quadraticCurveTo(x+.14,y,x+size,y);
  c.quadraticCurveTo(x,y+.18,x,y+size*1.35);
  c.quadraticCurveTo(x-.14,y,x-size,y);
  c.fill();
}

// 등불의 중심과 바깥쪽의 빛이 조금씩 다른 빠르기로 밝아진다.
export function lantern(c: Brush, t: number, x: number, y: number, size: number) {
  const w = .33 + .16*sin(4.6*t+x) + .08*sin(11*t+y) + .045*cos(19*t);
  glow(c,x,y,size,warm,w);
  glow(c,x,y-.5*sin(6*t),size*.32,light,.64-w*.55);
}

type Fall = 'snow' | 'maple' | 'gold' | 'plum' | 'spark' | 'mote';
const colors = {
  snow: ['#ffffff','#cee7f6'], maple: ['#d84618','#fe8f23','#aa2812'], gold: ['#f6c753','#ffeb8a'],
  plum: ['#ffe0e5','#ffffff','#ffadc7'], spark: ['#ff802d','#ffcf55'], mote: ['#fff6bc','#e0ff88'],
};

/** 거리에 따라 낙하 속도와 크기를 달리하고, 좌우로 흔들리는 잎은 비틀리는 순간 얇아진다. */
export function drift(c: Brush, t: number, kind: Fall, count: number, wind: number, x = 0, width = 280, ground = 144) {
  const up = kind === 'spark' || kind === 'mote';
  const tiny = kind === 'snow' || up;
  for (let i = 0; i < count; i++) {
    const d = noise(i+77);
    const speed = kind === 'snow' ? 9 : kind === 'mote' ? 4 : kind === 'spark' ? 19 : 14;
    const p = frac(noise(i+45) + t*speed*(.45+d)/ground);
    const y = (up ? 1-p : p)*ground;
    const angle = (i + t*(.6+d));
    const sway = sin(angle)*(tiny ? 3 : 8) + cos(angle*1.7)*1.4;
    const px = x + width*frac(noise(i+115) + (t*wind*(.4+d) + sway)/width);
    const edge = Math.min(1, p*9, (1-p)*6, (px-x)/6, (x+width-px)/6);
    const alpha = (.42+d*.5)*edge;
    const size = .42 + d*d;
    const color = colors[kind][i%colors[kind].length];
    if (tiny) {
      if (up && d > .7) glow(c,px,y,2.1*size,color,alpha*.65);
      c.globalAlpha = alpha*(up ? .24+.74*pulse(3*angle) : .92);
      c.fillStyle = color;
      c.beginPath();
      c.arc(px,y,size*(kind === 'snow' ? .7 : .45),0,tau);
      c.fill();
      continue;
    }
    c.save();
    c.translate(px,y);
    c.rotate(angle*.8 + .55*sin(angle));
    c.scale(size,size*(.17+.83*Math.abs(cos(angle*1.3))));
    c.fillStyle = color;
    c.globalAlpha = alpha;
    c.beginPath();
    if (kind === 'maple') {
      c.moveTo(0,-2.35);
      for (let j = 1; j <= 10; j++) {
        const a = tau*j/10, radius = j%2 ? .74 : 2.12;
        c.lineTo(radius*sin(a),-radius*cos(a));
      }
    } else if (kind === 'gold') {
      c.moveTo(0,2);
      c.bezierCurveTo(-.24,.4,-1.5,-.1,-1.82,-.91);
      c.quadraticCurveTo(-.66,-1.99,0,-1.25);
      c.quadraticCurveTo(.8,-2,1.82,-.91);
      c.lineTo(0,2);
    } else {
      c.ellipse(0,0,1.05,1.95,.42,0,tau);
    }
    c.fill();
    c.restore();
  }
}

export function ripples(c: Brush, t: number, x: number, y: number, width: number, depth: number, count: number, size: number) {
  for (let i = 0; i < count; i++) {
    const step = t*(.9 + noise(i)*.58) + noise(i+44);
    const p = frac(step);
    const seed = i + 61*Math.floor(step);
    const px = x+noise(seed)*width, py = y+noise(seed+39)*depth;
    const r = size*(.45+noise(i+87))*(.06+1.26*p-.4*p*p);
    c.beginPath();
    c.ellipse(px,py,r,r*.23,0,0,tau);
    c.lineWidth = .28;
    c.strokeStyle = '#e3fbff';
    c.globalAlpha = (1-p)**2*.89;
    c.stroke();
  }
}

function glints(c: Brush,t: number,x: number,y: number,w: number,h: number,count: number,color = light) {
  for (let i = 0; i < count; i++) {
    const k = pulse(t*(1.5+noise(i+3)*1.9)+i*13.2)**5;
    const px = x + w*noise(i+32), py = y+h*noise(i);
    if (k > .01) sparkle(c,px,py,.65+k*1.35,color,k*.9);
  }
}

export function smoke(c: Brush,t: number,x: number,y: number,height: number) {
  for (let i=0; i<18; i++) {
    const p = frac(t*.34+i/18);
    const w = p*3+1;
    glow(c,x+sin(9*p-1.25*t)*w+p*3,y-p*height,w*1.8,'#f1f2ff',.17*sin(Math.PI*p));
  }
}

function rain(c: Brush,t: number) {
  c.save();
  // 배의 차양과 삿갓 뒤로만 비가 내리고, 난간과 기둥은 가리지 않는다.
  c.beginPath();
  c.moveTo(24,30); c.lineTo(191,13); c.lineTo(191,30); c.lineTo(143,54);
  c.lineTo(171,57); c.lineTo(193,52); c.lineTo(193,112); c.lineTo(132,106);
  c.lineTo(101,71); c.lineTo(107,44); c.lineTo(82,30); c.lineTo(64,42);
  c.lineTo(48,85); c.lineTo(24,71); c.closePath();
  c.rect(213,56,67,60); c.rect(265,4,15,51); c.rect(0,24,12,44);
  c.clip();
  shower(c,t);
  ripples(c,t,122,84,70,24,18,5);
  ripples(c,t,216,89,64,27,18,5);
  c.restore();
  lantern(c,t,20,86,16);
}

export function shower(c: Brush,t: number) {
  c.strokeStyle = '#d9f4ff';
  for (let i=0; i<320; i++) {
    const d = noise(i);
    const y = 130*frac(noise(i+110)+t*(1.18+d*.94));
    const x = 300*noise(i+332)-.15*y;
    const l = 2+d*6;
    c.beginPath();
    c.moveTo(x,y); c.lineTo(x-l*.15,y+l);
    c.globalAlpha = .14+d*.4;
    c.lineWidth = .12+d*.17;
    c.stroke();
  }
}

function spiral(c: Brush,t: number) {
  // 물줄기가 손바닥에서 내리며 작은 소용돌이의 바깥으로 흩어진다.
  for (let i=0; i<54; i++) {
    const p=frac(t*(.52+noise(i)*.25)+i/54);
    const a=tau*(p*1.6+noise(i));
    const r=5+p*32;
    const x=197+r*cos(a), y=126+r*.25*sin(a);
    sparkle(c,x,y,.65+noise(i+11)*1.05,ice,sin(p*Math.PI));
  }
  for (let i=0; i<11; i++) {
    const p=frac(t*1.4+i/11);
    sparkle(c,202+sin(6.4*p)*5,94+30*p,.9,light,.9*sin(Math.PI*p));
  }
}

export function paintAfterword(c: Brush, id: number, t: number) {
  c.save();
  c.clearRect(0,0,280,140);
  switch (id) {
    case 1:
      drift(c,t,'maple',12,8,0,82,100);
      lantern(c,t,195,24,25); smoke(c,t,170,115,24);
      break;
    case 2: rain(c,t); break;
    case 3:
      glow(c,235,15,53,light,.14+.1*sin(t*1.7)); drift(c,t,'mote',35,-6,146,134);
      break;
    case 4:
      lantern(c,t,152,114,30); lantern(c,t,183,63,50);
      drift(c,t,'plum',9,7,0,50);
      break;
    case 5:
      for (const x of [18,132,162,271]) lantern(c,t,x,17,11);
      drift(c,t,'plum',18,15);
      break;
    case 6:
      drift(c,t,'snow',72,-4); drift(c,t,'plum',8,-8,145,128);
      glow(c,186,57,15,light,.2+.12*sin(t*2)); lantern(c,t,251,91,9);
      break;
    case 7:
      lantern(c,t,198,87,19); glints(c,t,142,24,133,25,33,ice);
      glow(c,248,7,17,ice,.19+.1*sin(t)); drift(c,t,'plum',6,6,0,33);
      break;
    case 8:
      drift(c,t,'gold',20,8); sparkle(c,157,51,3.4,light,.18+.8*pulse(4.5*t)**5);
      glints(c,t,99,9,51,21,9);
      break;
    case 9:
      drift(c,t,'maple',24,-12); glow(c,62,35,33,warm,.17+.1*sin(1.2*t));
      break;
    case 10:
      ripples(c,t,71,74,72,20,14,5); glints(c,t,119,120,75,15,22,ice);
      drift(c,t,'mote',29,-5,43,96,74);
      break;
    case 11:
      drift(c,t,'gold',13,5,0,103);
      glow(c,57,43,29,warm,.31+.14*sin(t*1.4)); glints(c,t,209,40,19,39,7);
      break;
    case 12:
      lantern(c,t,43,19,20); lantern(c,t,132,27,10); lantern(c,t,251,83,16);
      for (let i=0;i<8;i++) lantern(c,t,150+i*6,115-i*2.15,6);
      drift(c,t,'spark',20,4,0,63);
      break;
    case 13: drift(c,t,'snow',111,7); smoke(c,t,103,74,23); break;
    case 14:
      smoke(c,t,245,90,43); glow(c,151,28,9,'#ff6337',.32+.26*sin(2.2*t));
      sparkle(c,149,25,2.5,light,pulse(2.9*t)); drift(c,t,'spark',15,8,161,119);
      break;
    case 15:
      glints(c,t,173,60,100,70,45,ice);
      glow(c,170,118,14,ice,.26+.18*sin(t*2));
      glow(c,202,123,19,ice,.2+.1*sin(t*2-1)); drift(c,t,'snow',44,-5);
      break;
    case 16:
      glints(c,t,189,66,90,40,21); glow(c,219,72,16,light,.28+.22*sin(2.2*t));
      drift(c,t,'mote',21,4,1,94);
      break;
    case 17:
      drift(c,t,'mote',61,-4); glow(c,205,24,50,'#e5ffa2',.12+.09*sin(t*1.6));
      glints(c,t,114,11,61,27,17);
      break;
    case 18:
      drift(c,t,'spark',43,10,0,92); glints(c,t,115,2,160,46,28);
      sparkle(c,255,13,4,'#ff9581',.45+.35*sin(t*2)); lantern(c,t,232,93,12);
      break;
    case 19:
      drift(c,t,'maple',11,14,0,81); drift(c,t,'plum',13,-9,174,106);
      glow(c,183,22,33,warm,.2+.08*sin(t)); sparkle(c,180,101,2.2,light,pulse(2.5*t));
      break;
    case 20: {
      const p=frac(t*.26);
      glow(c,201+65*sin(p*3.7),50-40*p,18,'#d199ff',.42*sin(Math.PI*p));
      glints(c,t,174,8,95,34,34,'#f0cdff');
      lantern(c,t,236,86,17);
      break;
    }
    case 21: spiral(c,t); glints(c,t,212,84,64,49,21); drift(c,t,'plum',8,6,0,65); break;
    case 22:
      glints(c,t,143,2,82,37,47,ice);
      glow(c,183,70,22,warm,.3+.11*sin(1.5*t)); drift(c,t,'mote',32,-5,120,158);
      break;
  }
  c.restore();
}

export function animateFolio(picture: HTMLElement, id: number, paint: typeof paintAfterword) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  const c = canvas.getContext('2d');
  if (!c) return () => {};
  // 좁은 창은 절반 크기로 충분하다. 원화에 맞춰 한 겹만 그리므로 굴리거나 회전해도 위치가 어긋나지 않는다.
  const scale = picture.clientWidth < 560 ? 2 : 4;
  canvas.width = 280*scale;
  canvas.height = 140*scale;
  c.scale(scale,scale);
  picture.append(canvas);
  const from = performance.now();
  let frame = 0;
  let last = -1;
  const draw = (now: number) => {
    const t = Math.max(0, now - from) / 1000;
    const n = Math.floor(t * 24);
    if (last !== n) {
      last = n;
      paint(c, id, t);
    }
    frame = requestAnimationFrame(draw);
  };
  frame = requestAnimationFrame(draw);
  return () => {
    cancelAnimationFrame(frame);
    canvas.remove();
  };
}
