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
  const controls = Array.from(panel.querySelectorAll<HTMLElement>('button, input, select, textarea, a[href], [tabindex]')).filter(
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

  if (snapshot.kind === 'ach-claim') {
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
    target = findEnabled(container, '[data-codex-claim]') ?? findEnabled(container, 'button');
  } else {
    target = findEnabled(container, 'button');
  }

  const finalTarget = target ?? (fallback && isEnabledControl(fallback) ? fallback : null);
  finalTarget?.focus({ preventScroll: true });
  return finalTarget;
}

/** 본문을 갈아 끼우면서 컨테이너 안에 있던 포커스를 알맞은 다음 조작으로 옮긴다. */
export function replaceWithFocus(container: HTMLElement, html: string, fallback?: HTMLElement | null): HTMLElement | null {
  const snapshot = captureCollectionFocus(container);
  container.innerHTML = html;
  return restoreCollectionFocus(container, snapshot, fallback);
}
