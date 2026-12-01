/**
 * HTML에 넣을 글의 특수 글자를 걸러 낸다. innerHTML로 그리는 곳에 바깥에서 온 글(고른 파일의 이름 같은)이 섞일 때 쓴다.
 * 걸러 내지 않으면 '<'가 든 이름이 글을 깨뜨리고, 스크립트 조각이 든 이름은 게임 안에서 돈다
 */
export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}
