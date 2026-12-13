# 무공서에 새겨지는 초식

2026-12-13 · 1.96.0 · [강화와 승급을 효과음과 함께 보기](images/awakening.mp4) · [초식 목록](design/ui.md#초식-목록)

심법이 10레벨에 이르면 토납법을 깨친다. 표지에 먹빛이 번지며 폭포 앞에서 눈을 감은 주인공이 나타난다. 무대 아래 두루마리에 토납법과 효과 ×2가 뜬다. 무대가 화면 밖에 있을 때도 강화한 책에서 2.6초 동안 이름과 배율을 읽을 수 있다.

![심법 10레벨의 토납법과 검법의 입문 표지](images/awakening-first.webp)

## 세 장면

| 시작 | 장면 | 확인할 것 |
| --- | --- | --- |
| 0초 | 심법 9 → 10레벨 | 토납법을 익히면 수묵화가 푸른 폭포로 바뀐다. |
| 4.2초 | 검법 9 → 57레벨 | 횡소천군, 발초심사, 선인지로를 한 번에 익힌다. 마지막 이름과 세 단계의 효과 ×8이 뜬다. |
| 8.4초 | 금신결 449 → 450레벨 | 금신불괴 2성이 뜨고 책등의 1성이 2성으로 바뀐다. |

영상은 세 가지 수련 상황을 준비해 게임의 강화 단추를 누르고 무대와 무공서 영역을 촬영한 것이다. 세 장면은 별도의 진행이다. 게임이 재생하는 소리를 함께 녹음했다. 1080×960, 초당 30장, 12.6초다.

![검법 세 단계를 한 번에 깨친 장면](images/awakening-sword.webp)

## 표지를 읽는 법

| 현재 레벨 | 무공서 |
| --- | --- |
| 1~9 | 처음 익힌 무공의 자세를 보여 준다. |
| 10~49 | 첫 초식부터 무공마다 다른 인물화를 펼친다. 비급을 해독했다면 금니로 테두리를 두른다. |
| 50~399 | 세 번째 초식부터 금니 테두리와 금빛 책등 글씨가 남는다. |
| 400~949 | 여섯 번째 초식을 익혀 1성이 된다. 그 뒤 50레벨마다 책등의 성수가 오른다. |
| 950 이상 | 12성 표식이 금빛으로 바뀐다. 진행 막대 곁에 초식의 누적 효과가 남는다. 레벨은 계속 올릴 수 있다. |

환골탈태 뒤에는 현재 레벨에 맞는 표지를 쓴다. 예전에 깨친 초식은 목록에 이름이 남는다. 다시 익힐 때는 첫 각성 알림을 띄우지 않는다. 여러 단계를 넘으면 처음 깨친 단계끼리만 배율을 곱한다. 각 초식은 기록에 따로 남긴다. 이 배율에는 레벨 자체의 증가분이 들어가지 않는다.

![선계 금신결의 금신불괴 2성](images/awakening-heaven.webp)

[휴대폰에서 한꺼번에 강화한 장면](images/awakening-mobile.webp) · [200%로 본 12성](images/awakening-zoom.webp) · [선계 태청결의 초식 목록](images/awakening-forms.webp)

## 내장 ImageGen 원화와 게임 파일

기존 표지 네 장을 아래 순서로 참조해 [강호 원화](../art/raw/awakening-1.png)와 [선계 원화](../art/raw/awakening-2.png)를 만들었다. 각 원화는 1086×1448이다. [표지 가공 도구](../tools/art/landscapes.ts)가 각 칸의 위아래 두 줄을 걷고 720×240 WebP로 저장한다. 새 표지 여덟 장은 모두 445,140바이트다. 표지, 초식 목록, 각성 알림은 한 파일을 함께 쓴다.

| 무공 · 공법 | 강호 | 선계 |
| --- | --- | --- |
| 심법 · 태청결 | [입문](../public/assets/manual-breath.webp) → [각성](../public/assets/manual-breath-awake.webp) | [입문](../public/assets/manual-heaven-breath.webp) → [각성](../public/assets/manual-heaven-breath-awake.webp) |
| 검법 · 어검술 | [입문](../public/assets/manual-sword.webp) → [각성](../public/assets/manual-sword-awake.webp) | [입문](../public/assets/manual-heaven-sword.webp) → [각성](../public/assets/manual-heaven-sword-awake.webp) |
| 신법 · 둔술 | [입문](../public/assets/manual-step.webp) → [각성](../public/assets/manual-step-awake.webp) | [입문](../public/assets/manual-heaven-step.webp) → [각성](../public/assets/manual-heaven-step-awake.webp) |
| 호체공 · 금신결 | [입문](../public/assets/manual-aegis.webp) → [각성](../public/assets/manual-aegis-awake.webp) | [입문](../public/assets/manual-heaven-aegis.webp) → [각성](../public/assets/manual-heaven-aegis-awake.webp) |

가공 명령은 `npx tsx tools/art/landscapes.ts --awakening-only`다. 원화 PNG는 게임 빌드에 넣지 않는다.

### 강호 생성 프롬프트

```text
Create a texture atlas of FOUR original individual premium skill illustrations for an illustrated Korean wuxia game. Portrait canvas 3:4, four equal-height borderless LANDSCAPE 3:1 strips stacked vertically, exact straight hard cuts at 25%, 50%, 75% height, edge-to-edge, no seams, no borders or dividers. Reference illustrations 1, 2, 3 and 4 provide the identity of the same black-haired martial artist, his clothing and discipline for the matching four strips IN ORDER. This is a new collection of advanced close-up portraits, faithfully maintaining the young adult male protagonist's face, hair, traditional East Asian appearance and costume. Each panel: cinematic close-up head and upper torso filling the RIGHT HALF. Place his face around x=73%, eyes at mid-height of its strip, his face clearly visible at tiny game size. He faces toward the LEFT in every panel. The left 40% stays very dark, almost black, atmospheric negative space reserved for our own lettering later. Sweep a few fine flecks of light and brushstrokes into this negative space. NO text now. Ink-black background transitions to the rich luminous color of each band on the right.
First / top band: blue meditation. Dark sapphire silk robes with gold trim, closed eyes and serene face in three-quarter view, wind in his long black hair, a river of luminous cobalt water flowing out of the darkness in a circular halo, distant waterfall, moonlight.
Second band: crimson sword art. Fiercely focused young face, hair tied with scarlet ribbon, black robes with crimson sash, behind him a surging vermilion arc of blazing energy and red maple leaves, hot orange rim lighting. His collar and shoulder are elegantly foreshortened in motion.
Third band: emerald lightness. The young man leaning forward, swift focused expression, jade green layered silks and streaming scarves, dancing green bamboo leaves and luminous emerald wind spiraling around him in the mist.
Fourth / bottom band: golden protection. Rock-solid, proud frontal three-quarter gaze and dignified posture, black and gold brocade, arms folded, huge golden translucent guardian tiger spirit in the shadow behind him, amber sparks and strong golden dawn rim lighting.
Art direction: sophisticated hand-painted East Asian manhwa with exquisite ink contours, defined eyes, flying fine hair and brocade textures, traditional mineral pigments on black lacquer, sweeping energy ribbons, thin gold leaf highlights. Highly readable strong silhouettes, rich saturated color highlights concentrated around the figure on the right over deep shadows. EACH strip is the same height. Only one human per strip. No crops through the eyes, no titles, no letters or typography, no symbols, no UI, no watermarks, no visible weapons.
```

### 선계 생성 프롬프트

```text
Create a texture atlas of FOUR original individual premium skill illustrations for an illustrated Korean wuxia game. Portrait canvas 3:4, four equal-height borderless LANDSCAPE 3:1 strips stacked vertically, exact straight hard cuts at 25%, 50%, 75% height, edge-to-edge, no seams, no borders or dividers. Reference illustrations 1, 2, 3 and 4 provide the identity of the same silver-haired immortal, his clothing and discipline for the matching four strips IN ORDER. This is a new collection of advanced close-up portraits, faithfully maintaining the young adult male protagonist's face, hair, traditional East Asian appearance and costume. Each panel: cinematic close-up head and upper torso filling the RIGHT HALF. Place his face around x=73%, eyes at mid-height of its strip, his face clearly visible at tiny game size. He faces toward the LEFT in every panel. The left 40% stays very dark, almost black, atmospheric negative space reserved for our own lettering later. Sweep a few fine flecks of light and brushstrokes into this negative space. NO text now. Ink-black background transitions to the rich luminous color of each band on the right.
First / top band: meditating immortal. Rich purple silk robes with gold embroidery, closed eyes in bliss, long flowing white hair with golden jade crown, small violet pearl of light and shining orbiting stars, a purple nebula halo behind him.
Second band: flying sword art. Intense gaze and heroic angular face, long flying white hair and golden crown, red and white ceremonial robes embroidered with gold, a spectacular fan of ethereal scarlet rays like flying swords behind him in the dark red sky.
Third band: traversing the heavens. The young immortal leans forward looking intently left, white hair and ribbons flying off to the right, deep teal robes with gold accents, streaks of brilliant turquoise lightning and curling stylized clouds on a midnight blue sky.
Fourth / bottom band: indestructible golden body. He has eyes closed and hands pressed together in prayer, flowing silver hair, ornate regal golden vestments. A tranquil colossal golden guardian spirit with closed eyes and blazing lotus halo emerging behind him to the right in the dark, golden rising specks of light against dark amber.
Art direction: sophisticated hand-painted East Asian manhwa with exquisite ink contours, defined eyes, flying fine hair and brocade textures, traditional mineral pigments on black lacquer, sweeping energy ribbons, thin gold leaf highlights. Highly readable strong silhouettes, rich saturated color highlights concentrated around the figure on the right over deep shadows. EACH strip is the same height. Only one human per strip. No crops through the eyes, no titles, no letters or typography, no symbols, no UI, no watermarks, no visible weapons.
```

## 확인한 범위

- Chrome에서 2048×983과 배율 125%, 1300×930, 1920×969, 2560×1440을 확인했다. 휴대폰은 320×568, 360×740, 390×844, 500×900을 모의했다. 실제 기기에서 성능을 재지는 않았다.
- 표지를 열기 전에는 각성 그림을 미리 받지 않는다. 선계 어검술의 각성 그림 요청을 막아 원래 어검술 표지와 글이 남는지 확인했다.
- 연출 줄이기에서는 인물 확대와 글씨 이동을 끈다. 12성에 이르는 중에도 강화 단추가 움직이지 않았다. 200%에서 영력을 10¹⁰⁰으로 놓고 재화 줄과 무공서가 화면 안에 드는지 확인했다.
- 무공 비용과 효과, 초식 조건, 저장 형식은 그대로다.
