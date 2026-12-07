/**
 * 무대의 세계별 수묵 팔레트(2-1)와 경지별 기운색 사다리(2-2).
 * 무협편(하계)은 한지와 먹으로, 선협편(선계)은 옥지와 청묵·금니로 그린다.
 * 물들인 붓 자국 캐시(tinted)가 불어나지 않게 색의 가짓수는 열 안쪽으로 묶어 둔다.
 */

export interface StagePalette {
  /** 타격의 먹 방울과 붓 자국 기본색 */
  readonly ink: string;
  /** 먹색의 r, g, b 세 수 (rgba 조합용) */
  readonly inkRgb: string;
  /** 옅은 먹 (선·그림자·도형) */
  readonly inkSoft: string;
  /** 가장 옅은 먹 (먼 산·배경선) */
  readonly inkFaint: string;
  /** 흔들릴 때 가장자리를 채우는 종이색 */
  readonly paper: string;
  /** 종이색의 r, g, b 세 수 */
  readonly paperRgb: string;
  /** 수련할 때 모여드는 기운 방울 색 */
  readonly mote: string;
  /** 기운 방울 색의 r, g, b 세 수 */
  readonly moteRgb: string;
  /** 사건을 알리는 고리의 r, g, b 세 수 */
  readonly ringRgb: string;
  /** 사건을 알리는 고리의 처음 짙기 */
  readonly ringAlpha: number;
  /** 터질 때 덮는 빛의 r, g, b 세 수 */
  readonly glareRgb: string;
  /** 금빛·금니의 r, g, b 세 수 */
  readonly goldRgb: string;
  /** 금빛·금니 CSS 색 */
  readonly gold: string;
  /** 선계 영기 입자의 옥색 */
  readonly jade: string;
  /** 선계 영기 입자 옥색의 r, g, b 세 수 */
  readonly jadeRgb: string;
}

/** 하계 팔레트. 기존 stage.ts의 상수와 한 글자도 다르지 않다 */
export const MORTAL_PALETTE: StagePalette = {
  ink: '#26231f',
  inkRgb: '38, 35, 31',
  inkSoft: 'rgba(38, 35, 31, 0.45)',
  inkFaint: 'rgba(38, 35, 31, 0.12)',
  paper: '#f2ede0',
  paperRgb: '242, 237, 224',
  mote: 'rgb(70, 64, 56)',
  moteRgb: '70, 64, 56',
  ringRgb: '38, 35, 31',
  ringAlpha: 0.5,
  glareRgb: '250, 247, 238',
  goldRgb: '186, 138, 32',
  gold: 'rgb(186, 138, 32)',
  jade: 'rgb(96, 170, 150)',
  jadeRgb: '96, 170, 150',
};

/** 선계 팔레트. 청묵·옥지·금니·옥백으로 무대를 물들인다 */
export const IMMORTAL_PALETTE: StagePalette = {
  ink: '#2c3a54',
  inkRgb: '44, 58, 84',
  inkSoft: 'rgba(44, 58, 84, 0.45)',
  inkFaint: 'rgba(44, 58, 84, 0.12)',
  paper: '#ebf2ee',
  paperRgb: '235, 242, 238',
  mote: 'rgb(180, 138, 52)',
  moteRgb: '180, 138, 52',
  ringRgb: '180, 138, 52',
  ringAlpha: 0.45,
  glareRgb: '244, 250, 246',
  goldRgb: '180, 138, 52',
  gold: 'rgb(180, 138, 52)',
  jade: 'rgb(96, 170, 150)',
  jadeRgb: '96, 170, 150',
};

/** 세계에 맞는 무대 팔레트를 돌려준다 */
export function stagePalette(immortal: boolean): StagePalette {
  return immortal ? IMMORTAL_PALETTE : MORTAL_PALETTE;
}

/**
 * 경지별 기운의 색. 하계 여덟(삼류~생사경)과 선계 아홉(연기~진선)이다.
 * 선계의 일곱 새 색은 bg-5~bg-9(맑은 운해, 별밤, 금빛 서광, 겁운, 걷힌 하늘) 위에서 다 읽히도록 중간 밝기로 맞췄다.
 */
export const AURA: readonly string[] = [
  // 하계 여덟 경지 (기존 상수 그대로)
  '120, 116, 108', // 0 삼류
  '92, 132, 176', // 1 이류
  '44, 104, 196', // 2 일류
  '24, 70, 160', // 3 절정
  '92, 58, 168', // 4 초절정
  '186, 138, 32', // 5 화경
  '58, 142, 138', // 6 현경
  '54, 48, 66', // 7 생사경
  // 선계 아홉 경지
  '86, 168, 208', // 8 연기 — 맑은 기 (기존)
  '150, 124, 204', // 9 축기 — 터를 닦은 자줏빛 (기존)
  '204, 160, 60', // 10 금단 — 금 (bg-7 별밤·흰구름)
  '214, 120, 132', // 11 원영 — 도화빛 (bg-7 별밤·흰구름)
  '84, 162, 142', // 12 화신 — 비취 (bg-8 금빛 서광 위 대비 조정)
  '70, 110, 190', // 13 합체 — 군청 (bg-8 금빛 서광)
  '196, 112, 58', // 14 대승 — 적동 (bg-6 겁운)
  '98, 90, 136', // 15 도겁 — 뇌운의 먹보라 (bg-6 겁운·대결 띠 대비 조정)
  '220, 186, 94', // 16 진선 — 밝은 금 (bg-9 밝은 하늘 위 채도·대비 조정)
];

/** 경지의 기운 빛깔. 범위를 벗어나면 양 끝 값으로 막는다 */
export function auraOf(realm: number): string {
  const index = Math.max(0, Math.min(AURA.length - 1, Math.floor(realm)));
  return AURA[index];
}
