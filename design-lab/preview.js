// 그림을 비교하면서 설정, 서랍, 해금 조건의 입력 경로도 확인할 수 있게 한다.
const dialog = document.querySelector("dialog");
const sheet = dialog.querySelector(".sheet-body");
const heading = dialog.querySelector("h2");
const closeButton = dialog.querySelector(".close");
let opener;
let reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
let quantity = "1레벨씩";

// 심법 24레벨, 내공 8,640일 때의 표시 예시다.
const purchases = {
  "1레벨씩": { count: 1, cost: "430", level: 25, rate: 100 },
  "10레벨씩": { count: 9, cost: "7,212", level: 33, rate: 132 },
  "최대": { count: 9, cost: "7,212", level: 33, rate: 132 },
};
const sheets = {
  settings: ["설정", () => `<p>화면 연출</p><label><input type="checkbox" id="reduce" ${reduced ? "checked" : ""}>연출 줄이기</label>`],
  drawer: ["문파 서랍", () => `<div class="drawer-tabs">
    <button type="button" data-pane="hero" aria-pressed="true">주인공</button>
    <button type="button" data-pane="duel" aria-pressed="false">비무 · 잠김</button>
    <button type="button" data-pane="log" aria-pressed="false">기록</button>
    </div><section id="drawer-pane" aria-live="polite">${panes.hero}</section>`],
  record: ["강호 기록", () => "<p>수련 시간　6분</p><p>현재 경지　삼류 초입</p>"],
  unlock: ["검법과 비무", () => "<p>현재 심법은 24레벨이다. 심법을 한 번 강화해 25레벨에 오르면 검법을 익히고 첫 비무에 도전할 수 있다.</p><p class='sheet-line'>심법 24 / 25레벨</p>"],
  breath: ["호흡 가속", () => "<p>30초 동안 내공 생산이 두 배가 된다.</p><p class='sheet-line'>초당 내공　48 → 96</p>"],
  upgrade: ["심법 강화 미리보기", () => {
    const p = purchases[quantity];
    return `<p>심법 24 → ${p.level}레벨</p><p>초당 내공 48 → ${p.rate}</p><p class="sheet-line">내공 ${p.cost} 소모 · ${p.count}레벨 강화</p><p>25레벨에 소주천을 깨치고 검법과 비무가 열린다.</p>`;
  }],
  amount: ["강화 단위", () => Object.keys(purchases).map(label =>
    `<button class="pick" type="button" data-quantity="${label}" aria-pressed="${label === quantity}">${label}${label === quantity ? "　✓" : ""}</button>`).join("")],
};
const panes = {
  hero: "<h3>삼류 초입</h3><p>수련 시간　6분</p><p>초당 내공　48</p>",
  duel: "<h3>비무 해금 조건</h3><p>심법 25레벨을 달성하면 첫 상대에 도전한다.</p><p>현재 심법　24 / 25레벨</p>",
  log: "<h3>기록</h3><p>아직 적힌 일이 없다.</p>",
};

for (const button of document.querySelectorAll("[data-open]")) {
  button.addEventListener("click", () => {
    opener = button;
    const [title, content] = sheets[button.dataset.open];
    heading.textContent = title;
    sheet.innerHTML = content();
    dialog.showModal();
    closeButton.focus();
  });
}
closeButton.addEventListener("click", () => dialog.close());
dialog.addEventListener("close", () => {
  if (!dialog.open) opener?.focus({ preventScroll: true });
});
dialog.addEventListener("change", event => {
  if (event.target.id === "reduce") reduced = event.target.checked;
});
sheet.addEventListener("click", event => {
  const tab = event.target.closest("[data-pane]");
  if (tab) {
    for (const button of sheet.querySelectorAll("[data-pane]")) button.setAttribute("aria-pressed", String(button === tab));
    sheet.querySelector("#drawer-pane").innerHTML = panes[tab.dataset.pane];
  }
  const option = event.target.closest("[data-quantity]");
  if (!option) return;
  quantity = option.dataset.quantity;
  document.querySelector(".unit").textContent = quantity + " ⌄";
  document.querySelector(".buy b").textContent = "내공 " + purchases[quantity].cost;
  document.querySelector(".upgrade-gain strong").textContent = "48 → " + purchases[quantity].rate;
  dialog.close();
});
// 브라우저 주소창으로 빠지는 경계까지 포함해 양방향 순환을 눈으로 확인할 수 있다.
dialog.addEventListener("keydown", event => {
  if (event.key !== "Tab") return;
  const stops = [...dialog.querySelectorAll("button:enabled, input:enabled")];
  const first = stops[0], last = stops[stops.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
});

const leftLeaf = document.querySelector(".left-leaf");
if (leftLeaf) {
  const foot = leftLeaf.querySelector(".leaf-foot");
  const realm = leftLeaf.querySelector(".realm");
  const character = document.querySelector(".character");
  const narrow = matchMedia("(max-width: 52rem)");
  function arrangeLeaves() {
    if (narrow.matches) character.before(foot, realm);
    else leftLeaf.append(realm, foot);
  }
  arrangeLeaves();
  narrow.addEventListener("change", arrangeLeaves);
}
