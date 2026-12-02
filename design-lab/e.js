// 두 참고 그림의 단일 강화와 묶음 강화를 같은 카드 자리에서 비교한다.
const units = document.querySelector(".quantities");
const offers = [...document.querySelectorAll('[data-action="quote"]')];
const quotes = {
  "199해": { "1": [1, "199해"], "10": [10, "4,040해"], max: [19, "1.76자"] },
  "226해": { "1": [1, "226해"], "10": [10, "4,589해"], max: [18, "1.71자"] },
};
let unit = "1";

function offerFor(button) {
  if (unit === "max" && document.body.classList.contains("joined")) {
    return [19, button.dataset.cost];
  }
  return quotes[button.dataset.cost][unit];
}

units.addEventListener("click", event => {
  const choice = event.target.closest("button[data-unit]");
  if (!choice) return;
  unit = choice.dataset.unit;
  for (const button of units.querySelectorAll("button")) {
    button.setAttribute("aria-pressed", String(button === choice));
  }
  for (const button of offers) {
    const [levels, price] = offerFor(button);
    button.querySelector("b").textContent = levels === 1 ? "강화" : "강화 +" + levels;
    button.querySelector("span").lastChild.textContent = " " + price;
  }
});

for (const button of offers) {
  button.addEventListener("click", () => {
    const [levels, price] = offerFor(button);
    showDetail(button.dataset.title + " 강화", levels + "레벨 강화에 영력 " + price + "가 든다.", button);
  });
}

// 두 원화에서 서로 다르게 그린 표구는 설정에서 실제 크기로 번갈아 본다.
function setMount(joined) {
  document.body.classList.toggle("joined", joined);
  for (const image of document.querySelectorAll("[data-joined-art]")) {
    image.dataset.separateSrc ??= image.getAttribute("src");
    image.src = joined ? "assets/e/" + image.dataset.joinedArt + ".webp" : image.dataset.separateSrc;
  }
  const [energy, fame] = document.querySelectorAll(".realm-values b");
  energy.textContent = joined ? "1.96자 / 1.96자" : "36.8억 / 43.2억";
  fame.textContent = joined ? "5,535조 / 5,533조" : "3,450 / 3,450";
  document.querySelector('[data-tab="문파"]').setAttribute("aria-label", joined ? "문파" : "문파, 새 소식");
  units.querySelector(joined ? '[data-unit="max"]' : '[data-unit="1"]').click();
}

if (new URLSearchParams(location.search).get("mount") === "joined") setMount(true);

document.addEventListener("click", event => {
  if (!event.target.closest('[data-action="settings"]')) return;
  const field = document.createElement("fieldset");
  field.className = "mount-choice";
  const legend = document.createElement("legend");
  legend.textContent = "비무첩 표구";
  field.append(legend);
  for (const [value, title] of [["separate", "분리 현판 · 채색 공법서"], ["joined", "연결 현판 · 한자 공법서"]]) {
    const label = document.createElement("label");
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "mount";
    radio.value = value;
    radio.checked = document.body.classList.contains("joined") === (value === "joined");
    radio.addEventListener("change", () => setMount(value === "joined"));
    label.append(radio, title);
    field.append(label);
  }
  document.querySelector("#detail-body").append(field);
});
