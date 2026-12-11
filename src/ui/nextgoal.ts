import * as B from '../core/balance';
import * as G from '../core/game';

/**
 * 다음에 열릴 것. at은 그것이 열리는 경지(단계)다. 경지가 아닌 조건(심법의 레벨, 서열의 정상, 등선)이면 at 대신 when에 짧게 적는다.
 * cond는 마우스를 올리면 보이는 긴 풀이다
 */
export type UnlockTabId = 'duel' | 'sect' | 'halls' | 'cave' | 'war' | 'immortal';

export interface NextUnlock {
  name: string;
  cond: string;
  at?: number;
  when?: string;
  /** 이 해금이 잠긴 책갈피를 여는 것이라면 그 책갈피의 이름. 누르면 잠긴 패널(사다리)이 펼쳐진다 */
  tab?: UnlockTabId;
}

/** 받침에 따라 조사를 붙인다. '자동 출정이', '병기가' */
export function josa(word: string, withFinal: string, withoutFinal: string): string {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  const hasFinal = code >= 0 && code <= 11171 && code % 28 !== 0;
  return word + (hasFinal ? withFinal : withoutFinal);
}

/**
 * 돌파 줄의 '다음 경지' 아래에 적는 한 줄. 전에는 무대 왼쪽 위에 따로 판을 얹었는데, 무대에 무엇이 생길 때마다 서로 비켜 가야 했다(사용자가 짚었다).
 * 다음 해금은 거의 다 '어느 경지에 오르면'이라 돌파 줄의 '다음 경지'와 같은 말을 하고 있었다. 그래서 그 아래에 한 줄로 합친다.
 * 바로 다음 경지에서 열리면 '자동 출정이 열린다', 몇 단계 뒤면 '하계 분파 · 2단계 뒤', 경지가 아닌 조건이면 '검법과 비무 · 심법 3/25레벨'이다.
 * 처음에는 몇 단계 뒤의 경지 이름까지 적었다('합체 초입에서 하계 분파 · 2단계 뒤'). 가장 긴 것이 28자라 좁은 창에서 돌파 줄의 막대를 다음 줄로 밀어냈다(사용자가 짚었다).
 * 경지 이름은 마우스를 올리면 보이는 풀이에 있다. 가장 긴 것이 21자 안쪽이 되게 한다(GOAL_LINE_MAX)
 */
export function goalLine(next: NextUnlock, stage: number): string {
  if (next.at === undefined) return next.when ? `${next.name} · ${next.when}` : next.name;
  const gap = next.at - stage;
  if (gap <= 1) return `${josa(next.name, '이', '가')} 열린다`;
  return `${next.name} · ${gap}단계 뒤`;
}

/** 다음 돌파 한 번으로 곧바로 해금되는가(한 단계 남음). 이럴 때만 '다음 해금' 줄의 글자도 인주색으로 바뀐다 */
export function isImminent(next: NextUnlock, stage: number): boolean {
  return next.at !== undefined && next.at - stage <= 1;
}

/** 한 줄의 가장 긴 길이(글자 수). 돌파 줄의 제목 칸이 좁은 창에서도 막대를 밀어내지 않는 길이다 */
export const GOAL_LINE_MAX = 21;

export function nextUnlock(s: G.GameState): NextUnlock {
  if (!G.duelUnlocked(s)) {
    return {
      name: '검법과 비무',
      when: `심법 ${s.skills.mentalArt}/${B.SWORD_UNLOCK_LEVEL}레벨`,
      cond: `심법이 ${B.SWORD_UNLOCK_LEVEL}레벨에 이르면 열린다. 지금 ${s.skills.mentalArt}레벨`,
      tab: 'duel',
    };
  }
  // 한 번 열린 기능은 닫히지 않으므로 지금 경지가 아니라 올라 본 가장 높은 경지를 본다
  const peak = s.peak;
  if (peak < B.STAGE_FOOTWORK) return { at: B.STAGE_FOOTWORK, name: '신법', cond: `${G.stageName(B.STAGE_FOOTWORK)}에 오르면 열린다` };
  if (peak < B.STAGE_BODYGUARD) return { at: B.STAGE_BODYGUARD, name: '호체공', cond: `${G.stageName(B.STAGE_BODYGUARD)}에 오르면 열린다` };
  if (peak < B.STAGE_AUTO_DUEL) {
    return { at: B.STAGE_AUTO_DUEL, name: '비무 자동 진행', cond: `${G.stageName(B.STAGE_AUTO_DUEL)}에 오르면 열린다` };
  }
  if (peak < B.STAGE_FORTUNE) return { at: B.STAGE_FORTUNE, name: '기연', cond: `${G.stageName(B.STAGE_FORTUNE)}에 오르면 열린다` };
  if (peak < B.STAGE_SECT) {
    return { at: B.STAGE_SECT, name: '첫 제자와 은자', cond: `${G.stageName(B.STAGE_SECT)}에 오르면 제자가 찾아온다`, tab: 'sect' };
  }
  if (peak < B.STAGE_WEAPON) return { at: B.STAGE_WEAPON, name: '병기', cond: `${G.stageName(B.STAGE_WEAPON)}에 오르면 대장간이 선다`, tab: 'halls' };
  if (peak < B.STAGE_HALLS) {
    return { at: B.STAGE_HALLS, name: '약방과 연무장', cond: `${G.stageName(B.STAGE_HALLS)}에 오르면 전각 둘이 선다` };
  }
  if (peak < B.STAGE_MERIDIAN) return { at: B.STAGE_MERIDIAN, name: '경맥 타통', cond: `${G.stageName(B.STAGE_MERIDIAN)}에 오르면 경맥을 뚫을 수 있다` };
  if (peak < B.STAGE_ESCORT) return { at: B.STAGE_ESCORT, name: '표국', cond: `${G.stageName(B.STAGE_ESCORT)}에 오르면 선다` };
  if (peak < B.STAGE_REBIRTH) {
    return { at: B.STAGE_REBIRTH, name: '환골탈태', cond: `${G.stageName(B.STAGE_REBIRTH)}에 오르면 열린다. 몸을 새로 지어 근골을 얻는다` };
  }
  const wall = '초절정의 벽은 한 생으로 넘기 어렵다. 환골탈태로 근골을 쌓으며 오른다';
  if (peak < B.STAGE_LIBRARY) return { at: B.STAGE_LIBRARY, name: '장경각', cond: `${G.stageName(B.STAGE_LIBRARY)}에 오르면 선다. ${wall}` };
  if (peak < B.STAGE_SECLUSION) return { at: B.STAGE_SECLUSION, name: '폐관실', cond: `${G.stageName(B.STAGE_SECLUSION)}에 오르면 선다. ${wall}` };
  if (peak < B.STAGE_CAVE) {
    return { at: B.STAGE_CAVE, name: '비동 탐험', cond: `${G.stageName(B.STAGE_CAVE)}에 오르면 열린다. 제자들을 비동에 보내 유물을 가져온다`, tab: 'cave' };
  }
  if (peak < B.STAGE_ULTIMATE) {
    return { at: B.STAGE_ULTIMATE, name: '절초', cond: `${G.stageName(B.STAGE_ULTIMATE)}에 오르면 깨친다. 비무에서 큰 피해를 한 번에 준다` };
  }
  if (peak < B.STAGE_TOURNAMENT) {
    return { at: B.STAGE_TOURNAMENT, name: '무림대회', cond: `${G.stageName(B.STAGE_TOURNAMENT)}에 오르면 초청받는다. 쉬지 않고 겨뤄 연승 기록에 도전한다` };
  }
  if (peak < B.STAGE_WAR) {
    return { at: B.STAGE_WAR, name: '문파 대전', cond: `${G.stageName(B.STAGE_WAR)}에 오르면 열린다. 문파의 전력으로 맞수 문파를 복속시킨다`, tab: 'war' };
  }
  if (peak < B.STAGE_AUTOMATION) {
    return { at: B.STAGE_AUTOMATION, name: '자동 돌파와 자동 탐험', cond: `${G.stageName(B.STAGE_AUTOMATION)}에 오르면 열린다. 돌파와 비동 탐험을 자동으로 맡길 수 있다` };
  }
  if (peak < B.STAGE_AUTO_WAR) {
    return { at: B.STAGE_AUTO_WAR, name: '자동 출정', cond: `${G.stageName(B.STAGE_AUTO_WAR)}에 오르면 열린다. 복속시키는 대로 다음 문파로 나선다` };
  }
  if (peak < B.STAGE_DEATH_GATE) {
    return { at: B.STAGE_DEATH_GATE, name: '생사현관', cond: `${G.stageName(B.STAGE_DEATH_GATE)}에 오르면 보인다. 팔맥 다음에 뚫는 자리다. 자동 타통도 열린다` };
  }
  if (peak < B.STAGE_AUTO_TOUR) {
    return { at: B.STAGE_AUTO_TOUR, name: '자동 출전', cond: `${G.stageName(B.STAGE_AUTO_TOUR)}에 오르면 열린다. 무림대회가 열리는 대로 나선다` };
  }
  if (peak < B.STAGE_FINAL_FIVE) {
    return { at: B.STAGE_FINAL_FIVE, name: '천하오절', cond: `${G.stageName(B.STAGE_FINAL_FIVE)}에 오르면 서열 5위부터 1위까지의 다섯이 나타난다` };
  }
  if (!G.summitReached(s)) {
    return { name: '천하제일', when: '서열 1위 격파', cond: `천하오절 다섯을 꺾으면 등선의 문이 열린다. ${G.stageName(B.STAGE_FINAL_FIVE)}에 올라 있어야 도전할 수 있다` };
  }
  if (!s.ascended) return { name: '등선', when: '등선의 문을 넘으면', cond: '등선의 문을 넘으면 선계에 오른다. 하계의 몸을 버리고 영근을 얻는다' };
  if (peak < B.STAGE_SPIRIT_VEIN) {
    return {
      at: B.STAGE_SPIRIT_VEIN,
      name: '오행 영맥',
      cond: `${G.stageName(B.STAGE_SPIRIT_VEIN)}에 오르면 열린다. 영력으로 영맥 다섯 줄기를 차례로 정화해 영력 생산을 늘린다`,
    };
  }
  if (peak < B.STAGE_ARTIFACT) {
    return { at: B.STAGE_ARTIFACT, name: '법보', cond: `${G.stageName(B.STAGE_ARTIFACT)}에 오르면 열린다. 향화를 바쳐 법보를 벼린다. 공격과 영력 생산이 는다`, tab: 'immortal' };
  }
  if (peak < B.STAGE_ARTIFACT_REFINE) {
    return {
      at: B.STAGE_ARTIFACT_REFINE,
      name: '법보 연마',
      cond: `${G.stageName(B.STAGE_ARTIFACT_REFINE)}에 오르면 열린다. 벼린 법보에 영력을 불어넣어 영력 생산을 늘린다`,
    };
  }
  if (peak < B.STAGE_FURNACE) {
    return { at: B.STAGE_FURNACE, name: '연단로', cond: `${G.stageName(B.STAGE_FURNACE)}에 오르면 열린다. 하계의 비동에서 길어 온 영천수로 단약을 굽는다` };
  }
  if (peak < B.STAGE_BEAST) {
    return { at: B.STAGE_BEAST, name: '영수', cond: `${G.stageName(B.STAGE_BEAST)}에 오르면 곁에 온다. 영력으로 기르고, 비무에서 함께 싸운다` };
  }
  if (peak < B.STAGE_AVATAR) {
    return { at: B.STAGE_AVATAR, name: '분신', cond: `${G.stageName(B.STAGE_AVATAR)}에 오르면 생긴다. 하계 문파를 대신 돌보며 제자를 들이고 연무장과 표국을 증축한다` };
  }
  if (peak < B.STAGE_BRANCH) {
    return { at: B.STAGE_BRANCH, name: '하계 분파', cond: `${G.stageName(B.STAGE_BRANCH)}에 오르면 열린다. 하계의 문파가 분파 열 곳을 세운다. 한 곳마다 향화가 는다` };
  }
  if (peak < B.STAGE_KALPA) {
    return { at: B.STAGE_KALPA, name: '천겁 준비', cond: `${G.stageName(B.STAGE_KALPA)}에 오르면 천겁에 대비해 호심경을 벼릴 수 있다` };
  }
  if (peak < B.STAGE_LIGHTNING_TEMPER) {
    return {
      at: B.STAGE_LIGHTNING_TEMPER,
      name: '인뢰 세례',
      cond: `${G.stageName(B.STAGE_LIGHTNING_TEMPER)}에 오르면 열린다. 천겁 번개를 영력으로 끌어내려 단련해 영력 생산을 늘린다`,
    };
  }
  if (peak < B.STAGE_TRIBULATION) {
    return { at: B.STAGE_TRIBULATION, name: '천겁', cond: `${G.stageName(B.STAGE_TRIBULATION)}에 오르면 넘길 수 있다. 선골을 얻고 연기 초입에서 다시 오른다` };
  }
  const kalpaWall = '도겁과 진선의 벽은 한 생으로 넘기 어렵다. 천겁으로 선골을 쌓으며 오른다';
  if (peak < B.STAGE_TRUE) {
    return { at: B.STAGE_TRUE, name: '천겁 자동 넘기기', cond: `${G.stageName(B.STAGE_TRUE)}에 오르면 열린다. ${kalpaWall}` };
  }
  if (peak < B.STAGE_SEAL) {
    return { at: B.STAGE_SEAL, name: '금제 수련', cond: `${G.stageName(B.STAGE_SEAL)}에 오르면 열린다. 얻은 것 하나를 봉하고 다시 올라 영력 생산을 늘린다` };
  }
  if (!G.trueSummitReached(s)) {
    return { name: '선계의 문', when: '선방 1위 격파', cond: `선방 1위를 꺾으면 열린다. 선협편의 끝이다. 선골을 쌓거나 금제를 마치면 마지막 싸움에 힘이 된다` };
  }
  if (s.seals < B.SEALS.length) {
    return { name: '남은 금제', when: `${B.SEALS.length - s.seals}개`, cond: `선계의 문이 열렸다. 금제가 ${B.SEALS.length - s.seals}개 남았다` };
  }
  return { name: '선협편의 끝', when: '수련은 이어진다', cond: '선계의 문을 열고 금제 다섯을 다 넘겼다. 수련은 이어진다' };
}
