/**
 * 같은 진행을 다른 창이 맡았을 때 이 창을 덮는 알림.
 * 이 창의 수련과 저장은 이미 멈췄다. 여기서 이어 하려면 저장된 진행을 다시 읽어야 한다.
 */
export function showElsewhere(onResume: () => void): void {
  if (document.querySelector('.elsewhere')) return;
  const screen = document.createElement('div');
  screen.className = 'elsewhere';
  screen.setAttribute('role', 'alertdialog');
  screen.setAttribute('aria-modal', 'true');
  screen.setAttribute('aria-labelledby', 'elsewhere-title');
  screen.innerHTML = `
    <div class="elsewhere-sheet">
      <h2 id="elsewhere-title">다른 창에서 이어 하고 있다</h2>
      <p>같은 진행을 두 창에서 함께 돌리면 저장이 서로를 덮는다. 그래서 이 창의 수련은 멈췄다. 진행은 나중에 연 창에서 이어지고 있다.</p>
      <p class="elsewhere-note">여기서 이어 하면 저장된 진행을 다시 읽고, 다른 창이 멈춘다.</p>
      <button class="primary" data-elsewhere="resume">여기서 이어 한다</button>
    </div>`;
  // 밑의 화면과 타이틀, 설정창을 손대지 못하게 막는다. 덮기만 하면 Tab으로 밑의 단추에 닿아 '처음부터'를 누를 수 있다
  for (const other of Array.from(document.body.children)) {
    if (other instanceof HTMLElement) other.inert = true;
  }
  for (const open of document.querySelectorAll<HTMLDialogElement>('dialog[open]')) open.close();
  document.body.appendChild(screen);
  const button = screen.querySelector<HTMLButtonElement>('[data-elsewhere="resume"]')!;
  button.addEventListener('click', onResume);
  button.focus();
}
