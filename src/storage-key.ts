/** 같은 Pages 도메인의 운영판과 미리보기가 진행, 설정, 탭 소유권을 따로 갖는다. */
export function storagePrefix(mode: string, pathname: string): string {
  return mode === 'premium-preview' || /\/preview\/premium(?:\/|$)/.test(pathname)
    ? 'murim-sect-preview-premium'
    : 'murim-sect';
}

const prefix = storagePrefix(import.meta.env?.MODE ?? 'production', typeof location === 'undefined' ? '' : location.pathname);

export function storageKey(suffix = ''): string {
  return suffix ? `${prefix}-${suffix}` : prefix;
}
