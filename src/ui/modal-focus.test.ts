import { afterEach, describe, expect, it } from 'vitest';
import * as B from '../core/balance';
import * as G from '../core/game';
import { achievementsViewHtml, codexViewHtml } from './annals-views';
import { cycleTab, lockSiblings, replaceWithFocus } from './modal-focus';

/** Node 테스트 환경용 경량 DOM 대역. 실제 브라우저와 같이 innerHTML 교체 시 내부 포커스를 body로 떨어뜨린다. */
class FakeElement {
  readonly tagName: string;
  parentElement: FakeElement | null = null;
  children: FakeElement[] = [];
  attributes = new Map<string, string>();
  style: Record<string, string> = {};
  scrollTop = 0;
  scrollHeight = 400;
  clientHeight = 200;
  forceRects = false;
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

  set disabled(value: boolean) {
    if (value) this.attributes.set('disabled', '');
    else this.attributes.delete('disabled');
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
        set: (_, prop: string, val: string) => {
          const kebab = prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
          this.attributes.set(`data-${kebab}`, String(val));
          return true;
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
    if (this.doc.activeElement && this.contains(this.doc.activeElement) && this.doc.activeElement !== this) {
      this.doc.activeElement = this.doc.body;
    }
    for (const c of this.children) c.parentElement = null;
    this.children = [];
    parseHtmlInto(this.doc, this, html);
  }

  focus(): void {
    if (!this.isConnected || this.hidden || this.disabled || this.closest('[hidden]') || this.closest('[inert]')) return;
    this.doc.activeElement = this;
  }

  getClientRects(): unknown[] {
    if (this.forceRects) return [{ width: 10, height: 10 }];
    if (!this.isConnected || this.hidden || this.closest('[hidden]')) return [];
    return [{ width: 10, height: 10 }];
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
  activeElement: FakeElement | null;

  constructor() {
    this.body = new FakeElement(this, 'body');
    this.activeElement = this.body;
  }

  createElement(tag: string): FakeElement {
    return new FakeElement(this, tag);
  }
}

function installDom(): FakeDocument {
  const doc = new FakeDocument();
  (globalThis as Record<string, unknown>).HTMLElement = FakeElement;
  (globalThis as Record<string, unknown>).document = doc;
  return doc;
}

function tabEvent(shiftKey = false) {
  let prevented = false;
  return {
    key: 'Tab',
    shiftKey,
    preventDefault() {
      prevented = true;
    },
    get defaultPrevented() {
      return prevented;
    },
  } as unknown as KeyboardEvent & { defaultPrevented: boolean };
}

afterEach(() => {
  delete (globalThis as Record<string, unknown>).HTMLElement;
  delete (globalThis as Record<string, unknown>).document;
});

describe('lockSiblings / cycleTab', () => {
  it('이웃 요소만 inert로 잠그고, 이미 잠겨 있던 이웃의 상태는 건드리지 않는다', () => {
    const doc = installDom();
    const app = doc.createElement('div');
    const alreadyInert = doc.createElement('div');
    alreadyInert.inert = true;
    const dialog = doc.createElement('div');
    doc.body.appendChild(app);
    doc.body.appendChild(alreadyInert);
    doc.body.appendChild(dialog);

    const unlock = lockSiblings(dialog as unknown as HTMLElement);
    expect(app.inert).toBe(true);
    expect(alreadyInert.inert).toBe(true);
    expect(dialog.inert).toBe(false);

    unlock();
    expect(app.inert).toBe(false);
    expect(alreadyInert.inert).toBe(true);
  });

  it('hidden·disabled·inert 조작을 건너뛰고 보이는 조작 사이에서만 Tab/Shift+Tab을 순환한다', () => {
    const doc = installDom();
    const dialog = doc.createElement('div');
    dialog.tabIndex = -1;
    dialog.innerHTML = `
      <div class="pane" tabindex="0"></div>
      <button class="disabled" disabled>비활성</button>
      <button class="hidden-btn" hidden>숨김</button>
      <button class="skip">건너뛴다</button>
      <button class="close" hidden>수련을 잇는다</button>`;
    doc.body.appendChild(dialog);

    // hidden 요소가 레이아웃 rect를 돌려주는 테스트 환경에서도 [hidden] 필터로 걸러져야 한다
    const hiddenBtn = dialog.querySelector('.hidden-btn')!;
    const closeBtn = dialog.querySelector('.close')!;
    hiddenBtn.forceRects = true;
    closeBtn.forceRects = true;

    const pane = dialog.querySelector('.pane')!;
    const skip = dialog.querySelector('.skip')!;

    dialog.focus();
    const e1 = tabEvent(false);
    cycleTab(e1, dialog as unknown as HTMLElement);
    expect(e1.defaultPrevented).toBe(true);
    expect(doc.activeElement).toBe(pane);

    // 마지막 보이는 단추(skip)에서 Tab -> 첫 조작(pane)으로 순환
    skip.focus();
    const e2 = tabEvent(false);
    cycleTab(e2, dialog as unknown as HTMLElement);
    expect(e2.defaultPrevented).toBe(true);
    expect(doc.activeElement).toBe(pane);

    // 첫 조작(pane)에서 Shift+Tab -> 마지막 보이는 단추(skip)로 순환
    const e3 = tabEvent(true);
    cycleTab(e3, dialog as unknown as HTMLElement);
    expect(e3.defaultPrevented).toBe(true);
    expect(doc.activeElement).toBe(skip);
  });

  it('포커스 가능한 조작이 하나도 없으면 Tab이 대화창 밖으로 새지 않게 막는다', () => {
    const doc = installDom();
    const dialog = doc.createElement('div');
    dialog.innerHTML = '<button disabled>잠김</button>';
    doc.body.appendChild(dialog);

    const e = tabEvent(false);
    cycleTab(e, dialog as unknown as HTMLElement);
    expect(e.defaultPrevented).toBe(true);
  });
});

describe('수집 기록(업적·화첩) 포커스 유지', () => {
  it('업적 수령으로 단추가 사라지면 같은 업적의 칭호 단추로 옮기고, 키보드만으로 두 건을 연속 수령할 수 있다', () => {
    const doc = installDom();
    const fallback = doc.createElement('button');
    const achBox = doc.createElement('div');
    doc.body.appendChild(fallback);
    doc.body.appendChild(achBox);

    const s = G.createState();
    s.peak = 1; // first-break
    s.rank = 1; // duel-first
    G.syncAchievements(s);
    achBox.innerHTML = achievementsViewHtml(s);

    const claimBtns = achBox.querySelectorAll('[data-ach-claim]');
    expect(claimBtns.length).toBeGreaterThanOrEqual(2);
    const firstId = claimBtns[0].dataset.achClaim!;
    const secondId = claimBtns[1].dataset.achClaim!;

    // 첫 업적 수령
    claimBtns[0].focus();
    expect(G.claimAchievement(s, firstId)).toBe(true);
    replaceWithFocus(achBox as unknown as HTMLElement, achievementsViewHtml(s), fallback as unknown as HTMLElement);
    expect(doc.activeElement).not.toBe(doc.body);
    expect(doc.activeElement?.dataset.achEquip).toBe(firstId);

    // 다음 수령 단추로 이동해 두 번째 업적 수령
    const nextClaim = achBox.querySelector(`[data-ach-claim="${secondId}"]`)!;
    nextClaim.focus();
    expect(G.claimAchievement(s, secondId)).toBe(true);
    replaceWithFocus(achBox as unknown as HTMLElement, achievementsViewHtml(s), fallback as unknown as HTMLElement);
    expect(doc.activeElement).not.toBe(doc.body);
    expect(doc.activeElement?.dataset.achEquip).toBe(secondId);
  });

  it('업적 수령 뒤 같은 카드에 칭호 단추가 없으면 다음 미수령 업적의 수령 단추로 포커스를 옮긴다', () => {
    const doc = installDom();
    const fallback = doc.createElement('button');
    const achBox = doc.createElement('div');
    doc.body.appendChild(fallback);
    doc.body.appendChild(achBox);

    achBox.innerHTML = `
      <div class="ach-card ready"><button class="ach-btn claim" data-ach-claim="a">수령</button></div>
      <div class="ach-card ready"><button class="ach-btn claim" data-ach-claim="b">수령</button></div>`;
    achBox.querySelector('[data-ach-claim="a"]')!.focus();

    replaceWithFocus(
      achBox as unknown as HTMLElement,
      `
      <div class="ach-card done"><span class="ach-locked-tag">완료</span></div>
      <div class="ach-card ready"><button class="ach-btn claim" data-ach-claim="b">수령</button></div>`,
      fallback as unknown as HTMLElement,
    );
    expect(doc.activeElement?.dataset.achClaim).toBe('b');
  });

  it('칭호 장착·해제로 data-ach-equip 값이 빈 문자열로 바뀌어도 같은 카드의 칭호 단추에 포커스를 유지한다', () => {
    const doc = installDom();
    const fallback = doc.createElement('button');
    const achBox = doc.createElement('div');
    doc.body.appendChild(fallback);
    doc.body.appendChild(achBox);

    const s = G.createState();
    s.peak = 1;
    s.rank = 1;
    G.syncAchievements(s);
    G.claimAllAchievements(s);
    achBox.innerHTML = achievementsViewHtml(s);

    const cardsBefore = achBox.querySelectorAll('.ach-card');
    const targetBtn = achBox.querySelectorAll('[data-ach-equip]')[1];
    const targetId = targetBtn.dataset.achEquip!;
    const cardIdx = cardsBefore.indexOf(targetBtn.closest('.ach-card')!);
    expect(cardIdx).toBeGreaterThanOrEqual(0);

    // 장착: data-ach-equip="<id>" -> ""
    targetBtn.focus();
    expect(G.equipTitle(s, targetId)).toBe(true);
    replaceWithFocus(achBox as unknown as HTMLElement, achievementsViewHtml(s), fallback as unknown as HTMLElement);
    const equippedBtn = achBox.querySelectorAll('.ach-card')[cardIdx].querySelector('[data-ach-equip]')!;
    expect(equippedBtn.dataset.achEquip).toBe('');
    expect(doc.activeElement).toBe(equippedBtn);

    // 해제: data-ach-equip="" -> "<id>"
    expect(G.equipTitle(s, '')).toBe(true);
    replaceWithFocus(achBox as unknown as HTMLElement, achievementsViewHtml(s), fallback as unknown as HTMLElement);
    const unequippedBtn = achBox.querySelectorAll('.ach-card')[cardIdx].querySelector('[data-ach-equip]')!;
    expect(unequippedBtn.dataset.achEquip).toBe(targetId);
    expect(doc.activeElement).toBe(unequippedBtn);
  });

  it('모두 받기 클릭으로 단추가 비활성화되면 첫 활성 업적 단추로 포커스를 옮긴다', () => {
    const doc = installDom();
    const fallback = doc.createElement('button');
    const achBox = doc.createElement('div');
    doc.body.appendChild(fallback);
    doc.body.appendChild(achBox);

    const s = G.createState();
    s.peak = 1;
    G.syncAchievements(s);
    achBox.innerHTML = achievementsViewHtml(s);

    const claimAll = achBox.querySelector('[data-ach-claim-all]')!;
    claimAll.focus();
    expect(G.claimAllAchievements(s)).toBeGreaterThan(0);
    replaceWithFocus(achBox as unknown as HTMLElement, achievementsViewHtml(s), fallback as unknown as HTMLElement);
    expect(achBox.querySelector('[data-ach-claim-all]')!.disabled).toBe(true);
    expect(doc.activeElement).toBe(achBox.querySelector('.ach-btn'));
  });

  it('화첩 보상 수령으로 단추가 비활성화되면 포커스가 body로 빠지지 않고 대체 조작으로 옮겨진다', () => {
    const doc = installDom();
    const tabBtn = doc.createElement('button');
    const codexBox = doc.createElement('div');
    doc.body.appendChild(tabBtn);
    doc.body.appendChild(codexBox);

    const s = G.createState();
    s.peak = B.STAGE_CAVE;
    s.weapon = B.WEAPONS.length - 1;
    s.relics = B.RELICS.length;
    codexBox.innerHTML = codexViewHtml(s, (f) => `/assets/${f}`);

    const claimBtn = codexBox.querySelector('[data-codex-claim]')!;
    expect(claimBtn.disabled).toBe(false);
    claimBtn.focus();

    expect(G.claimCodex(s)).toBeGreaterThan(0);
    replaceWithFocus(codexBox as unknown as HTMLElement, codexViewHtml(s, (f) => `/assets/${f}`), tabBtn as unknown as HTMLElement);
    expect(codexBox.querySelector('[data-codex-claim]')!.disabled).toBe(true);
    expect(doc.activeElement).toBe(tabBtn);
    expect(doc.activeElement).not.toBe(doc.body);
  });

  it('포커스가 컨테이너 밖에 있었다면 본문 교체 후에도 기존 포커스를 건드리지 않는다', () => {
    const doc = installDom();
    const outsideBtn = doc.createElement('button');
    const achBox = doc.createElement('div');
    doc.body.appendChild(outsideBtn);
    doc.body.appendChild(achBox);

    outsideBtn.focus();
    const s = G.createState();
    s.peak = 1;
    G.syncAchievements(s);
    replaceWithFocus(achBox as unknown as HTMLElement, achievementsViewHtml(s), outsideBtn as unknown as HTMLElement);
    expect(doc.activeElement).toBe(outsideBtn);
  });
});
