/** 다음 해금의 쪽지는 경지 판 위에 둬서 그 아래의 행동 단추를 가리지 않는다. */
export function tooltipPosition(anchor: DOMRectReadOnly, panel: DOMRectReadOnly, note: DOMRectReadOnly,
  viewWidth: number, viewHeight: number): { left: number; top: number } {
  const edge = 8;
  const gap = 6;
  const above = panel.top - gap - note.height;
  return {
    left: Math.max(edge, Math.min(anchor.left, viewWidth - edge - note.width)),
    top: above >= edge ? above : Math.max(edge, Math.min(panel.bottom + gap, viewHeight - edge - note.height)),
  };
}

/** 설정과 강호 기록도 본문 밖에 붙으므로 문서 전체에서 쪽지 하나를 공유한다. */
export function attachTooltips(): void {
  const id = 'game-tooltip';
  if (document.getElementById(id)) return;
  const note = document.createElement('aside');
  note.id = id;
  note.setAttribute('role', 'tooltip');
  note.hidden = true;
  document.body.append(note);
  let owner: HTMLElement | null = null;
  let described: HTMLElement | null = null;
  let timer = 0;
  let frame = 0;

  function close() {
    window.clearTimeout(timer);
    cancelAnimationFrame(frame);
    if (described) {
      const rest = (described.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(key => key && key !== id);
      if (rest.length) described.setAttribute('aria-describedby', rest.join(' '));
      else described.removeAttribute('aria-describedby');
    }
    owner = null;
    described = null;
    note.hidden = true;
  }

  function paint() {
    const text = owner?.dataset.tooltip;
    if (!owner || !text || !owner.isConnected || !owner.getClientRects().length || owner.closest('[inert]')) {
      close();
      return;
    }
    if (note.textContent !== text) note.textContent = text;
    note.hidden = false;
    const anchor = owner.getBoundingClientRect();
    const panel = owner.matches('[data-id="realm-next"]') ? owner.closest('.sheet') : null;
    const { left, top } = tooltipPosition(anchor, panel?.getBoundingClientRect() ?? anchor,
      note.getBoundingClientRect(), document.documentElement.clientWidth, window.innerHeight);
    if (note.style.left !== left + 'px') note.style.left = left + 'px';
    if (note.style.top !== top + 'px') note.style.top = top + 'px';
    // 기연의 남은 초나 무공의 다음 단계는 가리킨 채로도 바뀐다.
    frame = requestAnimationFrame(paint);
  }

  function source(node: EventTarget | null) {
    return node instanceof Element ? node.closest<HTMLElement>('[data-tooltip]:not([data-tooltip=""])') : null;
  }

  function open(target: HTMLElement, control: HTMLElement, delay: number) {
    close();
    owner = target;
    timer = window.setTimeout(() => {
      const refs = (control.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);
      control.setAttribute('aria-describedby', [...new Set([...refs, id])].join(' '));
      described = control;
      paint();
    }, delay);
  }

  document.addEventListener('pointerover', event => {
    const target = source(event.target);
    if (event.pointerType !== 'touch' && target && target !== owner) open(target, target, 350);
  });
  document.addEventListener('pointerout', event => {
    if (event.pointerType !== 'touch' && owner && source(event.target) === owner && source(event.relatedTarget) !== owner) close();
  });
  document.addEventListener('focusin', event => {
    const target = source(event.target);
    if (target && event.target instanceof HTMLElement && event.target.matches(':focus-visible')) {
      open(target, event.target, 0);
    }
  });
  document.addEventListener('focusout', event => {
    if (owner && source(event.target) === owner) close();
  });
  document.addEventListener('pointerdown', event => {
    const target = source(event.target);
    if (event.pointerType === 'touch' && target?.matches('[tabindex="0"]:not(button)') && owner !== target) {
      open(target, target, 0);
    } else close();
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !owner) return;
    if (!note.hidden) event.stopPropagation();
    close();
  }, true);
  document.addEventListener('scroll', close, true);
  window.addEventListener('blur', close);
}
