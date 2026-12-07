import { describe, expect, it } from 'vitest';
import * as B from '../core/balance';
import * as G from '../core/game';
import { getNotation, setNotation } from '../core/format';
import { LADDER_MAX, ladderLive, ladderShape, ladderSteps } from './ladder';

function immortalState(stage: number): G.GameState {
  const s = G.createState();
  s.ascended = true;
  s.stage = stage;
  s.peak = stage;
  s.skills.mentalArt = 50;
  return s;
}

describe('경지 해금 사다리(ladderSteps)', () => {
  it('연기 초입에서 축기 초입까지 세 마디를 순서대로 만들고 지금 마디의 요구량을 담는다', () => {
    const s = immortalState(B.IMMORTAL_STAGE);
    const req0 = G.breakRequirement(B.IMMORTAL_STAGE)!;
    const req1 = G.breakRequirement(B.IMMORTAL_STAGE + 1)!;
    const req2 = G.breakRequirement(B.IMMORTAL_STAGE + 2)!;
    s.qi = req0.qi * 0.2;
    s.fame = req0.fame * 0.4;

    const view = ladderSteps(s, B.IMMORTAL_STAGE, B.STAGE_ARTIFACT);
    expect(view.startLabel).toBe('연기 초입');
    expect(view.skipped).toBe(0);
    expect(view.steps).toHaveLength(3);
    expect(view.steps.map((step) => step.label)).toEqual(['연기 숙련', '연기 대성', '축기 초입']);
    expect(view.steps.map((step) => step.state)).toEqual(['current', 'upcoming', 'upcoming']);
    expect(view.steps.map((step) => step.reqQi)).toEqual([req0.qi, req1.qi, req2.qi]);
    expect(view.steps[0].progress).toBeCloseTo(0.3, 5);
    expect(view.steps[1].progress).toBe(0);
    expect(view.current).not.toBeNull();
    expect(view.current!.fromLabel).toBe('연기 초입');
    expect(view.current!.toLabel).toBe('연기 숙련');
    expect(view.current!.reqQi).toBe(req0.qi);
    expect(view.current!.reqFame).toBe(req0.fame);
  });

  it('돌파한 앞 마디는 done(진척 1)으로 차고 다음 마디가 current가 된다', () => {
    const s = immortalState(B.IMMORTAL_STAGE + 1);
    const view = ladderSteps(s, B.IMMORTAL_STAGE, B.STAGE_ARTIFACT);
    expect(view.steps.map((step) => step.state)).toEqual(['done', 'current', 'upcoming']);
    expect(view.steps[0].progress).toBe(1);
    expect(view.current!.fromLabel).toBe('연기 숙련');
    expect(view.current!.toLabel).toBe('연기 대성');
  });

  it('마디가 여섯을 넘으면 목표에 가까운 마지막 여섯 마디만 담고 생략 수를 적는다', () => {
    const s = G.createState();
    s.stage = B.STAGE_WEAPON;
    s.peak = B.STAGE_WEAPON;
    // 비동 해금(7 -> 15)은 8마디이므로 마지막 6마디(9 -> 15)만 담는다
    const view = ladderSteps(s, B.STAGE_WEAPON, B.STAGE_CAVE);
    expect(view.steps).toHaveLength(LADDER_MAX);
    expect(view.skipped).toBe(B.STAGE_CAVE - B.STAGE_WEAPON - LADDER_MAX);
    expect(view.steps[0].from).toBe(B.STAGE_CAVE - LADDER_MAX);
    expect(view.steps[view.steps.length - 1].to).toBe(B.STAGE_CAVE);
    expect(view.steps.every((step) => step.state === 'upcoming')).toBe(true);
    // 생략된 앞 구간에 있더라도 지금 돌파 정보는 보여 준다
    expect(view.current?.from).toBe(B.STAGE_WEAPON);
  });

  it('등선 전 선부처럼 아직 시작 경지에 이르지 못한 구간은 모두 upcoming이고 current는 null이다', () => {
    const s = G.createState();
    s.stage = B.STAGE_LAST;
    s.peak = B.STAGE_LAST;
    const view = ladderSteps(s, B.IMMORTAL_STAGE, B.STAGE_ARTIFACT);
    expect(view.steps).toHaveLength(3);
    expect(view.steps.every((step) => step.state === 'upcoming')).toBe(true);
    expect(view.current).toBeNull();
  });
});

describe('사다리의 짜임과 갈아 적는 값(ladderShape, ladderLive)', () => {
  const view = (s: G.GameState) => ladderSteps(s, B.IMMORTAL_STAGE, B.STAGE_ARTIFACT);

  it('영력만 쌓이면 짜임은 그대로다. 틀을 다시 짓지 않고 수치만 고쳐 적는다', () => {
    const s = immortalState(B.IMMORTAL_STAGE);
    const req = G.breakRequirement(B.IMMORTAL_STAGE)!;
    const shapes = new Set<string>();
    const fills = new Set<string>();
    const amounts = new Set<string>();
    // 사다리를 펼쳐 둔 3초 동안 화면은 서른 번쯤 갱신된다. 그때마다 틀이 통째로 갈렸었다
    for (let i = 0; i < 30; i++) {
      s.qi = req.qi * (0.2 + i * 0.02);
      s.fame = req.fame * (0.2 + i * 0.02);
      const v = view(s);
      shapes.add(ladderShape('immortal', v));
      const live = ladderLive(v);
      fills.add(live.fills[0]);
      amounts.add(live.qi);
    }
    expect(shapes.size).toBe(1);
    // 바뀌는 것은 갈아 적는 값에만 담긴다
    expect(fills.size).toBe(30);
    expect(amounts.size).toBeGreaterThan(1);
  });

  it('돌파해서 지금 마디가 넘어가면 짜임이 달라진다', () => {
    const before = ladderShape('immortal', view(immortalState(B.IMMORTAL_STAGE)));
    const after = ladderShape('immortal', view(immortalState(B.IMMORTAL_STAGE + 1)));
    expect(after).not.toBe(before);
  });

  it('다른 책갈피의 사다리는 마디가 같아 보여도 짜임이 다르다. 끝에 놓는 그림과 이름이 다르다', () => {
    const v = view(immortalState(B.IMMORTAL_STAGE));
    expect(ladderShape('immortal', v)).not.toBe(ladderShape('cave', v));
  });

  it('숫자 표기를 바꾸면 틀에 적힌 드는 양이 달라지므로 짜임도 달라진다', () => {
    const v = view(immortalState(B.IMMORTAL_STAGE));
    const kept = getNotation();
    try {
      setNotation('units');
      const units = ladderShape('immortal', v);
      setNotation('exp');
      expect(ladderShape('immortal', v)).not.toBe(units);
    } finally {
      setNotation(kept);
    }
  });

  it('갈아 적는 값은 마디마다의 막대와 지금 마디의 쌓인 양, 남은 시간이다', () => {
    const s = immortalState(B.IMMORTAL_STAGE);
    const req = G.breakRequirement(B.IMMORTAL_STAGE)!;
    s.qi = req.qi * 0.5;
    s.fame = req.fame * 3;
    const v = view(s);
    const live = ladderLive(v);
    expect(live.fills).toHaveLength(v.steps.length);
    expect(live.fills[0]).toBe(v.steps[0].progress.toFixed(3));
    expect(live.fills.slice(1)).toEqual(['0.000', '0.000']);
    // 쌓인 양은 드는 양을 넘겨 적지 않는다
    const [have, need] = live.fame.split(' / ');
    expect(have).toBe(need);
    expect(live.qi.split(' / ')).toHaveLength(2);
    expect(live.eta).toBe(v.current!.eta ?? '');
  });

  it('지금 마디가 없으면(등선 전의 선부) 갈아 적을 수치가 비어 있다', () => {
    const s = G.createState();
    s.stage = B.STAGE_LAST;
    s.peak = B.STAGE_LAST;
    const v = view(s);
    expect(ladderLive(v)).toEqual({ fills: ['0.000', '0.000', '0.000'], qi: '', fame: '', eta: '' });
    expect(ladderShape('immortal', v)).toContain('none');
  });
});
