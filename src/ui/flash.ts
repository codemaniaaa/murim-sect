/**
 * 잠깐 떴다가 걷히는 것(무대 가운데의 알림).
 * 걷을 때 연출의 이름을 떼는 것과 숨기는 것을 한 타이머에서 함께 한다.
 * 이름만 타이머가 떼고 숨기는 것을 다음 화면 갱신에 맡겼더니, 그 사이(34ms쯤)에 알림이 연출 없이 온전히 드러나 번쩍였다.
 * 연출은 끝에서 투명해지는데, 이름을 떼면 그 투명함도 함께 떨어지기 때문이다
 */

/** 알림의 요소에서 쓰는 것만 추린 것. 시험에서는 대역을 넣는다 */
export interface FlashNode {
  /** 여기서는 참과 거짓만 적는다. 브라우저의 요소는 'until-found'도 받아서 형이 그만큼 넓다 */
  hidden: boolean | string;
  classList: { add(name: string): void; remove(name: string): void };
  /** 읽으면 배치를 다시 셈한다. 이름을 뗐다 붙이는 사이에 읽어야 연출이 처음부터 다시 돈다 */
  readonly offsetWidth: number;
}

/** 타이머를 거는 곳. 브라우저에서는 window다 */
export interface FlashClock {
  setTimeout(run: () => void, ms: number): number;
  clearTimeout(id: number): void;
}

export interface Flash {
  /** ms 동안 띄운다. 떠 있는 중에 다시 부르면 처음부터 다시 띄우고, 앞의 타이머는 지운다 */
  show(ms: number): void;
  /** 바로 걷는다 */
  hide(): void;
}

export function createFlash(node: FlashNode, name: string, clock: FlashClock = window): Flash {
  let timer = 0;
  const hide = () => {
    clock.clearTimeout(timer);
    timer = 0;
    // 숨기는 것이 먼저다. 둘 사이에 화면이 그려질 틈은 없지만, 차례가 바뀌어도 드러난 채로 남는 일이 없게 한다
    node.hidden = true;
    node.classList.remove(name);
  };
  return {
    show(ms) {
      clock.clearTimeout(timer);
      node.hidden = false;
      node.classList.remove(name);
      void node.offsetWidth;
      node.classList.add(name);
      timer = clock.setTimeout(hide, ms);
    },
    hide,
  };
}
