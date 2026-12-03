/**
 * 무대 오른쪽 위에 잠깐 펼쳐졌다 말리는 미니 두루마리 알림.
 * 큰 돌파·유물 알림(가운데 banner)과 겹치지 않는 중간 이정표(초식 각성, 기연 출현, 경맥 타통 등)를 조용히 알린다.
 */

export type ToastTone = 'ink' | 'gold' | 'accent';

export interface ToastSpec {
  /** 왼쪽 작은 낙관 한자(예: 式, 緣, 脈) */
  badge: string;
  title: string;
  detail?: string;
  tone?: ToastTone;
  /** 같은 열쇠가 이미 떠 있으면 새로 쌓지 않고 그 자리에서 갱신한다 */
  key?: string;
  durationMs?: number;
}

export interface ToastEntry {
  id: number;
  badge: string;
  title: string;
  detail: string;
  tone: ToastTone;
  key: string | null;
  born: number;
  until: number;
}

export const TOAST_MAX = 3;
export const TOAST_MS = 3800;
const EXIT_MS = 280;

/** 만료된 알림을 거른다 */
export function pruneToasts(list: readonly ToastEntry[], now: number): ToastEntry[] {
  return list.filter((item) => item.until > now);
}

/**
 * 새 알림을 줄에 넣는다.
 * 같은 열쇠가 떠 있으면 내용을 갈아 끼워 도배를 막고, 최대 개수를 넘으면 가장 오래된 것부터 비운다.
 */
export function pushToast(
  list: readonly ToastEntry[],
  spec: ToastSpec,
  now: number,
  nextId: number,
  max = TOAST_MAX,
): ToastEntry[] {
  const alive = pruneToasts(list, now);
  const key = spec.key ?? null;
  const entry: ToastEntry = {
    id: nextId,
    badge: spec.badge,
    title: spec.title,
    detail: spec.detail ?? '',
    tone: spec.tone ?? 'ink',
    key,
    born: now,
    until: now + (spec.durationMs ?? TOAST_MS),
  };
  const filtered = key ? alive.filter((item) => item.key !== key) : alive;
  const merged = [...filtered, entry];
  return merged.length > max ? merged.slice(merged.length - max) : merged;
}

/** 열쇠가 같은 알림을 즉시 지운다(예: 기연을 잡았을 때 출현 알림 닫기) */
export function dismissToast(list: readonly ToastEntry[], key: string): ToastEntry[] {
  return list.filter((item) => item.key !== key);
}

export interface Toaster {
  push(spec: ToastSpec): void;
  dismiss(key: string): void;
  clear(): void;
}

/** DOM 그릇에 미니 두루마리 알림을 띄우고 스스로 정리한다 */
export function createToaster(host: HTMLElement): Toaster {
  let entries: ToastEntry[] = [];
  let seq = 1;
  const nodes = new Map<number, HTMLElement>();
  const timers = new Map<number, number>();

  const dropNode = (id: number) => {
    const timer = timers.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timers.delete(id);
    }
    const el = nodes.get(id);
    if (!el) return;
    nodes.delete(id);
    el.classList.add('leaving');
    window.setTimeout(() => el.remove(), EXIT_MS);
  };

  const render = () => {
    const keep = new Set(entries.map((e) => e.id));
    for (const id of [...nodes.keys()]) {
      if (!keep.has(id)) dropNode(id);
    }
    for (const entry of entries) {
      if (nodes.has(entry.id)) continue;
      const el = document.createElement('div');
      el.className = 'stage-toast';
      el.dataset.tone = entry.tone;
      const badge = document.createElement('span');
      badge.className = 'toast-badge';
      badge.setAttribute('aria-hidden', 'true');
      badge.textContent = entry.badge;
      const body = document.createElement('div');
      body.className = 'toast-body';
      const title = document.createElement('div');
      title.className = 'toast-title';
      title.textContent = entry.title;
      body.appendChild(title);
      if (entry.detail) {
        const detail = document.createElement('div');
        detail.className = 'toast-detail';
        detail.textContent = entry.detail;
        body.appendChild(detail);
      }
      el.append(badge, body);
      host.appendChild(el);
      nodes.set(entry.id, el);
      const wait = Math.max(0, entry.until - performance.now());
      timers.set(
        entry.id,
        window.setTimeout(() => {
          entries = entries.filter((e) => e.id !== entry.id);
          dropNode(entry.id);
        }, wait),
      );
    }
  };

  return {
    push(spec) {
      const now = performance.now();
      entries = pushToast(entries, spec, now, seq++);
      render();
    },
    dismiss(key) {
      const next = dismissToast(entries, key);
      if (next.length === entries.length) return;
      entries = next;
      render();
    },
    clear() {
      entries = [];
      for (const id of [...nodes.keys()]) dropNode(id);
    },
  };
}
