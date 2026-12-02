import * as B from '../core/balance';
import * as G from '../core/game';

/**
 * 초식 한 줄.
 * - done: 지금의 레벨로 깨친 것. 효과가 2배가 된 자리다
 * - next: 바로 다음에 깨칠 것. 무공서에도 이름이 적혀 있다
 * - later: 그 뒤의 것
 * name이 null이면 아직 이름을 모른다(화면은 '？？？'로 적는다)
 */
export interface FormRow {
  name: string | null;
  level: number;
  state: 'done' | 'next' | 'later';
}

/** 무공 한 가지의 초식을 화면이 그릴 수 있게 푼 것 */
export interface FormLadder {
  /** 초식 여섯 줄. 무공마다 여섯이다 */
  rows: FormRow[];
  /** 지금의 레벨로 깨친 초식의 수(0~6). 점을 이만큼 채운다 */
  got: number;
  /** 지금 쓰는 초식. 마지막으로 깨친 것이고 성이 올랐으면 '반박귀진 3성'처럼 적는다. 아직 없으면 null */
  current: string | null;
  /** 마지막 초식의 성. 여섯째를 깨친 것이 1이고 그 전에는 0이다 */
  mastery: number;
  /** 다음 성에 이르는 레벨. 성이 아직 없거나 끝(십이성)이면 null */
  masteryNext: number | null;
  /** 이성에 이른 레벨과 지금의 성에 이른 레벨. 아직 이성이 아니면 null */
  masterySpan: [number, number] | null;
  /** 초식과 성이 효과에 곱하는 값 */
  mult: number;
}

/**
 * 깨친 초식을 푼다. 무공서의 점과 이름, 펼친 목록이 이것 하나를 본다.
 * 초식은 깨치는 순간 무대에 이름이 한 번 뜨고는 어디에도 남지 않았다. 효과가 2배가 되는 것도 수치로만 보였다(사용자가 짚었다).
 *
 * seen은 지금까지 깨쳐 본 초식의 수다(GameState.forms). 환골탈태하면 레벨은 처음으로 돌아가도 본 이름은 남는다.
 * 그래서 이름은 본 데까지와 바로 다음 것까지 적고, 그 뒤는 가린다. 다음 것은 무공서에 이미 적혀 있어서 가릴 까닭이 없다
 */
export function formLadder(id: B.SkillId, level: number, seen: number, immortal = false): FormLadder {
  const forms = B.FORM_MILESTONES.length;
  const count = G.milestoneCount(level);
  const got = Math.min(count, forms);
  // 옛 저장에는 본 수가 적혀 있지 않을 수 있다. 지금 깨친 것보다 적게 볼 수는 없다
  const known = Math.max(seen, got);
  const rows: FormRow[] = B.FORM_MILESTONES.map((at, index) => ({
    name: index < known || index === got ? G.formName(id, index, immortal) : null,
    level: at,
    state: index < got ? 'done' : index === got ? 'next' : 'later',
  }));
  const mastery = got < forms ? 0 : count - forms + 1;
  return {
    rows,
    got,
    current: count > 0 ? G.formName(id, count - 1, immortal) : null,
    mastery,
    masteryNext: mastery > 0 ? G.nextMilestone(level) : null,
    masterySpan: mastery > 1 ? [B.MILESTONES[forms], B.MILESTONES[count - 1]] : null,
    mult: B.MILESTONE_MULT ** count,
  };
}
