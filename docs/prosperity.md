# 문파의 번영

1.105.0부터 100명과 500명의 전경은 4초 안에서 [등불제와 대연회의 밤](festival.md)으로 이어진다. 연대기에서는 문파의 번영 아래 **문파의 하루**에서 축제의 세부 장면을 감상한다.

2026-12-13 · 1.98.0 · [문서 지도](README.md) · [산문 둘러보기](sect-courtyard.md) · [환골탈태 뒤 복귀](return-climb.md)

쌍봉 사이로 해가 뜬다. 소하가 처음 들어온 산문 뒤에 기와지붕이 늘어서고, 마침내 양쪽 산등성이에 이르도록 전각들이 이어진다. 제자 수는 삼대 제자부터 장로까지 합산한다.

| 기존 업적 | 제자 수 | 무대에서 펼쳐지는 풍경 |
| --- | ---: | --- |
| 개파조사의 길 | 1명 | [첫 제자](images/prosperity-1.webp)가 들어서는 봄 새벽의 산문 |
| 백인 문파 | 100명 | [백인 문파](images/prosperity-100.webp)의 푸른 깃발과 여름 연무장 |
| 오백 문도 | 500명 | [오백 문도](images/prosperity-500.webp)가 모인 가을 저녁의 대전각 |

![오백 문도와 연대기의 세 장면 선택](images/prosperity-record.webp)

## 장면을 보는 법

- 성장 업적을 달성하면 전경을 4초 동안 무대에 펼친다. 일류에 오를 때는 돌파 그림이 먼저 나온다. 자동 진행은 계속된다. 비무와 돌파, 복귀 안내가 겹치면 이쪽에 자리를 내준다.
- **문파 → 문파의 번영**을 누르면 연대기의 최신 전경으로 이동한다. **강호 기록 → 연대기**에서는 돌파의 기록 아래에 있다. 이전 장면을 읽던 중 분신이 더 많은 제자를 맞아도 선택한 장면이 바뀌지 않는다.
- 기존 저장과 폐관 중 지나온 장면도 지금의 제자 수로 찾는다. 업적 보상을 받기 전에도 볼 수 있다. 저장 형식과 비용, 생산량, 전투 수치는 그대로다.
- [넓은 하계 무대](images/prosperity-stage.webp)에서는 기존 제자 대열 옆에 다섯 명 또는 아홉 명이 권법을 수련한다. 그림을 그리는 좌표로 너비가 620 미만이거나 비무·출정 중이면 추가 대열을 걷는다. 기존 계절과 전각은 각각 제자 계층과 증축 레벨을 따른다.
- [휴대폰 폭](images/prosperity-mob-360.webp)에서는 글을 아래로 내리고 [글자 200%](images/prosperity-zoom.webp)에서는 단추도 줄을 바꾼다. 연출을 줄이면 전경의 움직임과 전환을 끈다. 그림을 불러오지 못하면 기존 산문 그림에 장면 이름과 설명을 남긴다.

## 환골탈태 뒤 떨림

1920×1086 창에서 환골탈태를 마치면 복귀 안내가 생긴다. 왼쪽 단에서 무대를 뺀 실제 높이는 482.5625px로 일정했지만, 각 높이를 정수로 반올림하고 빼면 482px와 483px가 번갈아 나왔다. 그 차이로 무대가 500.625px와 504px를 매 프레임 오갔다.

[화면 배율 계산](../src/ui/scale.ts)에서 소수점까지 잰 높이를 사용한다. 같은 창에서 무대는 500.625px로 유지됐다. [단위 테스트](../src/ui/scale.test.ts)와 [브라우저 검사](../tools/browser-smoke.mjs)에 재발 검사를 넣었다. Chrome에서 1760, 1920, 2048, 2560 너비별로 창 높이를 94가지씩 바꾸며 확인했다. 휴대폰은 Chrome으로 모의했다. 저사양 Android와 iOS Safari 실기기 확인은 남아 있다.

## 원본과 게임용 파일

내장 ImageGen으로 각 장면을 한 장씩 만들었다. 원화의 인물과 건물은 그대로 두고 투명 캔버스에 앞줄 제자들의 권법 동작과 깃발, 향연, 구름, 꽃잎과 낙엽을 그린다. [가공 스크립트](../tools/art/landscapes.ts)는 `npx tsx tools/art/landscapes.ts --prosperity-only`로 실행한다. 1680×700 WebP 세 장은 합계 1,254,386바이트다. 해당 장면을 열 때만 요청한다.

| 장면 | 원본 PNG | 게임용 WebP |
| --- | --- | --- |
| 첫 제자 | [prosperity-1.png](../art/raw/prosperity-1.png) | [prosperity-1.webp](../public/assets/prosperity-1.webp) |
| 백인 문파 | [prosperity-100.png](../art/raw/prosperity-100.png) | [prosperity-100.webp](../public/assets/prosperity-100.webp) |
| 오백 문도 | [prosperity-500.png](../art/raw/prosperity-500.png) | [prosperity-500.webp](../public/assets/prosperity-500.webp) |

## 생성 프롬프트

공통 문단 뒤에 해당 장면의 문단을 한 줄 내려 붙였다.

### 공통

Use case: stylized-concept. Asset: a single finished, borderless 2.4:1 ultra-wide landscape panorama (e.g. 1920 x 800) for a premium Korean murim idle game's illustrated chronicle. Compose like an exquisite hand-painted wuxia historical animation film establishing shot, gorgeous East Asian ink-and-color painting, clear fine outlines on the timber and tiles, elegant dry ink textures on weathered rock, luminous layered watercolor washes, crisp focus and atmospheric depth. Landscape fills the entire frame. A slightly elevated view from the near side of a broad mountain training courtyard, looking towards a distinctive pair of tall split granite peaks in the far center, waterfalls streaming down the cliffs on the right, a framing windswept old black pine curling in from upper left. A recognizable open wooden entrance gate with vermilion columns, dark teal upturned tiled roof and a single little red tassel under each corner at center-left. Slate paving and low stone balustrades. Leave the nearest paving (center x=30–70% at y=76–90%) empty to receive animated characters in game. Keep all key storytelling visible across the middle 70% height. Richly painterly and memorable, tactile and elegant. No text, no letters, no signage or calligraphy, no seals, no logos, no borders, no UI, no collage, no modern objects, no 3D or photorealism.

### 첫 제자

First disciple. Intimate dawn in early spring. A very humble mountainside martial arts school, only the small rustic timber gate, a worn stone stair, a little solitary wood training cottage on the right, a fence and mist-shrouded mountains, one little blossoming pink plum tree and petals drifting. Pale warm apricot light pouring in from behind the peaks into soft turquoise mountain haze. In the middle distance near the gate a single small human figure in simple blue-grey robes with hair tied up, seen from behind looking into the school. No other people. Tender, quiet and full of promise.

### 백인 문파

One hundred disciples. Bright summer morning with warm sunlight raking through jade-green mountain mist. A thriving martial-arts school, a handsome tiered wooden training hall above wide steps in the middle behind the gate, several linked traditional tiled-roof dormitories with ochre walls and wooden colonnades, gold and indigo pennants, lush pines on dark ridges, sunlit ivory clouds. In the MIDDLE DISTANCE, dozens of small adult disciples wearing white and indigo robes practicing in ordered rows of synchronized open handed martial arts poses on the training courts, mostly facing away from the viewer. Keep the nearest paving empty. A vivid feeling of fellowship, discipline, and a place made by human hands.

### 오백 문도

Five hundred disciples. Breathtaking scale at sunset in autumn, rich vermilion and gold, blue-black shadows, golden sunbeams flood the clouds. Pull back to a heroic wide view looking across an enormous, very disciplined gathering of hundreds of tiny white-robed adult disciples seen from behind in precise martial arts lines on multiple open terraces in the middle distance. Beyond the original small gate a towering majestic symmetrical pagoda-roofed grand hall at the very center, deep red pillars, dark tiled roofs edged in exquisite sunlit gold; hundreds of traditional roofs climb up the misty mountain ridges on both sides behind it, connected by long arched stone bridges spanning waterfalls and a sea of clouds. Fluttering crimson banners without symbols. Red maples. Awe-inspiring yet peaceful and refined. Keep the nearest paving empty.
