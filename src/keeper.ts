/**
 * 자동 저장의 때를 정하고 결과를 받아 적는다. 브라우저 없이 시험할 수 있게 저장하는 일과 시계를 밖에서 받는다.
 */
import type { GameState } from './core/game';
import type { SaveResult } from './storage';

type Write = (state: GameState, now: number, owns: () => boolean) => Promise<SaveResult>;

export class SaveKeeper {
  /** 마지막으로 실제로 적힌 때(벽시계, 밀리초). 아직이면 0. 화면의 '저장됨 · 몇 초 전'에 쓴다 */
  savedAt: number;
  /** 저장을 부른 차례. 늦게 풀린 앞의 저장이 더 나중의 결과를 되돌리지 않게 한다 */
  private calls = 0;
  private settled = 0;

  constructor(
    private write: Write,
    private clock: () => number,
    savedAt = 0,
  ) {
    this.savedAt = savedAt;
  }

  /**
   * 지금의 벽시계로 저장한다.
   * 전에는 앞서 저장한 때보다 늦은 시각을 지어서 적었다(둘 중 큰 것 + 1). 사본의 앞뒤를 시각으로 가렸기 때문이다.
   * 그러면 기기의 시계가 앞서 있다가 돌아왔을 때 미래의 시각이 계속 적혀서, 시계가 그 시각을 따라잡을 때까지
   * 다시 열 때마다 자리를 비운 시간이 0이 됐다. 사본의 앞뒤는 저장소가 순서로 가리므로 여기서는 시계를 그대로 믿는다
   */
  save(state: GameState, owns: () => boolean): Promise<SaveResult> {
    const now = this.clock();
    const call = ++this.calls;
    return this.write(state, now, owns).then((result) => {
      if (result === 'saved') this.wrote(now, call);
      return result;
    });
  }

  /** 진행을 통째로 바꿔 적었다. 저장한 것으로 친다 */
  replaced(now: number): void {
    this.wrote(now, ++this.calls);
  }

  private wrote(now: number, call: number): void {
    if (call < this.settled) return;
    this.settled = call;
    this.savedAt = now;
  }
}
