# 무림 인물첩

1.102.0부터 격파한 인물의 글 아래에 **후일담 감상**이 열린다. [삽화 22장과 감상 방법](afterword.md)

2026-12-13 · 1.101.0 · [표지](images/people-blank.webp) · [첫 대면](images/people-met.webp) · [선방](images/people-heaven.webp) · [360px 화면](images/people-360.webp)

**강호 기록 → 인물첩**에서 만난 고수의 초상을 고른다. 아직 한 명도 만나지 않았다면 청록색 비단 표지에 첫 상대의 서열이 나온다. 강호 90위 적풍객이나 선방 97위 적각과 정규 비무를 시작하면 해당 갈래의 첫 장이 열린다. 첫 대면부터 **비무 → 인물첩 보기**로도 들어갈 수 있다.

![강호 서열 90위 적풍객의 초상, 후일담과 최단 격파 시간](images/people-desk.webp)

## 한 사람의 두 이야기

| 갈래 | 경지마다 만나는 고수 | 맞수 |
| --- | --- | --- |
| 강호 13명 | 적풍객, 청립, 취송자, 월영, 홍면, 설화, 창해검, 금봉 | 도왕, 창성, 권황, 마존, 검신 |
| 선방 9명 | 적각, 빙람, 금린, 녹우, 염라, 백염, 자뢰, 벽해 | 태고 야차 |

- 만나기 전에는 서열과 표지만 보인다. 첫 대면에 별호와 초상, 짧은 사연이 열린다. 패해도 그대로 남는다.
- 승리하면 붉은 낙관 아래에 후일담과 최단 격파 시간이 붙는다. 단풍 고개에서 장문인의 발놀림을 눈여겨본 도왕은 다음 날 새 돌계단을 놓는다. 첫 대면과 첫 승리의 대사는 기존 연대기에서 읽는다.
- 정규 비무의 승리만 잰다. 자동 비무와 폐관 중 정규 승리도 포함한다. 무림대회와 명성을 얻기 위한 반복전은 제외한다. 다시 서열을 오르며 더 빨리 이기면 기록이 바뀐다.
- 인물첩에 수령 보상과 능력치 효과는 없다. 읽는 동안에도 자동 진행이 이어지고 다른 상대를 만나도 보고 있던 장은 넘어가지 않는다. 새로 재생하는 화면 효과는 없다.

## 저장과 복원

저장 형식은 3판을 유지한다. 기존 여섯 맞수의 `duelMemories`를 22명으로 넓혔다. 대면은 `met`, 격파는 `won`으로 저장한다. `duelBests`에는 상대별 정규 승리 시간 중 가장 짧은 값만 초 단위로 적는다. 환골탈태, 등선, 천겁을 지나도 두 기록이 남는다.

옛 저장에서는 현재 서열, 천하제일과 선방 정상 등극, 이미 만난 맞수로 확인할 수 있는 앞선 승리를 복원한다. 저장할 때 진행 중이었던 정규 비무는 대면으로 센다. 지난 회차에서 어디까지 갔는지 근거가 없으면 임의로 채우지 않는다. 승리만 확인되는 경우에는 ‘격파 시간 미기록’으로 표시하고 이후 정규 승리부터 시간을 잰다.

## 표지 원화

내장 ImageGen으로 아래 프롬프트를 사용해 새로 그렸다. [원본 PNG](../art/raw/album-cover.png)는 1536×1024, [게임용 WebP](../public/assets/album-cover.webp)는 960×640이다. `node_modules/.bin/tsx.cmd tools/art/landscapes.ts --album-only`로 표지 한 장만 변환한다. 인물은 [경지 고수](entrance.md)와 [맞수](showdown.md)의 초상 22장을 함께 쓰며, 인물첩을 열 때 선택한 갈래에서 이미 만난 사람만 불러온다.

```text
Create a new original full-bleed landscape-format key illustration, aspect 3:2, for a premium hand-painted Korean murim wuxia game. This is the mysterious cover of a collection of historical character biographies. Cinematic overhead three-quarter still life, close view. A CLOSED beautifully worn traditional dark peacock-teal silk thread-bound book with a perfectly blank dark cover, richly embossed gold-foil crane in flight and feathery gold pine branches, traditional visible pale silk thread stitching at the side, deckled gold-edged yellow paper pages, and a single dark vermilion knotted cord tassel. The book fills the center of the composition, its crane precisely in the middle. The book lies diagonally on an antique desk of dark polished walnut, surrounded by hints of curling old maps with layered misty ink mountains only (absolutely no writing), a fine bamboo calligraphy brush laying beside a black inkstone on the upper right, one red maple leaf fallen on the wood. Amber lantern light skimming over the gold embroidery from the top left, moody blue teal shadows and rich gentle vignette at the corners, sparks of gold floating dust, evocative chiaroscuro. Painterly beautifully detailed hand-rendered ink and mineral pigment illustration with crisp silhouettes, premium historical fantasy collectible game art. No text or lettering of ANY kind, no numbers, no characters or inscriptions, no seals, no title labels, no interface, no people, no frame, no watermark.
```

## 확인 범위

화면 예시는 임시 프로필에 대면과 승리 기록을 넣어 촬영했다. [인물첩 테스트](../src/ui/people.test.ts)에서 첫 대면 패배와 재도전, 최단 기록, 무림대회와 반복전 제외, 폐관, 환골탈태와 천겁, 이전 저장 복원을 검사한다. Chrome에서 초상 22장과 320~2560px 배치, 320px에서 200% 확대를 확인했다. 저사양 안드로이드와 iOS Safari 실기기, 실제 이용자 플레이는 별도 확인이 필요하다.
