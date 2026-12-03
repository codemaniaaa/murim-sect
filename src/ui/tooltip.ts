/**
 * 커스텀 화선지 툴팁. 브라우저 기본 title 풍선말 대신 한지 쪽지로 풀이를 띄운다.
 * 요소에는 title 대신 data-tip을 적는다. setTip()을 쓰면 열려 있는 동안 내용이 바뀌어도 곧바로 따라온다.
 */

export interface TipRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface TipSize {
  width: number;
  height: number;
}

export interface TipSpot {
  left: number;
  top: number;
  side: 'above' | 'below';
  /** 쪽지 왼쪽 끝에서 꼬리표까지의 거리(픽셀) */
  arrow: number;
}

/** 쪽지와 가리키는 요소 사이의 간격(픽셀) */
const TIP_GAP = 8;
/** 창 가장자리와의 최소 여백(픽셀) */
const TIP_MARGIN = 8;
/** 꼬리표가 쪽지 모서리에 닿지 않게 안쪽으로 두는 최소 거리(픽셀) */
const ARROW_INSET = 12;

/**
 * 툴팁을 놓을 자리를 셈한다. 기본은 요소 위쪽 가운데이고, 위쪽 자리가 모자라면 아래로 뒤집는다.
 * 가로와 세로 모두 창 밖으로 나가지 않게 밀어 넣는다.
 */
export function placeTip(target: TipRect, tip: TipSize, view: TipSize, gap = TIP_GAP, margin = TIP_MARGIN): TipSpot {
  const centerX = target.left + target.width / 2;
  const maxLeft = Math.max(margin, view.width - tip.width - margin);
  const left = Math.min(maxLeft, Math.max(margin, centerX - tip.width / 2));

  const aboveTop = target.top - tip.height - gap;
  const belowTop = target.top + target.height + gap;
  const fitsAbove = aboveTop >= margin;
  const fitsBelow = belowTop + tip.height <= view.height - margin;

  let side: 'above' | 'below' = 'above';
  let top = aboveTop;
  if (!fitsAbove && (fitsBelow || view.height - (target.top + target.height) > target.top)) {
    side = 'below';
    top = belowTop;
  }
  const maxTop = Math.max(margin, view.height - tip.height - margin);
  top = Math.min(maxTop, Math.max(margin, top));

  const inset = Math.min(ARROW_INSET, tip.width / 2);
  const arrow = Math.min(tip.width - inset, Math.max(inset, centerX - left));

  return { left, top, side, arrow };
}

export interface InkTooltip {
  /** 지금 떠 있는 툴팁의 자리를 다시 맞춘다. 요소가 숨겨졌으면 닫는다 */
  refresh(): void;
  /** 툴팁을 숨긴다 */
  hide(): void;
  /** 이벤트와 노드를 정리한다 */
  destroy(): void;
}

/** 활성 툴팁을 갱신하기 위한 콜백. 브라우저당 하나만 쓴다 */
let onTipChange: ((node: Element, text: string) => void) | null = null;

/** 요소에 툴팁 글을 적는다. 빈 문자열이면 지운다. native title은 쓰지 않는다 */
export function setTip(node: Element, text: string): void {
  const prev = node.getAttribute('data-tip') ?? '';
  if (prev === text) return;
  if (text) node.setAttribute('data-tip', text);
  else node.removeAttribute('data-tip');
  onTipChange?.(node, text);
}

/** 문서 전체에 화선지 툴팁을 붙인다. data-tip 속성이 있는 요소에 마우스를 올리거나 키보드로 초점을 두면 뜬다 */
export function attachInkTooltip(root: Document = document): InkTooltip {
  const box = root.createElement('div');
  box.className = 'ink-tip';
  box.setAttribute('role', 'tooltip');
  box.hidden = true;
  const textNode = root.createElement('span');
  textNode.className = 'ink-tip-text';
  const arrowNode = root.createElement('span');
  arrowNode.className = 'ink-tip-arrow';
  arrowNode.setAttribute('aria-hidden', 'true');
  box.append(textNode, arrowNode);
  root.body.append(box);

  let current: Element | null = null;

  const position = (target: Element) => {
    const rect = target.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      hide();
      return;
    }
    const spot = placeTip(
      { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
      { width: box.offsetWidth, height: box.offsetHeight },
      { width: window.innerWidth, height: window.innerHeight },
    );
    box.dataset.side = spot.side;
    box.style.left = `${Math.round(spot.left)}px`;
    box.style.top = `${Math.round(spot.top)}px`;
    box.style.setProperty('--tip-arrow', `${Math.round(spot.arrow)}px`);
  };

  const show = (target: Element) => {
    const text = target.getAttribute('data-tip');
    if (!text) {
      hide();
      return;
    }
    current = target;
    if (textNode.textContent !== text) textNode.textContent = text;
    box.hidden = false;
    position(target);
    box.classList.add('on');
  };

  const hide = () => {
    current = null;
    box.classList.remove('on');
    box.hidden = true;
  };

  const findHost = (node: EventTarget | null): Element | null => {
    if (!(node instanceof Element)) return null;
    return node.closest('[data-tip]');
  };

  const onPointerOver = (event: PointerEvent) => {
    // 터치 기기에서는 탭한 뒤 툴팁이 남아 화면을 가리지 않게 띄우지 않는다
    if (event.pointerType === 'touch') return;
    const host = findHost(event.target);
    if (!host) return;
    if (host !== current) show(host);
  };

  const onPointerOut = (event: PointerEvent) => {
    if (!current || event.pointerType === 'touch') return;
    const next = findHost(event.relatedTarget);
    if (next === current) return;
    if (next) show(next);
    else hide();
  };

  const onFocusIn = (event: FocusEvent) => {
    const host = findHost(event.target);
    if (!host) return;
    // 마우스 클릭으로 초점이 잡힌 경우에는 굳이 다시 띄우지 않는다
    if (host.matches(':focus-visible')) show(host);
  };

  const onFocusOut = () => {
    hide();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && current) hide();
  };

  const onDismiss = () => {
    if (current) hide();
  };

  root.addEventListener('pointerover', onPointerOver);
  root.addEventListener('pointerout', onPointerOut);
  root.addEventListener('focusin', onFocusIn);
  root.addEventListener('focusout', onFocusOut);
  root.addEventListener('pointerdown', onDismiss, true);
  root.addEventListener('scroll', onDismiss, true);
  window.addEventListener('resize', onDismiss);
  root.addEventListener('keydown', onKeyDown);

  onTipChange = (node, text) => {
    if (node !== current) return;
    if (!text) hide();
    else {
      textNode.textContent = text;
      position(node);
    }
  };

  return {
    refresh() {
      if (!current) return;
      if (!current.isConnected || (current instanceof HTMLElement && current.hidden)) {
        hide();
        return;
      }
      const text = current.getAttribute('data-tip');
      if (!text) {
        hide();
        return;
      }
      if (textNode.textContent !== text) textNode.textContent = text;
      position(current);
    },
    hide,
    destroy() {
      hide();
      onTipChange = null;
      root.removeEventListener('pointerover', onPointerOver);
      root.removeEventListener('pointerout', onPointerOut);
      root.removeEventListener('focusin', onFocusIn);
      root.removeEventListener('focusout', onFocusOut);
      root.removeEventListener('pointerdown', onDismiss, true);
      root.removeEventListener('scroll', onDismiss, true);
      window.removeEventListener('resize', onDismiss);
      root.removeEventListener('keydown', onKeyDown);
      box.remove();
    },
  };
}
