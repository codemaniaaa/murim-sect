/** 대화창을 둘러싼 화면만 잠근다. 아래에 이미 열려 있던 창의 잠금은 그대로 돌려준다. */
export function lockSiblings(panel: HTMLElement): () => void {
  const background = Array.from(panel.parentElement!.children).filter(
    (node): node is HTMLElement => node instanceof HTMLElement && node !== panel && !node.inert,
  );
  for (const node of background) node.inert = true;
  return () => {
    for (const node of background) node.inert = false;
  };
}

/** 열린 책갈피에서 지금 보이는 조작만 따라 양 끝을 잇는다. */
export function cycleTab(event: KeyboardEvent, panel: HTMLElement): void {
  if (event.key !== 'Tab') return;
  const controls = Array.from(panel.querySelectorAll<HTMLElement>('button, input, select, textarea, a[href], summary, [tabindex]')).filter(
    (node) =>
      node.tabIndex >= 0 &&
      !node.hidden &&
      !node.matches(':disabled') &&
      !node.closest('[hidden]') &&
      !node.closest('[inert]') &&
      node.getClientRects().length > 0,
  );
  if (controls.length === 0) {
    event.preventDefault();
    return;
  }
  const first = controls[0];
  const last = controls.at(-1);
  const active = document.activeElement;
  if (active === (event.shiftKey ? first : last) || active === panel || !panel.contains(active)) {
    event.preventDefault();
    (event.shiftKey ? last : first)?.focus();
  }
}

/** 수집 기록(업적·화첩)의 본문을 통째로 갈아 끼우기 직전에 짚고 있던 조작. */
export type CollectionFocusSnapshot =
  | { kind: 'ach-claim'; id: string; cardIndex: number }
  | { kind: 'ach-equip'; id: string; cardIndex: number }
  | { kind: 'ach-claim-all' }
  | { kind: 'codex-claim' }
  | { kind: 'folio'; key: 'folioFilter' | 'folioView'; value: string }
  | { kind: 'other' };

function isEnabledControl(node: HTMLElement): boolean {
  return (
    node.tabIndex >= 0 &&
    !node.hidden &&
    !(node as HTMLButtonElement).disabled &&
    !node.matches(':disabled') &&
    !node.closest('[hidden]') &&
    !node.closest('[inert]')
  );
}

function findEnabled(container: HTMLElement, selector: string, predicate?: (el: HTMLElement) => boolean): HTMLElement | null {
  for (const el of container.querySelectorAll<HTMLElement>(selector)) {
    if (!isEnabledControl(el)) continue;
    if (!predicate || predicate(el)) return el;
  }
  return null;
}

function cardActionButton(container: HTMLElement, cardIndex: number, selector = '.ach-btn'): HTMLElement | null {
  if (cardIndex < 0) return null;
  const card = container.querySelectorAll<HTMLElement>('.ach-card')[cardIndex];
  if (!card) return null;
  return findEnabled(card, selector);
}

function nextClaimButton(container: HTMLElement, fromCardIndex: number): HTMLElement | null {
  const cards = Array.from(container.querySelectorAll<HTMLElement>('.ach-card'));
  if (fromCardIndex >= 0) {
    for (let i = fromCardIndex; i < cards.length; i++) {
      const btn = findEnabled(cards[i], '[data-ach-claim]');
      if (btn) return btn;
    }
  }
  return findEnabled(container, '[data-ach-claim]');
}

/** 수집 화면의 마크업을 갈아 끼우기 전에 컨테이너 안의 포커스 대상을 기록한다. */
export function captureCollectionFocus(container: HTMLElement): CollectionFocusSnapshot | null {
  const active = document.activeElement;
  if (!(active instanceof HTMLElement) || !container.contains(active)) return null;

  for (const key of ['folioFilter', 'folioView'] as const) {
    const value = active.dataset[key];
    if (value) return { kind: 'folio', key, value };
  }
  const claimBtn = active.closest<HTMLElement>('[data-ach-claim]');
  if (claimBtn && container.contains(claimBtn)) {
    const cards = Array.from(container.querySelectorAll('.ach-card'));
    const card = claimBtn.closest('.ach-card');
    return {
      kind: 'ach-claim',
      id: claimBtn.dataset.achClaim ?? '',
      cardIndex: card ? cards.indexOf(card) : -1,
    };
  }

  const equipBtn = active.closest<HTMLElement>('[data-ach-equip]');
  if (equipBtn && container.contains(equipBtn)) {
    const cards = Array.from(container.querySelectorAll('.ach-card'));
    const card = equipBtn.closest('.ach-card');
    return {
      kind: 'ach-equip',
      id: equipBtn.dataset.achEquip ?? '',
      cardIndex: card ? cards.indexOf(card) : -1,
    };
  }

  const claimAllBtn = active.closest<HTMLElement>('[data-ach-claim-all]');
  if (claimAllBtn && container.contains(claimAllBtn)) {
    return { kind: 'ach-claim-all' };
  }

  const codexBtn = active.closest<HTMLElement>('[data-codex-claim]');
  if (codexBtn && container.contains(codexBtn)) {
    return { kind: 'codex-claim' };
  }

  return { kind: 'other' };
}

/** 갈아 끼운 수집 화면에서 수령·장착 흐름이 끊기지 않도록 포커스를 되돌린다. */
export function restoreCollectionFocus(
  container: HTMLElement,
  snapshot: CollectionFocusSnapshot | null,
  fallback?: HTMLElement | null,
): HTMLElement | null {
  if (!snapshot) return null;
  let target: HTMLElement | null = null;

  if (snapshot.kind === 'folio') {
    target = findEnabled(container, 'button', el => el.dataset[snapshot.key] === snapshot.value);
  } else if (snapshot.kind === 'ach-claim') {
    target =
      (snapshot.id ? findEnabled(container, '[data-ach-claim]', (el) => el.dataset.achClaim === snapshot.id) : null) ??
      (snapshot.id ? findEnabled(container, '[data-ach-equip]', (el) => el.dataset.achEquip === snapshot.id) : null) ??
      cardActionButton(container, snapshot.cardIndex, '[data-ach-equip]') ??
      cardActionButton(container, snapshot.cardIndex, '.ach-btn') ??
      nextClaimButton(container, snapshot.cardIndex) ??
      findEnabled(container, '[data-ach-claim-all]') ??
      findEnabled(container, '.ach-btn') ??
      findEnabled(container, 'button');
  } else if (snapshot.kind === 'ach-equip') {
    target =
      cardActionButton(container, snapshot.cardIndex, '[data-ach-equip]') ??
      (snapshot.id ? findEnabled(container, '[data-ach-equip]', (el) => el.dataset.achEquip === snapshot.id) : null) ??
      cardActionButton(container, snapshot.cardIndex, '.ach-btn') ??
      findEnabled(container, '.ach-btn') ??
      findEnabled(container, 'button');
  } else if (snapshot.kind === 'ach-claim-all') {
    target =
      findEnabled(container, '[data-ach-claim-all]') ??
      findEnabled(container, '.ach-btn') ??
      findEnabled(container, 'button');
  } else if (snapshot.kind === 'codex-claim') {
    target = findEnabled(container, '[data-codex-claim]') ?? (fallback ? null : findEnabled(container, 'button'));
  } else {
    target = findEnabled(container, 'button');
  }

  const finalTarget = target ?? (fallback && isEnabledControl(fallback) ? fallback : null);
  if (finalTarget) focusInView(finalTarget);
  return finalTarget;
}

/** 화면에서의 네모 자리 */
export interface Box {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** target이 view 안에 다 들어와 있는가. 반 픽셀의 어긋남은 들어온 것으로 본다 */
export function fitsInside(target: Box, view: Box): boolean {
  const slack = 0.5;
  return (
    target.top >= view.top - slack &&
    target.bottom <= view.bottom + slack &&
    target.left >= view.left - slack &&
    target.right <= view.right + slack
  );
}

/** 대상을 둘러싼 굴리는 칸들과 창이 함께 보여 주는 자리. 칸마다 굴리는 쪽으로만 자른다 */
function shownBox(target: HTMLElement): Box {
  const root = document.documentElement;
  const box: Box = { top: 0, left: 0, right: root.clientWidth, bottom: root.clientHeight };
  for (let node = target.parentElement; node && node !== document.body && node !== root; node = node.parentElement) {
    const style = getComputedStyle(node);
    const rect = node.getBoundingClientRect();
    if (style.overflowY !== 'visible') {
      const top = rect.top + node.clientTop;
      box.top = Math.max(box.top, top);
      box.bottom = Math.min(box.bottom, top + node.clientHeight);
    }
    if (style.overflowX !== 'visible') {
      const left = rect.left + node.clientLeft;
      box.left = Math.max(box.left, left);
      box.right = Math.min(box.right, left + node.clientWidth);
    }
  }
  return box;
}

/**
 * 조작을 짚고, 굴려야 보이는 자리에 있으면 보이는 데까지만 굴린다.
 * 굴리지 않고 짚기만 하면 좁은 화면(360×640)에서 '모두 받기' 뒤의 포커스가 화면 아래의 '칭호 장착'으로 가서,
 * Enter를 한 번 더 누르면 보이지 않는 칭호가 달렸다. 이미 다 보이면 건드리지 않아서 보던 자리가 튀지 않는다
 */
export function focusInView(target: HTMLElement): void {
  target.focus({ preventScroll: true });
  if (!fitsInside(target.getBoundingClientRect(), shownBox(target))) target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

/** 본문을 갈아 끼우면서 컨테이너 안에 있던 포커스를 알맞은 다음 조작으로 옮긴다. */
export function replaceWithFocus(container: HTMLElement, html: string, fallback?: HTMLElement | null): HTMLElement | null {
  const snapshot = captureCollectionFocus(container);
  container.innerHTML = html;
  return restoreCollectionFocus(container, snapshot, fallback);
}

/**
 * 펼친 칸의 제목을 짚고, 그 칸을 품은 틀을 보이는 데까지 굴린다.
 * 칸을 편 단추에 포커스를 남겨 두면, Tab을 한 번 누를 때 브라우저가 그 단추 다음의 조작을 보이려고 화면을 되돌린다.
 * 좁은 화면(360×640의 200%)에서 '다음 해금'을 Enter로 눌러 편 사다리가 그렇게 화면 밖으로 밀려났다.
 * 짚을 때는 브라우저가 제목을 한가운데로 끌어오지 않게 하고, 굴리는 것은 틀을 기준으로 한다.
 * 틀에는 위에 붙어 따라다니는 줄(책갈피)까지 품은 것을 넘긴다. 칸만 창 위에 맞추면 제목이 그 줄 밑에 가린다.
 * 틀이 보이는 자리보다 길면 제목이 있는 위쪽을 맞춘다. 가까운 쪽에 맞추면 틀이 창에 걸쳐 있을 때 제목이 창 위에 남는다
 */
export function focusOpened(title: HTMLElement, frame: HTMLElement, smooth = false): void {
  title.focus({ preventScroll: true });
  // 틀이 제 안에서 굴러 있으면 처음으로 돌린다. 제목은 틀의 맨 위쪽에 있다
  if (frame.scrollTop > 0) frame.scrollTop = 0;
  const rect = frame.getBoundingClientRect();
  const view = shownBox(frame);
  const tall = rect.bottom - rect.top > view.bottom - view.top;
  frame.scrollIntoView({ block: tall ? 'start' : 'nearest', behavior: smooth ? 'smooth' : 'auto' });
}
