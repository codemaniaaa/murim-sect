/**
 * 자동 저장의 때를 정하고 결과를 받아 적는다. 브라우저 없이 시험할 수 있게 저장하는 일과 시계를 밖에서 받는다.
 */
import type { GameState } from './core/game';
import type { SaveResult } from './storage';

type Write = (state: GameState, now: number, owns: () => boolean) => Promise<SaveResult>;

/**
 * 저장의 결과 가운데 화면에 알릴 일.
 * failing은 두 저장소 모두에 적지 못하기 시작한 것, restored는 그러다 다시 적힌 것,
 * held는 덮으면 안 되는 사본이 있어서 저장을 멈춘 것이다
 */
export type SaveNotice = 'failing' | 'restored' | 'held';

export class SaveKeeper {
  /** 마지막으로 실제로 적힌 때(벽시계, 밀리초). 아직이면 0. 화면의 '저장됨 · 몇 초 전'에 쓴다 */
  savedAt: number;
  /** 두 저장소 모두에 적지 못하고 있는가. 한 곳에라도 적히면 풀린다 */
  failing = false;
  /** 저장을 부른 차례. 늦게 풀린 앞의 저장이 더 나중의 결과를 되돌리지 않게 한다 */
  private calls = 0;
  private settled = 0;
  private heldTold = false;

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
   *
   * 알릴 일이 생겼으면 그것을 돌려준다. 실패는 시작될 때 한 번만 알린다. 10초마다 같은 말을 되풀이하지 않는다.
   * 전에는 두 곳 모두 적지 못해도 아무 말이 없어서, 창을 닫고서야 그 뒤의 수련을 잃은 것을 알았다
   */
  save(state: GameState, owns: () => boolean): Promise<SaveNotice | null> {
    const now = this.clock();
    const call = ++this.calls;
    return this.write(state, now, owns).then((result) => this.settle(result, now, call));
  }

  /** 진행을 통째로 바꿔 적었다. 저장한 것으로 친다 */
  replaced(now: number): SaveNotice | null {
    return this.settle('saved', now, ++this.calls);
  }

  private settle(result: SaveResult, now: number, call: number): SaveNotice | null {
    // 다른 창이 진행을 맡아서 적지 않았다. 저장소가 고장 난 것이 아니다
    if (result === 'yielded') return null;
    if (result === 'held') {
      if (this.heldTold) return null;
      this.heldTold = true;
      return 'held';
    }
    // 늦게 풀린 앞의 저장은 버린다. 더 나중의 저장이 이미 지금의 사정을 알려 주었다
    if (call < this.settled) return null;
    this.settled = call;
    if (result === 'failed') {
      if (this.failing) return null;
      this.failing = true;
      return 'failing';
    }
    this.savedAt = now;
    if (!this.failing) return null;
    this.failing = false;
    return 'restored';
  }
}
