/** 화면이 좁을 때도 같은 서랍과 같은 구매 단추를 쓴다. */
export function bindMainScreen(root: HTMLElement, drawerButton: HTMLButtonElement) {
  const drawer = root.querySelector<HTMLDialogElement>('.drawer-dialog')!;
  const side = root.querySelector<HTMLElement>('.right')!;
  const layout = side.parentElement!;
  const isCompact = () => root.clientWidth <= 58 * parseFloat(getComputedStyle(document.documentElement).fontSize);

  const closeDrawer = () => {
    if (drawer.open) drawer.close();
    if (side.parentElement === drawer) layout.append(side);
    drawerButton.setAttribute('aria-expanded', 'false');
  };
  drawerButton.addEventListener('click', () => {
    if (!isCompact() || drawer.open) return;
    drawer.append(side);
    drawer.showModal();
    drawerButton.setAttribute('aria-expanded', 'true');
    drawer.querySelector('button')!.focus();
  });
  drawer.querySelector('button')!.addEventListener('click', closeDrawer);
  drawer.addEventListener('cancel', event => {
    event.preventDefault();
    const note = [...drawer.querySelectorAll<HTMLButtonElement>('button.info[aria-expanded="true"]')]
      .find(button => button.getClientRects().length > 0);
    if (note) {
      note.click();
      note.focus();
    } else closeDrawer();
  });
  drawer.addEventListener('close', () => {
    if (!drawer.open) closeDrawer();
  });
  drawer.addEventListener('click', event => {
    if (event.target !== drawer) return;
    const box = drawer.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) closeDrawer();
  });
  const syncLayout = () => {
    const compact = isCompact();
    document.body.classList.toggle('compact-ui', compact);
    if (!compact && drawer.open) {
      closeDrawer();
      side.querySelector<HTMLElement>('[data-tab].on')?.focus({ preventScroll: true });
    }
  };
  syncLayout();
  const size = new ResizeObserver(syncLayout);
  size.observe(root);
  size.observe(root.querySelector('.brand')!);
  cycleFocus(drawer);
  return drawer;
}

/** 브라우저의 주소창까지 포커스가 빠져나가지 않게 맨 앞과 맨 뒤를 잇는다. */
export function cycleFocus(dialog: HTMLDialogElement): void {
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const controls = [...dialog.querySelectorAll<HTMLElement>('button:enabled, input:enabled, select:enabled, textarea:enabled, a[href], [tabindex="0"]')]
      .filter(node => node.tabIndex >= 0 && node.getClientRects().length > 0);
    if (!controls.length) return;
    const first = controls[0], last = controls[controls.length - 1];
    if (document.activeElement === (event.shiftKey ? first : last)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  });
}
