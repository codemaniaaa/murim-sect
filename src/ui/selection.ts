/**
 * 게임 화면에서 웹 문서처럼 글자가 선택되거나 그림이 끌려 나오는 일을 막는다.
 * 저장 내용을 붙여 넣거나 복사하는 입력 칸(textarea·텍스트 input·contenteditable)에서는
 * 글자 선택과 전체 선택(Ctrl+A / Cmd+A)을 그대로 허용한다.
 */

/** 글자 입력이 아닌 input 종류. 여기서는 글자 선택과 전체 선택을 막는다 */
const NON_TEXT_INPUTS = new Set([
  'checkbox',
  'radio',
  'range',
  'file',
  'button',
  'submit',
  'reset',
  'color',
  'image',
  'hidden',
]);

export interface SelectAllKey {
  key: string;
  code: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
}

/** 대상이 글자를 직접 입력하거나 복사하는 칸인가 */
export function isEditableTarget(target: EventTarget | null): boolean {
  if (!target || typeof target !== 'object') return false;
  const node = target as {
    nodeType?: number;
    parentElement?: EventTarget | null;
    tagName?: string;
    type?: string;
    isContentEditable?: boolean;
  };
  // selectstart·dragstart는 텍스트 노드(nodeType 3)에서 일어날 수 있어 부모 요소로 올려 본다
  const el = node.nodeType === 3 ? (node.parentElement as typeof node | null) : node;
  if (!el) return false;
  const tag = el.tagName?.toUpperCase() ?? '';
  if (tag === 'TEXTAREA') return true;
  if (tag === 'INPUT') return !NON_TEXT_INPUTS.has((el.type ?? 'text').toLowerCase());
  return el.isContentEditable === true;
}

/** 전체 선택 단축키(Ctrl+A / Cmd+A)인가. 한글 입력 상태에서도 물리 키 코드로 잡아낸다 */
export function isSelectAllKey(e: SelectAllKey): boolean {
  if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return false;
  return e.code === 'KeyA' || e.key.toLowerCase() === 'a';
}

/** 입력 칸 바깥에서 누른 전체 선택 단축키를 막아야 하는가 */
export function shouldBlockSelectAll(
  e: SelectAllKey,
  target: EventTarget | null,
  activeElement: EventTarget | null,
): boolean {
  return isSelectAllKey(e) && !isEditableTarget(target) && !isEditableTarget(activeElement);
}

/** 문서 전체에 글자 선택·전체 선택·그림 끌기 차단을 건다. 돌려주는 함수로 해제한다 */
export function guardSelection(doc: Document): () => void {
  const onKeyDown = (e: KeyboardEvent) => {
    if (shouldBlockSelectAll(e, e.target, doc.activeElement)) e.preventDefault();
  };
  const onSelectStart = (e: Event) => {
    if (!isEditableTarget(e.target)) e.preventDefault();
  };
  const onDragStart = (e: Event) => {
    if (!isEditableTarget(e.target)) e.preventDefault();
  };
  // 타이틀·큰 순간·끝맺음 같은 덮개 화면보다 먼저 잡히도록 캡처 단계에 건다
  doc.addEventListener('keydown', onKeyDown, true);
  doc.addEventListener('selectstart', onSelectStart, true);
  doc.addEventListener('dragstart', onDragStart, true);
  return () => {
    doc.removeEventListener('keydown', onKeyDown, true);
    doc.removeEventListener('selectstart', onSelectStart, true);
    doc.removeEventListener('dragstart', onDragStart, true);
  };
}
