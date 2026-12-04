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
  const controls = Array.from(panel.querySelectorAll<HTMLElement>('button, input, select, textarea, a[href], [tabindex]'))
    .filter((node) => node.tabIndex >= 0 && !node.matches(':disabled') && !node.closest('[inert]') && node.getClientRects().length > 0);
  const first = controls[0];
  const last = controls.at(-1);
  const active = document.activeElement;
  if (active === (event.shiftKey ? first : last) || active === panel || !panel.contains(active)) {
    event.preventDefault();
    (event.shiftKey ? last : first)?.focus();
  }
}
