import type { HallId } from '../core/balance';
import type { YardBlend, YardLight } from './yard-sky';

type Brush = CanvasRenderingContext2D;
const { sin, cos, PI } = Math;

function drawLandscape(c: Brush, image: HTMLImageElement, w: number, h: number) {
  if (!image.complete || !image.naturalWidth) return;
  const fit = Math.max(w / image.naturalWidth, h / image.naturalHeight);
  const width = image.naturalWidth * fit, height = image.naturalHeight * fit;
  c.drawImage(image, (w-width)/2, (h-height)/2, width, height);
}

export function skyWeights({ previous, current, mix }: YardBlend) {
  const strength = (id: YardLight) => (previous?.hour.id === id ? 1-mix : 0) + (current.hour.id === id ? mix : 0);
  return { dawn: strength('dawn'), noon: strength('noon'), rain: strength('rain'), dusk: strength('dusk'), night: strength('night') };
}
type Light = ReturnType<typeof skyWeights>;

function halo(c: Brush, x: number, y: number, r: number, color: string, alpha: number) {
  const g = c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0, color); g.addColorStop(.32, color+'80'); g.addColorStop(1, color+'00');
  c.fillStyle = g;
  c.globalAlpha = alpha;
  c.fillRect(x-r, y-r, r*2, r*2);
}

/** 새벽 안개는 난간 뒤 산허리까지만 흐른다. */
export function yardBackdrop(c: Brush, sky: YardBlend, light: Light, w: number, h: number, t: number) {
  c.save();
  if (sky.previous) drawLandscape(c, sky.previous.image, w, h);
  c.globalAlpha = sky.mix;
  drawLandscape(c, sky.current.image, w, h);
  const fog = light.dawn + light.rain*.46;
  if (fog) {
    c.scale(w,h*.26);
    for (let i=0; i<7; i++) {
      const x = i*.19-.12+.13*sin(t*.14+i*2);
      halo(c,x,1.64+.27*cos(i+t*.18),.43,'#ebf2fc',fog*.43);
    }
  }
  c.restore();
}

// 전각별 등롱과 창호 중심. 증축 전의 옛 건물에는 불을 붙이지 않는다.
const lamps: Record<HallId, number[][][]> = {
  trainingGround: [
    [], [[.26,.55]], [[.07,.67],[.51,.67],[.94,.67]],
    [[.30,.35],[.71,.35],[.28,.68],[.50,.68],[.72,.68]],
  ],
  escortAgency: [
    [], [[.23,.69],[.77,.69]], [[.3,.44],[.5,.44],[.7,.44],[.2,.74],[.8,.74]],
    [[.14,.43],[.86,.43],[.11,.7],[.89,.7],[.31,.45],[.5,.45],[.69,.45]],
  ],
  seclusionRoom: [
    [], [], [[.28,.58],[.71,.58]],
    [[.30,.61],[.74,.61],[.18,.86],[.23,.75],[.82,.85],[.85,.73]],
  ],
};
export interface HallLight { id: HallId; form: number; x: number; base: number; width: number; height: number }

function illuminate(c: Brush, hall: HallLight, t: number, brightness: number) {
  const { id, form, x, base, width, height } = hall;
  for (const [u,v] of lamps[id][form]) {
    const a = .83+.09*sin(4.1*t+u*32)+.045*cos(t*9+v*22);
    const px = x + width*(u-.5), py = base - height*(1-v);
    const r = Math.min(height*.26,width*.17);
    halo(c,px,py,r*.9,'#ff952d',brightness*.74*a);
    halo(c,px,py,r*.35,'#ffce63',brightness*.68);
    halo(c,px,py,r*.15,'#fff7c9',brightness*.6);
  }
}

// 빗방울 하나가 돌바닥에 닿은 자리에 물결 하나를 남긴다.
function rain(c: Brush, w: number, h: number, t: number, rain: number) {
  c.strokeStyle = '#d9f3ff';
  const count = Math.min(210, Math.ceil(w*.26));
  for (let i=0; i<count; i++) {
    const z = i*.3543 % 1;
    const period = .86+.36*(1-z);
    const step = i*.736 + t/period;
    const p = step % 1;
    const floor = h*(.76+z*.24);
    const x = w*((i*.5681+Math.floor(step)*.3219)%1);
    c.beginPath();
    if (p < .69) {
      const y = floor*p/.69, len = h*(.022+.041*z);
      const dx = x+(floor-y)*.23;
      c.globalAlpha = rain*(.18+z*.42);
      c.lineWidth = .56+z*.76;
      c.moveTo(dx+len*.23,y-len); c.lineTo(dx,y);
    } else {
      const age = (p-.69)/.31;
      const r = h*(.003+age*.024)*(.5+z);
      c.globalAlpha = rain*(1-age)**2*.89;
      c.lineWidth = .87;
      c.ellipse(x,floor,r,r*.24,0,0,PI*2);
    }
    c.stroke();
  }
}

export function yardLighting(c: Brush, light: Light, halls: HallLight[], w: number, h: number, t: number, calm: boolean) {
  c.save();
  // 하늘과 바닥을 구분해 전각과 제자도 같은 빛을 받게 한다.
  c.globalCompositeOperation = 'multiply';
  for (const [color, amount] of [
    ['#bcbbef', light.dawn*.24], ['#6986a2', light.rain*.42],
    ['#ff995c', light.dusk*.38], ['#29477b', light.night*.63],
  ] as const) {
    if (!amount) continue;
    const shade = c.createLinearGradient(0,0,0,h);
    shade.addColorStop(0,color+'22'); shade.addColorStop(.42,color); shade.addColorStop(1,color+'70');
    c.fillStyle = shade;
    c.globalAlpha = amount;
    c.fillRect(0,0,w,h);
  }
  c.globalCompositeOperation = 'screen';
  const warm = light.dusk*.6+light.night+light.rain*.34;
  if (warm) for (const hall of halls) illuminate(c,hall,t,warm);
  if (light.noon || light.dusk) {
    const sunlight = light.noon*.18+light.dusk*.29;
    halo(c,w*.68,h*.16,w*.29,'#ffcb73',sunlight*(.94+.06*sin(t*.64)));
    if (!calm) for (let i=0; i<22; i++) {
      const x = w*(i*.612%1)+h*.04*sin(t*.52+i);
      const y = h*(.48+.28*cos(t*.31+i));
      halo(c,x,y,h*.012,'#fff5ba',sunlight*(1+sin(t*1.7+i)));
    }
  }
  if (light.night && !calm) {
    for (let i=0; i<15; i++) {
      const x = w*(i*.623%1)+h*.046*sin(t*.81+i);
      const y = h*(.69+.13*cos(t*.59+i*2.7));
      const k = light.night*(.5+.5*sin(t*1.66+i*5))**2;
      halo(c,x,y,h*.025,'#ffe668',k*.45);
      halo(c,x,y,h*.006,'#fffda2',k);
    }
  }
  if (light.rain && !calm) rain(c,w,h,t,light.rain);
  c.restore();
}
