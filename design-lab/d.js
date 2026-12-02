// 후반 화면의 서랍과 포커스 경로를 검토할 수 있게 한다. 게임 상태는 읽거나 쓰지 않는다.
const detail = document.querySelector("#detail");
const drawerDialog = document.querySelector("#drawer-dialog");
const dossier = document.querySelector("#dossier");
const columns = dossier.parentElement;
const heroPage = document.querySelector("#hero-page");
const tabPage = document.querySelector("#tab-page");
const origin = new WeakMap();
let quiet = matchMedia("(prefers-reduced-motion: reduce)").matches;

const pages = {
  비무: ["foe-immortal-3-tough", "선방 1위 태고 야차", "선방의 마지막 상대다. 무대에서는 이 상대와 다시 겨루는 순간을 보여 준다."],
  문파: ["disciple-train", "제자", "문파에 들인 제자의 수련과 은자 수입을 살핀다."],
  전각: ["hall-forge", "대장간", "병기를 단조하고 문파의 전각을 기른다."],
  비동: ["item-relic-0", "비동 탐험", "탐험에서 얻은 유물과 영천수를 살핀다."],
  대전: ["banner-1", "하계 분파", "복속한 문파와 하계 분파의 향화를 살핀다."],
  선부: ["item-artifact-0", "법보", "법보를 벼리고 연단로와 영수를 기른다."],
  기록: ["item-manual", "강호 기록", "선방 1위에 올랐다. 선계의 문이 열렸다."],
};
const details = {
  ending: ["선협편의 끝", "선방 1위를 꺾고 금제 다섯을 넘겼다. 문 너머는 아직 없다."],
  records: ["강호 기록", "진선 대성에 이르렀다. 선방 1위 태고 야차를 꺾고 선계의 문을 열었다."],
  root: ["영근", "영근 53으로 영력 생산에 ×11.6이 붙는다. 향화 112만을 모았고 다음 성장에는 3,196만이 든다."],
  kalpa: ["천겁", "넘기면 선골을 얻는다. 영력·공법·경지·자원은 돌아가고, 법보·단약·영수·영근·하계는 남는다."],
  challenge: ["선방 1위 태고 야차", "선방의 마지막 상대와 다시 겨루는 중이다. 남은 시간은 20초다."],
  ult: ["절초", "절초가 준비됐다. 자동 발동을 켠 전투 장면이다."],
  breath: ["호흡 가속", "영력 생산이 두 배가 된다. 가속이 끝나기까지 22초 남았다."],
  amount: ["강화 단위", "1레벨씩 · 10레벨씩 · 최대. 이 장면의 네 공법서는 1레벨 강화 비용을 표시한다."],
};

function openModal(dialog, button) {
  origin.set(dialog, button);
  dialog.showModal();
  dialog.querySelector("[data-close]").focus();
}

function showDetail(title, text, button) {
  document.querySelector("#detail-title").textContent = title;
  const body = document.querySelector("#detail-body");
  body.replaceChildren();
  const line = document.createElement("p");
  line.textContent = text;
  body.append(line);
  if (button.dataset.action === "settings") {
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "checkbox";
    input.checked = quiet;
    input.addEventListener("change", () => { quiet = input.checked; });
    label.append(input, "연출 줄이기");
    body.append(label);
  }
  openModal(detail, button);
}

document.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.hasAttribute("data-close")) {
    button.closest("dialog").close();
    return;
  }
  if (button.dataset.tab) {
    const tab = button.dataset.tab;
    for (const sibling of dossier.querySelectorAll("[data-tab]")) {
      sibling.setAttribute("aria-pressed", String(sibling === button));
    }
    heroPage.hidden = tab !== "주인공";
    tabPage.hidden = !heroPage.hidden;
    if (tabPage.hidden) return;
    const [file, title, copy] = pages[tab];
    const head = document.createElement("h2");
    head.textContent = title;
    const image = document.createElement("img");
    image.src = "../public/assets/" + file + ".webp";
    image.alt = "";
    const paragraph = document.createElement("p");
    paragraph.textContent = copy;
    tabPage.replaceChildren(head, image, paragraph);
    return;
  }
  const action = button.dataset.action;
  if (action === "drawer") {
    drawerDialog.append(dossier);
    openModal(drawerDialog, button);
  } else if (action === "sound") {
    const muted = button.getAttribute("aria-pressed") !== "true";
    button.setAttribute("aria-pressed", String(muted));
    button.setAttribute("aria-label", muted ? "소리 켜기" : "소리 끄기");
    button.querySelector("span").textContent = muted ? "음소거" : "소리";
  } else if (action === "settings") {
    showDetail("설정", "화면 연출", button);
  } else if (action === "upgrade") {
    showDetail(button.dataset.title + " 강화", "1레벨 강화에 영력 " + button.dataset.cost + "가 든다.", button);
  } else if (details[action]) {
    showDetail(...details[action], button);
  }
});

for (const dialog of [detail, drawerDialog]) {
  dialog.addEventListener("close", () => {
    if (dialog === drawerDialog) columns.append(dossier);
    origin.get(dialog)?.focus({ preventScroll: true });
  });
  dialog.addEventListener("keydown", event => {
    if (event.key !== "Tab") return;
    const targets = [...dialog.querySelectorAll("button:enabled,input:enabled,a[href]")].filter(el => el.getClientRects().length);
    const edge = event.shiftKey ? targets[0] : targets.at(-1);
    if (document.activeElement !== edge) return;
    event.preventDefault();
    (event.shiftKey ? targets.at(-1) : targets[0]).focus();
  });
}
matchMedia("(max-width:58rem)").addEventListener("change", event => {
  if (!event.matches && drawerDialog.open) {
    if (detail.open) detail.close();
    drawerDialog.close();
  }
});
