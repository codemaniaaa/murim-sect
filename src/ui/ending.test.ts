import { afterEach, describe, expect, it, vi } from 'vitest';
import { STAMP_MS } from '../timing';
import { showEnding, type EndingInfo } from './ending';

type Listener = { fn: (e: unknown) => void; capture: boolean };

/** ending.ts의 모달 포커스·잠금·복귀 동작을 Node에서 검증하기 위한 경량 DOM 대역 */
class FakeElement {
  readonly tagName: string;
  parentElement: FakeElement | null = null;
  children: FakeElement[] = [];
  attributes = new Map<string, string>();
  style: Record<string, string> = {};
  scrollTop = 0;
  scrollHeight = 800;
  clientHeight = 300;
  offsetWidth = 100;
  animate?: (...args: unknown[]) => { onfinish: (() => void) | null; cancel: () => void };
  private listeners = new Map<string, Listener[]>();
  private doc: FakeDocument;

  constructor(doc: FakeDocument, tag: string) {
    this.doc = doc;
    this.tagName = tag.toUpperCase();
  }

  get isConnected(): boolean {
    let cur: FakeElement | null = this;
    while (cur) {
      if (cur === this.doc.body) return true;
      cur = cur.parentElement;
    }
    return false;
  }

  get className(): string {
    return this.attributes.get('class') ?? '';
  }

  set className(value: string) {
    if (value) this.attributes.set('class', value);
    else this.attributes.delete('class');
  }

  get classList() {
    const list = () => this.className.split(/\s+/).filter(Boolean);
    return {
      add: (...names: string[]) => {
        const set = new Set(list());
        for (const n of names) set.add(n);
        this.className = [...set].join(' ');
      },
      remove: (...names: string[]) => {
        const drop = new Set(names);
        this.className = list().filter((n) => !drop.has(n)).join(' ');
      },
      contains: (name: string) => list().includes(name),
      toggle: (name: string, force: boolean) => force ? this.classList.add(name) : this.classList.remove(name),
    };
  }

  get hidden(): boolean {
    return this.attributes.has('hidden');
  }

  set hidden(value: boolean) {
    if (value) {
      this.attributes.set('hidden', '');
      if (this.doc.activeElement && this.contains(this.doc.activeElement)) {
        this.doc.activeElement = this.doc.body;
      }
    } else {
      this.attributes.delete('hidden');
    }
  }

  get disabled(): boolean {
    return this.attributes.has('disabled');
  }

  get inert(): boolean {
    return this.attributes.has('inert');
  }

  set inert(value: boolean) {
    if (value) this.attributes.set('inert', '');
    else this.attributes.delete('inert');
  }

  get tabIndex(): number {
    const raw = this.attributes.get('tabindex');
    if (raw !== undefined) {
      const parsed = Number.parseInt(raw, 10);
      return Number.isNaN(parsed) ? -1 : parsed;
    }
    if (['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA'].includes(this.tagName)) return 0;
    if (this.tagName === 'A' && this.attributes.has('href')) return 0;
    return -1;
  }

  set tabIndex(value: number) {
    this.attributes.set('tabindex', String(value));
  }

  get dataset(): Record<string, string | undefined> {
    return new Proxy<Record<string, string | undefined>>(
      {},
      {
        get: (_, prop: string) => {
          const kebab = prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
          return this.attributes.get(`data-${kebab}`);
        },
      },
    );
  }

  setAttribute(name: string, value: string): void {
    this.attributes.set(name.toLowerCase(), value);
  }

  getAttribute(name: string): string | null {
    return this.attributes.get(name.toLowerCase()) ?? null;
  }

  appendChild(child: FakeElement): FakeElement {
    if (child.parentElement) child.remove();
    child.parentElement = this;
    this.children.push(child);
    return child;
  }

  remove(): void {
    if (!this.parentElement) return;
    if (this.doc.activeElement && this.contains(this.doc.activeElement)) {
      this.doc.activeElement = this.doc.body;
    }
    this.parentElement.children = this.parentElement.children.filter((c) => c !== this);
    this.parentElement = null;
  }

  contains(target: FakeElement | null): boolean {
    let cur = target;
    while (cur) {
      if (cur === this) return true;
      cur = cur.parentElement;
    }
    return false;
  }

  set innerHTML(html: string) {
    for (const c of this.children) c.parentElement = null;
    this.children = [];
    parseHtmlInto(this.doc, this, html);
  }

  focus(): void {
    if (!this.isConnected || this.hidden || this.disabled || this.closest('[hidden]') || this.closest('[inert]')) return;
    this.doc.activeElement = this;
  }

  getClientRects(): unknown[] {
    if (!this.isConnected || this.hidden || this.closest('[hidden]')) return [];
    return [{ width: 10, height: 10 }];
  }

  addEventListener(type: string, fn: (e: unknown) => void, options?: boolean | AddEventListenerOptions): void {
    const capture = typeof options === 'boolean' ? options : Boolean(options?.capture);
    const list = this.listeners.get(type) ?? [];
    list.push({ fn, capture });
    this.listeners.set(type, list);
  }

  removeEventListener(type: string, fn: (e: unknown) => void, options?: boolean | AddEventListenerOptions): void {
    const capture = typeof options === 'boolean' ? options : Boolean(options?.capture);
    const list = this.listeners.get(type);
    if (!list) return;
    this.listeners.set(
      type,
      list.filter((l) => l.fn !== fn || l.capture !== capture),
    );
  }

  dispatchEvent(event: { type: string; target?: FakeElement }): void {
    event.target = this;
    let cur: FakeElement | null = this;
    while (cur) {
      for (const l of [...(cur.listeners.get(event.type) ?? [])]) {
        l.fn(event);
      }
      cur = cur.parentElement;
    }
  }

  click(): void {
    this.dispatchEvent({ type: 'click' });
  }

  matches(selector: string): boolean {
    return selector.split(',').some((part) => matchCompound(this, part.trim()));
  }

  closest(selector: string): FakeElement | null {
    let cur: FakeElement | null = this;
    while (cur) {
      if (cur.matches(selector)) return cur;
      cur = cur.parentElement;
    }
    return null;
  }

  querySelector(selector: string): FakeElement | null {
    return this.querySelectorAll(selector)[0] ?? null;
  }

  querySelectorAll(selector: string): FakeElement[] {
    const out: FakeElement[] = [];
    const walk = (node: FakeElement) => {
      for (const child of node.children) {
        if (child.matches(selector)) out.push(child);
        walk(child);
      }
    };
    walk(this);
    return out;
  }
}

function matchCompound(el: FakeElement, selector: string): boolean {
  if (!selector) return false;
  let rest = selector;
  const tagMatch = rest.match(/^[a-zA-Z0-9-]+/);
  if (tagMatch) {
    if (el.tagName !== tagMatch[0].toUpperCase()) return false;
    rest = rest.slice(tagMatch[0].length);
  }
  while (rest.length > 0) {
    if (rest.startsWith('.')) {
      const m = rest.match(/^\.([a-zA-Z0-9_-]+)/);
      if (!m || !el.classList.contains(m[1])) return false;
      rest = rest.slice(m[0].length);
    } else if (rest.startsWith('[')) {
      const m = rest.match(/^\[([a-zA-Z0-9_-]+)(?:="([^"]*)")?\]/);
      if (!m) return false;
      const [, attr, expected] = m;
      const actual = el.attributes.get(attr.toLowerCase());
      if (actual === undefined) return false;
      if (expected !== undefined && actual !== expected) return false;
      rest = rest.slice(m[0].length);
    } else if (rest.startsWith(':disabled')) {
      if (!el.disabled) return false;
      rest = rest.slice(':disabled'.length);
    } else {
      return false;
    }
  }
  return true;
}

const VOID_TAGS = new Set(['img', 'br', 'hr', 'input', 'meta', 'link']);

function parseHtmlInto(doc: FakeDocument, parent: FakeElement, html: string): void {
  const stack: FakeElement[] = [parent];
  const tokenRe = /<\/?([a-zA-Z][a-zA-Z0-9-]*)([^>]*)>/g;
  let match: RegExpExecArray | null;
  while ((match = tokenRe.exec(html)) !== null) {
    const [full, rawTag, rawAttrs] = match;
    const tag = rawTag.toLowerCase();
    if (full.startsWith('</')) {
      if (stack.length > 1) stack.pop();
      continue;
    }
    const el = new FakeElement(doc, tag);
    const attrRe = /([a-zA-Z0-9_-]+)(?:="([^"]*)")?/g;
    let attr: RegExpExecArray | null;
    while ((attr = attrRe.exec(rawAttrs)) !== null) {
      el.setAttribute(attr[1], attr[2] ?? '');
    }
    stack[stack.length - 1].appendChild(el);
    if (!full.endsWith('/>') && !VOID_TAGS.has(tag)) {
      stack.push(el);
    }
  }
}

class FakeDocument {
  body: FakeElement;
  documentElement: FakeElement;
  activeElement: FakeElement | null;
  private listeners = new Map<string, Listener[]>();

  constructor() {
    this.body = new FakeElement(this, 'body');
    this.documentElement = new FakeElement(this, 'html');
    this.activeElement = this.body;
  }

  createElement(tag: string): FakeElement {
    return new FakeElement(this, tag);
  }

  addEventListener(type: string, fn: (e: unknown) => void, options?: boolean | AddEventListenerOptions): void {
    const capture = typeof options === 'boolean' ? options : Boolean(options?.capture);
    const list = this.listeners.get(type) ?? [];
    list.push({ fn, capture });
    this.listeners.set(type, list);
  }

  removeEventListener(type: string, fn: (e: unknown) => void, options?: boolean | AddEventListenerOptions): void {
    const capture = typeof options === 'boolean' ? options : Boolean(options?.capture);
    const list = this.listeners.get(type);
    if (!list) return;
    this.listeners.set(
      type,
      list.filter((l) => l.fn !== fn || l.capture !== capture),
    );
  }

  dispatchKey(key: string, shiftKey = false) {
    let prevented = false;
    let stopped = false;
    const event = {
      key,
      shiftKey,
      preventDefault() {
        prevented = true;
      },
      stopPropagation() {
        stopped = true;
      },
      get defaultPrevented() {
        return prevented;
      },
      get propagationStopped() {
        return stopped;
      },
    };
    for (const l of [...(this.listeners.get('keydown') ?? [])]) {
      l.fn(event);
    }
    return event;
  }
}

class FakeWindow {
  private listeners = new Map<string, ((e: unknown) => void)[]>();
  setTimeout = globalThis.setTimeout.bind(globalThis);
  clearTimeout = globalThis.clearTimeout.bind(globalThis);

  addEventListener(type: string, fn: (e: unknown) => void): void {
    const list = this.listeners.get(type) ?? [];
    list.push(fn);
    this.listeners.set(type, list);
  }

  removeEventListener(type: string, fn: (e: unknown) => void): void {
    const list = this.listeners.get(type);
    if (!list) return;
    this.listeners.set(
      type,
      list.filter((l) => l !== fn),
    );
  }

  dispatch(type: string): void {
    for (const fn of [...(this.listeners.get(type) ?? [])]) fn({ type });
  }
}

const SAMPLE_INFO: EndingInfo = {
  played: '184시간 56분',
  journey: [{ label: '입문', when: '0초' }],
  tally: [['총 수련 시간', '184시간 56분']],
  credits: [{ role: '제작', name: '무림 문파' }],
  fonts: [{ name: 'Noto Serif KR', by: 'Google' }],
  art: '/assets/scene-ending.jpg',
  version: '1.51.4',
  read: () => ({ home: '', goals: [], rewards: [], record: '' }),
};

function installEnv() {
  const doc = new FakeDocument();
  const win = new FakeWindow();
  (globalThis as Record<string, unknown>).HTMLElement = FakeElement;
  (globalThis as Record<string, unknown>).document = doc;
  (globalThis as Record<string, unknown>).window = win;
  return { doc, win };
}

afterEach(() => {
  vi.useRealTimers();
  delete (globalThis as Record<string, unknown>).HTMLElement;
  delete (globalThis as Record<string, unknown>).document;
  delete (globalThis as Record<string, unknown>).window;
});

describe('엔딩 족자 키보드 포커스 트랩과 복귀', () => {
  it('마지막 장을 펼칠 때 다시 읽고 보던 도전이 끝나면 새 목록을 보여 준다', async () => {
    vi.useFakeTimers();
    const { doc } = installEnv();
    const page = SAMPLE_INFO.read();
    const handle = showEnding({ ...SAMPLE_INFO, read: () => page });
    page.goals.push({ id: 'seals', label: '금제', detail: '1개 남음' });
    doc.dispatchKey('Escape');
    const challenge = doc.body.querySelector('[data-goal="seals"]')!;
    expect(challenge).toBeTruthy();
    page.goals = [];
    page.rewards.push({ id: 'title-reward', label: '업적 · 칭호', detail: '보상 1개 확인' });
    challenge.click();
    expect(doc.body.querySelector('[data-goal="seals"]')).toBeNull();
    expect(doc.activeElement).toBe(doc.body.querySelector('.ending-window'));
    doc.body.querySelector('[data-goal="title-reward"]')!.click();
    await expect(handle.closed).resolves.toBe('title-reward');
  });

  it('aria-modal과 뒷배경 inert 잠금을 걸고, Tab/Shift+Tab을 보이는 조작 안에 가둔다', async () => {
    vi.useFakeTimers();
    const { doc } = installEnv();
    const app = doc.createElement('div');
    const opener = doc.createElement('button');
    app.appendChild(opener);
    doc.body.appendChild(app);
    opener.focus();

    const handle = showEnding(SAMPLE_INFO);
    const screen = doc.body.querySelector('.ending')!;
    const pane = screen.querySelector('.ending-window')!;
    const skip = screen.querySelector('[data-act="skip"]')!;
    const close = screen.querySelector('[data-act="close"]')!;

    expect(screen.getAttribute('role')).toBe('dialog');
    expect(screen.getAttribute('aria-modal')).toBe('true');
    expect(app.inert).toBe(true);
    expect(doc.activeElement).toBe(screen);

    // screen -> Tab -> ending-window
    expect(doc.dispatchKey('Tab').defaultPrevented).toBe(true);
    expect(doc.activeElement).toBe(pane);

    // ending-window -> Shift+Tab -> skip (숨겨진 close는 건너뛴다)
    expect(doc.dispatchKey('Tab', true).defaultPrevented).toBe(true);
    expect(doc.activeElement).toBe(skip);

    // skip -> Tab -> ending-window 순환
    expect(doc.dispatchKey('Tab').defaultPrevented).toBe(true);
    expect(doc.activeElement).toBe(pane);

    // 결말 보기(Escape) -> 지나온 길로 돌아갈 수 있고 수련 복귀에 포커스
    const esc1 = doc.dispatchKey('Escape');
    expect(esc1.defaultPrevented).toBe(true);
    expect(skip.hidden).toBe(false);
    expect(screen.querySelector('.ending-roll')!.hidden).toBe(true);
    expect(screen.querySelector('.ending-final')!.hidden).toBe(false);
    expect(close.hidden).toBe(false);
    expect(doc.activeElement).toBe(close);

    // 양 끝에서 순환
    expect(doc.dispatchKey('Tab').defaultPrevented).toBe(true);
    expect(doc.activeElement).toBe(pane);
    expect(doc.dispatchKey('Tab', true).defaultPrevented).toBe(true);
    expect(doc.activeElement).toBe(close);

    // 닫기(Escape) -> 뒷배경 inert 해제 및 opener 포커스 복귀
    const esc2 = doc.dispatchKey('Escape');
    expect(esc2.defaultPrevented).toBe(true);
    await handle.closed;
    expect(app.inert).toBe(false);
    expect(screen.inert).toBe(true);
    expect(doc.activeElement).toBe(opener);

    vi.advanceTimersByTime(700);
    expect(doc.body.querySelector('.ending')).toBeNull();
  });

  it('wheel/resize로 멈춰도 결말 보기 단추에 포커스가 남고 지나온 길과 오갈 수 있다', async () => {
    vi.useFakeTimers();
    const { doc, win } = installEnv();
    const app = doc.createElement('div');
    const opener = doc.createElement('button');
    app.appendChild(opener);
    doc.body.appendChild(app);
    opener.focus();

    const handle = showEnding(SAMPLE_INFO);
    const screen = doc.body.querySelector('.ending')!;
    const skip = screen.querySelector('[data-act="skip"]')!;
    const close = screen.querySelector('[data-act="close"]')!;

    skip.focus();
    expect(doc.activeElement).toBe(skip);

    // resize는 settle(false)를 호출한다
    win.dispatch('resize');
    expect(skip.hidden).toBe(false);
    expect(close.hidden).toBe(false);
    expect(doc.activeElement).toBe(skip);
    skip.click();
    expect(screen.querySelector('.ending-roll')!.hidden).toBe(true);
    skip.click();
    expect(screen.querySelector('.ending-roll')!.hidden).toBe(false);

    close.click();
    await handle.closed;
    expect(app.inert).toBe(false);
    expect(doc.activeElement).toBe(opener);
  });

  it('다른 알림이 엔딩 화면을 inert로 잠근 동안에는 키 입력을 무시한다', () => {
    vi.useFakeTimers();
    const { doc } = installEnv();
    const app = doc.createElement('div');
    doc.body.appendChild(app);

    showEnding(SAMPLE_INFO);
    const screen = doc.body.querySelector('.ending')!;
    const skip = screen.querySelector('[data-act="skip"]')!;
    screen.inert = true;

    const e = doc.dispatchKey('Escape');
    expect(e.defaultPrevented).toBe(false);
    expect(skip.hidden).toBe(false);
  });

  it('글이 끝까지 올라 자연스럽게 멈추면 完 낙관이 찍히고(stamp), 손으로 건너뛰면 찍힌 채로 바로 보인다', async () => {
    vi.useFakeTimers();
    const { doc } = installEnv();
    const app = doc.createElement('div');
    doc.body.appendChild(app);
    (globalThis as Record<string, unknown>).getComputedStyle = () => ({ fontSize: '16px', transform: 'none' });

    try {
      // 1) 자연스럽게 끝까지 오른 경우: motion.onfinish에서 .stamp가 붙고 STAMP_MS 뒤에 떼어진다
      showEnding(SAMPLE_INFO);
      const screen1 = doc.body.querySelector('.ending')!;
      const roll1 = screen1.querySelector('.ending-roll')!;
      const seal1 = screen1.querySelector('.ending-seal')!;
      let finishRoll: (() => void) | null = null;
      roll1.animate = () => {
        const anim = {
          onfinish: null as (() => void) | null,
          cancel() {},
        };
        queueMicrotask(() => {
          finishRoll = anim.onfinish;
        });
        return anim;
      };

      // HOLD_MS(2600ms) 지나면 roll.animate가 시작된다
      vi.advanceTimersByTime(2600);
      expect(screen1.classList.contains('settled')).toBe(false);
      await Promise.resolve();
      expect(finishRoll).not.toBeNull();
      finishRoll!();
      expect(screen1.classList.contains('settled')).toBe(true);
      expect(seal1.classList.contains('stamp')).toBe(true);
      vi.advanceTimersByTime(STAMP_MS);
      expect(seal1.classList.contains('stamp')).toBe(false);

      // 2) 손으로 건너뛴 경우: settled는 붙지만 stamp 애니메이션은 걸리지 않는다
      screen1.remove();
      showEnding(SAMPLE_INFO);
      const screen2 = doc.body.querySelector('.ending')!;
      const seal2 = screen2.querySelector('.ending-seal')!;
      screen2.querySelector('[data-act="skip"]')!.click();
      expect(screen2.classList.contains('settled')).toBe(true);
      expect(seal2.classList.contains('stamp')).toBe(false);
    } finally {
      delete (globalThis as Record<string, unknown>).getComputedStyle;
    }
  });
});
