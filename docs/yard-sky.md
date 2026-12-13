# 산문의 낮과 밤

2026-12-14 · 1.106.0 · [환경음과 함께 보는 산문의 사계절 영상](images/yard-sky.mp4) · [전각 증축과 계절 조건](sect-courtyard.md)

**문파 → 산문 둘러보기** 또는 **전각 → 산문 둘러보기**로 들어간다. 마당 위에서 **새벽, 한낮, 비, 노을, 밤** 중 하나를 누르면 그 풍경에 머물 수 있다. 전각을 고르거나 증축해도 선택은 유지된다. **자동**을 누르거나 산문을 닫고 다시 들어오면 수련 시간에 맞는 풍경으로 돌아온다.

![달빛 아래 설산과 등불이 켜진 전각 세 채](images/yard-sky-night.webp)

## 산문에서 보내는 하루

삼대 제자가 마당에 나오면 봄이다. 이대 제자부터 여름, 일대 제자부터 가을, 장로가 들어오면 겨울이 된다. 계절은 현재 문파에서 가장 높은 제자 계층을 따른다. 감상 영상에서는 25.5초 동안 네 계절을 모두 보여 주기 위해 검사용 진행 상태에서 제자 계층과 풍경을 바꿨다.

자동에서는 누적 수련 시간 24초마다 다음 풍경으로 넘어간다. 2분이면 다시 새벽이 온다. 다음 그림이 준비되면 3초에 걸쳐 바뀐다. 직접 선택했을 때는 0.95초로 줄어든다. 아래 그림을 누르면 해당 계절의 마당이 크게 열린다.

| 풍경 | 마당의 변화 | 환경음 |
| --- | --- | --- |
| [봄 새벽](images/yard-sky-spring-dawn.webp) | 산허리에 엷은 안개가 흐른다 | [나뭇잎과 산새](../public/assets/afterword/amb-17.mp3) |
| [여름 한낮](images/yard-sky-summer-noon.webp) | 처마를 비추는 햇살에 먼지가 반짝인다 | [폭포와 물총새](../public/assets/afterword/amb-10.mp3) |
| [여름비](images/yard-sky-summer-rain.webp) | 젖은 바닥에 전각이 비치고 빗방울이 떨어진 자리에 물결이 번진다 | [잔비와 물방울](../public/assets/afterword/amb-2.mp3) |
| [가을 노을](images/yard-sky-autumn-dusk.webp) | 마당이 붉게 물들고 등롱과 창호에 불이 들어온다 | [종이 스치는 소리와 처마 끝 풍경](../public/assets/afterword/amb-23.mp3) |
| [겨울밤](images/yard-sky-winter-night.webp) | 달빛 아래 등불이 일렁이고 전각 앞에 작은 불빛이 떠다닌다 | [밤의 풀벌레와 풍경](../public/assets/afterword/amb-4.mp3) |

[눈 덮인 산문의 한낮](images/yard-sky-noon.webp) · [산중에 내리는 비](images/yard-sky-rain.webp) · [390px 화면](images/yard-sky-size390.webp) · [320px 화면](images/yard-sky-size320.webp) · [320px에서 글자 200%](images/yard-sky-zoom.webp)

- 방치 수련, 자동 영입, 전각의 비용과 효과는 그대로다. 풍경 선택은 저장하지 않는다. 산문을 닫으면 마당 그림 그리기를 멈추고 뒤에서 진행 중인 장면의 환경음으로 돌아온다. 소리 크기와 음악은 기존 설정을 따른다.
- 게임이나 기기에서 **연출 줄이기**를 켜면 지금 풍경이 멈춘다. 다섯 단추를 누르면 다른 정지 그림이 바로 나타난다. 자동을 누르면 현재 수련 시각의 그림으로 이동한 뒤 그곳에서 멈춘다.
- 전각의 외형은 1·5·10레벨에 변한다. [전각별 불빛 위치와 물결](../src/stage/yard-light.ts)을 외형에 맞췄다. 그림의 전각이나 이름을 눌러 고르고 **증축**을 누르면 은자가 든다.

## 원화와 게임용 그림

[시간과 그림 선택 규칙](../src/stage/yard-sky.ts)에 따라 산문을 열었을 때 필요한 배경 한 장만 먼저 받는다. 새 그림을 받지 못하면 같은 계절의 기존 그림에 그 시각의 조명과 날씨를 입힌다. 추가한 게임용 그림 16장의 용량은 합계 3,533,752바이트다.

| 계절 | 새벽 | 한낮 | 비 | 노을 | 밤 |
| --- | --- | --- | --- | --- | --- |
| 봄 | [새벽 (기존)](../public/assets/yard-spring.webp) | [한낮](../public/assets/yard-spring-noon.webp) | [비](../public/assets/yard-spring-rain.webp) | [노을](../public/assets/yard-spring-dusk.webp) | [밤](../public/assets/yard-spring-night.webp) |
| 여름 | [새벽](../public/assets/yard-summer-dawn.webp) | [한낮 (기존)](../public/assets/yard-summer.webp) | [비](../public/assets/yard-summer-rain.webp) | [노을](../public/assets/yard-summer-dusk.webp) | [밤](../public/assets/yard-summer-night.webp) |
| 가을 | [새벽](../public/assets/yard-autumn-dawn.webp) | [한낮](../public/assets/yard-autumn-noon.webp) | [비](../public/assets/yard-autumn-rain.webp) | [노을 (기존)](../public/assets/yard-autumn.webp) | [밤](../public/assets/yard-autumn-night.webp) |
| 겨울 | [새벽 (기존)](../public/assets/yard-winter.webp) | [한낮](../public/assets/yard-winter-noon.webp) | [비](../public/assets/yard-winter-rain.webp) | [노을](../public/assets/yard-winter-dusk.webp) | [밤](../public/assets/yard-winter-night.webp) |

기존 배경 네 장을 기준으로 내장 ImageGen에서 1536×1024 원본 여덟 장을 만들었다. 한 장마다 위아래 두 풍경이 있다. [그림 변환 도구](../tools/art/landscapes.ts)는 좌우에서 3픽셀씩, 각 풍경의 위아래에서 1픽셀씩 잘라 1530×510 WebP로 저장한다. 프로젝트 루트에서 아래 명령으로 새 그림만 다시 만든다.

```powershell
node_modules/.bin/tsx.cmd tools/art/landscapes.ts --yard-sky-only
```

### 내장 ImageGen에 사용한 원본과 프롬프트

<details>
<summary>봄 · 한낮과 노을</summary>

[기준 그림](../public/assets/yard-spring.webp) · [생성 원본](../art/raw/yard-sky-spring-day.png) · 위 [한낮](../public/assets/yard-spring-noon.webp) · 아래 [노을](../public/assets/yard-spring-dusk.webp)

```text
EDIT the single supplied image of the mountain courtyard into TWO exact lighting variants on ONE production sheet. Output a 3:2 landscape sheet (1536 by 1024) containing two panoramic strips STACKED VERTICALLY. Both strips have the full canvas width and EXACTLY HALF its height, each is an ultra-wide 3:1 scene with a clean horizontal cut exactly at the midpoint. Edge-to-edge, no borders, gaps, frames, dividers, writing, UI, signs or words.
Use the supplied artwork as a strict geometry template for BOTH strips. Repeat the identical original scene twice, just change its lighting, time and atmosphere. Keep camera COMPLETELY fixed for in-game dissolves, same perspective, crop, scale, exact positions of the peaks, bridge, waterfall on the right, distant tiny pavilions at left and foliage in the upper corners. Very important: keep the straight low horizontal stone balustrade the same height, at 60% of EACH strip measured from its own top. Preserve the empty, flat open expanse of stone pavers in the bottom 37 percent of EACH strip all the way across. The game will separately place buildings on this ground. No people, no animals, no added buildings in front, no furniture, no signs. Match the original finely detailed Korean murim fantasy landscape painting, elegant crisp ink contours, translucent mineral pigment washes, luminous watercolor gradients on lightly textured paper. Rich, distinct lighting, convincing atmospheric depth and beautifully legible details even in shadow. Spring. Keep the delicate pink plum blossom framing branches on both upper corners and scattered petals.
TOP HALF: Brilliant cloud-dappled MIDDAY. Clear cobalt-blue sky above bright puffy cumulus and radiant warm sunlit stone, crisp dappled shadows and bright clean distant mountains. No solar disc in view.
BOTTOM HALF: Stunning SUNSET. A low golden solar disc at two thirds of the width, streaks of molten amber and fiery peach through coral clouds, mauve shadows on distant peaks, honey-colored reflections on the warm pavers and very long shadows. The first lights are appearing in distant pavilions.
```

</details>

<details>
<summary>여름 · 새벽과 노을</summary>

[기준 그림](../public/assets/yard-summer.webp) · [생성 원본](../art/raw/yard-sky-summer-day.png) · 위 [새벽](../public/assets/yard-summer-dawn.webp) · 아래 [노을](../public/assets/yard-summer-dusk.webp)

```text
EDIT the single supplied image of the mountain courtyard into TWO exact lighting variants on ONE production sheet. Output a 3:2 landscape sheet (1536 by 1024) containing two panoramic strips STACKED VERTICALLY. Both strips have the full canvas width and EXACTLY HALF its height, each is an ultra-wide 3:1 scene with a clean horizontal cut exactly at the midpoint. Edge-to-edge, no borders, gaps, frames, dividers, writing, UI, signs or words.
Use the supplied artwork as a strict geometry template for BOTH strips. Repeat the identical original scene twice, just change its lighting, time and atmosphere. Keep camera COMPLETELY fixed for in-game dissolves, same perspective, crop, scale, exact positions of the peaks, bridge, waterfall on the right, distant tiny pavilions at left and foliage in the upper corners. Very important: keep the straight low horizontal stone balustrade the same height, at 60% of EACH strip measured from its own top. Preserve the empty, flat open expanse of stone pavers in the bottom 37 percent of EACH strip all the way across. The game will separately place buildings on this ground. No people, no animals, no added buildings in front, no furniture, no signs. Match the original finely detailed Korean murim fantasy landscape painting, elegant crisp ink contours, translucent mineral pigment washes, luminous watercolor gradients on lightly textured paper. Rich, distinct lighting, convincing atmospheric depth and beautifully legible details even in shadow. Summer. Keep the deep green bamboo at left and the drooping green willow at right, vivid lush hills and multiple waterfalls.
TOP HALF: Misty PRE-DAWN, pearly cool lavender-blue shadows, silver fog threading gently among the mountain spires, coral and soft peach light breaking along the low horizon just before sunrise, pale cool stone with a touch of reflected rose.
BOTTOM HALF: Stunning SUNSET. A low golden solar disc at two thirds of the width, streaks of molten amber and fiery peach through coral clouds, mauve shadows on distant peaks, honey-colored reflections on the warm pavers and very long shadows. The first lights are appearing in distant pavilions.
```

</details>

<details>
<summary>가을 · 새벽과 한낮</summary>

[기준 그림](../public/assets/yard-autumn.webp) · [생성 원본](../art/raw/yard-sky-autumn-day.png) · 위 [새벽](../public/assets/yard-autumn-dawn.webp) · 아래 [한낮](../public/assets/yard-autumn-noon.webp)

```text
EDIT the single supplied image of the mountain courtyard into TWO exact lighting variants on ONE production sheet. Output a 3:2 landscape sheet (1536 by 1024) containing two panoramic strips STACKED VERTICALLY. Both strips have the full canvas width and EXACTLY HALF its height, each is an ultra-wide 3:1 scene with a clean horizontal cut exactly at the midpoint. Edge-to-edge, no borders, gaps, frames, dividers, writing, UI, signs or words.
Use the supplied artwork as a strict geometry template for BOTH strips. Repeat the identical original scene twice, just change its lighting, time and atmosphere. Keep camera COMPLETELY fixed for in-game dissolves, same perspective, crop, scale, exact positions of the peaks, bridge, waterfall on the right, distant tiny pavilions at left and foliage in the upper corners. Very important: keep the straight low horizontal stone balustrade the same height, at 60% of EACH strip measured from its own top. Preserve the empty, flat open expanse of stone pavers in the bottom 37 percent of EACH strip all the way across. The game will separately place buildings on this ground. No people, no animals, no added buildings in front, no furniture, no signs. Match the original finely detailed Korean murim fantasy landscape painting, elegant crisp ink contours, translucent mineral pigment washes, luminous watercolor gradients on lightly textured paper. Rich, distinct lighting, convincing atmospheric depth and beautifully legible details even in shadow. Autumn. Keep the scarlet and orange maple branches on both upper corners and the small fallen maple leaves.
TOP HALF: Misty PRE-DAWN, pearly cool lavender-blue shadows, silver fog threading gently among the mountain spires, coral and soft peach light breaking along the low horizon just before sunrise, pale cool stone with a touch of reflected rose.
BOTTOM HALF: Brilliant cloud-dappled MIDDAY. Clear cobalt-blue sky above bright puffy cumulus and radiant warm sunlit stone, crisp dappled shadows and bright clean distant mountains. No solar disc in view.
```

</details>

<details>
<summary>겨울 · 한낮과 노을</summary>

[기준 그림](../public/assets/yard-winter.webp) · [생성 원본](../art/raw/yard-sky-winter-day.png) · 위 [한낮](../public/assets/yard-winter-noon.webp) · 아래 [노을](../public/assets/yard-winter-dusk.webp)

```text
EDIT the single supplied image of the mountain courtyard into TWO exact lighting variants on ONE production sheet. Output a 3:2 landscape sheet (1536 by 1024) containing two panoramic strips STACKED VERTICALLY. Both strips have the full canvas width and EXACTLY HALF its height, each is an ultra-wide 3:1 scene with a clean horizontal cut exactly at the midpoint. Edge-to-edge, no borders, gaps, frames, dividers, writing, UI, signs or words.
Use the supplied artwork as a strict geometry template for BOTH strips. Repeat the identical original scene twice, just change its lighting, time and atmosphere. Keep camera COMPLETELY fixed for in-game dissolves, same perspective, crop, scale, exact positions of the peaks, bridge, waterfall on the right, distant tiny pavilions at left and foliage in the upper corners. Very important: keep the straight low horizontal stone balustrade the same height, at 60% of EACH strip measured from its own top. Preserve the empty, flat open expanse of stone pavers in the bottom 37 percent of EACH strip all the way across. The game will separately place buildings on this ground. No people, no animals, no added buildings in front, no furniture, no signs. Match the original finely detailed Korean murim fantasy landscape painting, elegant crisp ink contours, translucent mineral pigment washes, luminous watercolor gradients on lightly textured paper. Rich, distinct lighting, convincing atmospheric depth and beautifully legible details even in shadow. Winter. Keep the snow on the pines on both upper corners, snowy rocks along the sides and the vast mountain range frosted white. The paving is cleared.
TOP HALF: Brilliant cloud-dappled MIDDAY. Clear cobalt-blue sky above bright puffy cumulus and radiant warm sunlit stone, crisp dappled shadows and bright clean distant mountains. No solar disc in view.
BOTTOM HALF: Stunning SUNSET. A low golden solar disc at two thirds of the width, streaks of molten amber and fiery peach through coral clouds, mauve shadows on distant peaks, honey-colored reflections on the warm pavers and very long shadows. The first lights are appearing in distant pavilions.
```

</details>

<details>
<summary>봄 · 비와 밤</summary>

[기준 그림](../public/assets/yard-spring.webp) · [생성 원본](../art/raw/yard-sky-spring-weather.png) · 위 [비](../public/assets/yard-spring-rain.webp) · 아래 [밤](../public/assets/yard-spring-night.webp)

```text
EDIT the single supplied image of the mountain courtyard into TWO exact lighting variants on ONE production sheet. Output a 3:2 landscape sheet (1536 by 1024) containing two panoramic strips STACKED VERTICALLY. Both strips have the full canvas width and EXACTLY HALF its height, each is an ultra-wide 3:1 scene with a clean horizontal cut exactly at the midpoint. Edge-to-edge, no borders, gaps, frames, dividers, writing, UI, signs or words.
Use the supplied artwork as a strict geometry template for BOTH strips. Repeat the identical original scene twice, just change its lighting, time and atmosphere. Keep camera COMPLETELY fixed for in-game dissolves, same perspective, crop, scale, exact positions of the peaks, bridge, waterfall on the right, distant tiny pavilions at left and foliage in the upper corners. Very important: keep the straight low horizontal stone balustrade the same height, at 60% of EACH strip measured from its own top. Preserve the empty, flat open expanse of stone pavers in the bottom 37 percent of EACH strip all the way across. The game will separately place buildings on this ground. No people, no animals, no added buildings in front, no furniture, no signs. Match the original finely detailed Korean murim fantasy landscape painting, elegant crisp ink contours, translucent mineral pigment washes, luminous watercolor gradients on lightly textured paper. Rich, distinct lighting, convincing atmospheric depth and beautifully legible details even in shadow. Spring. Keep the delicate pink plum blossom framing branches on both upper corners and scattered petals.
TOP HALF: Soft daytime MOUNTAIN RAIN. No sun. Vast rolling silver storm clouds and layers of cool blue-gray mist veiling distant ridges. Fine distant rain. The stone paving is wet and glistening with shallow puddles, textured sky reflections on the stone. Keep the original ground and perspective, do not make it a lake. A few warm lights in the distant pavilion contrast with cool jade mountains.
BOTTOM HALF: Luminous MOONLIT NIGHT. A beautiful full ivory moon against a deep indigo-blue starry sky, centered at 34% of the width and about 20% down in this strip, with a fine veil of wispy clouds. Rich blue, teal and violet misty mountains and silver waterfall. Many tiny warm amber window lights in the distant hilltop buildings. A few small traditional warm glowing stone lanterns along the far railing, two small glowing amber silk lanterns hanging from the framing branches at the extreme left and right edges. Cool moonlight on the blue paving and short pools of reflected lantern light. Magical and quiet, carefully detailed, not too dark.
```

</details>

<details>
<summary>여름 · 비와 밤</summary>

[기준 그림](../public/assets/yard-summer.webp) · [생성 원본](../art/raw/yard-sky-summer-weather.png) · 위 [비](../public/assets/yard-summer-rain.webp) · 아래 [밤](../public/assets/yard-summer-night.webp)

```text
EDIT the single supplied image of the mountain courtyard into TWO exact lighting variants on ONE production sheet. Output a 3:2 landscape sheet (1536 by 1024) containing two panoramic strips STACKED VERTICALLY. Both strips have the full canvas width and EXACTLY HALF its height, each is an ultra-wide 3:1 scene with a clean horizontal cut exactly at the midpoint. Edge-to-edge, no borders, gaps, frames, dividers, writing, UI, signs or words.
Use the supplied artwork as a strict geometry template for BOTH strips. Repeat the identical original scene twice, just change its lighting, time and atmosphere. Keep camera COMPLETELY fixed for in-game dissolves, same perspective, crop, scale, exact positions of the peaks, bridge, waterfall on the right, distant tiny pavilions at left and foliage in the upper corners. Very important: keep the straight low horizontal stone balustrade the same height, at 60% of EACH strip measured from its own top. Preserve the empty, flat open expanse of stone pavers in the bottom 37 percent of EACH strip all the way across. The game will separately place buildings on this ground. No people, no animals, no added buildings in front, no furniture, no signs. Match the original finely detailed Korean murim fantasy landscape painting, elegant crisp ink contours, translucent mineral pigment washes, luminous watercolor gradients on lightly textured paper. Rich, distinct lighting, convincing atmospheric depth and beautifully legible details even in shadow. Summer. Keep the deep green bamboo at left and the drooping green willow at right, vivid lush hills and multiple waterfalls.
TOP HALF: Soft daytime MOUNTAIN RAIN. No sun. Vast rolling silver storm clouds and layers of cool blue-gray mist veiling distant ridges. Fine distant rain. The stone paving is wet and glistening with shallow puddles, textured sky reflections on the stone. Keep the original ground and perspective, do not make it a lake. A few warm lights in the distant pavilion contrast with cool jade mountains.
BOTTOM HALF: Luminous MOONLIT NIGHT. A beautiful full ivory moon against a deep indigo-blue starry sky, centered at 34% of the width and about 20% down in this strip, with a fine veil of wispy clouds. Rich blue, teal and violet misty mountains and silver waterfall. Many tiny warm amber window lights in the distant hilltop buildings. A few small traditional warm glowing stone lanterns along the far railing, two small glowing amber silk lanterns hanging from the framing branches at the extreme left and right edges. Cool moonlight on the blue paving and short pools of reflected lantern light. Magical and quiet, carefully detailed, not too dark.
```

</details>

<details>
<summary>가을 · 비와 밤</summary>

[기준 그림](../public/assets/yard-autumn.webp) · [생성 원본](../art/raw/yard-sky-autumn-weather.png) · 위 [비](../public/assets/yard-autumn-rain.webp) · 아래 [밤](../public/assets/yard-autumn-night.webp)

```text
EDIT the single supplied image of the mountain courtyard into TWO exact lighting variants on ONE production sheet. Output a 3:2 landscape sheet (1536 by 1024) containing two panoramic strips STACKED VERTICALLY. Both strips have the full canvas width and EXACTLY HALF its height, each is an ultra-wide 3:1 scene with a clean horizontal cut exactly at the midpoint. Edge-to-edge, no borders, gaps, frames, dividers, writing, UI, signs or words.
Use the supplied artwork as a strict geometry template for BOTH strips. Repeat the identical original scene twice, just change its lighting, time and atmosphere. Keep camera COMPLETELY fixed for in-game dissolves, same perspective, crop, scale, exact positions of the peaks, bridge, waterfall on the right, distant tiny pavilions at left and foliage in the upper corners. Very important: keep the straight low horizontal stone balustrade the same height, at 60% of EACH strip measured from its own top. Preserve the empty, flat open expanse of stone pavers in the bottom 37 percent of EACH strip all the way across. The game will separately place buildings on this ground. No people, no animals, no added buildings in front, no furniture, no signs. Match the original finely detailed Korean murim fantasy landscape painting, elegant crisp ink contours, translucent mineral pigment washes, luminous watercolor gradients on lightly textured paper. Rich, distinct lighting, convincing atmospheric depth and beautifully legible details even in shadow. Autumn. Keep the scarlet and orange maple branches on both upper corners and the small fallen maple leaves.
TOP HALF: Soft daytime MOUNTAIN RAIN. No sun. Vast rolling silver storm clouds and layers of cool blue-gray mist veiling distant ridges. Fine distant rain. The stone paving is wet and glistening with shallow puddles, textured sky reflections on the stone. Keep the original ground and perspective, do not make it a lake. A few warm lights in the distant pavilion contrast with cool jade mountains.
BOTTOM HALF: Luminous MOONLIT NIGHT. A beautiful full ivory moon against a deep indigo-blue starry sky, centered at 34% of the width and about 20% down in this strip, with a fine veil of wispy clouds. Rich blue, teal and violet misty mountains and silver waterfall. Many tiny warm amber window lights in the distant hilltop buildings. A few small traditional warm glowing stone lanterns along the far railing, two small glowing amber silk lanterns hanging from the framing branches at the extreme left and right edges. Cool moonlight on the blue paving and short pools of reflected lantern light. Magical and quiet, carefully detailed, not too dark.
```

</details>

<details>
<summary>겨울 · 비와 밤</summary>

[기준 그림](../public/assets/yard-winter.webp) · [생성 원본](../art/raw/yard-sky-winter-weather.png) · 위 [비](../public/assets/yard-winter-rain.webp) · 아래 [밤](../public/assets/yard-winter-night.webp)

```text
EDIT the single supplied image of the mountain courtyard into TWO exact lighting variants on ONE production sheet. Output a 3:2 landscape sheet (1536 by 1024) containing two panoramic strips STACKED VERTICALLY. Both strips have the full canvas width and EXACTLY HALF its height, each is an ultra-wide 3:1 scene with a clean horizontal cut exactly at the midpoint. Edge-to-edge, no borders, gaps, frames, dividers, writing, UI, signs or words.
Use the supplied artwork as a strict geometry template for BOTH strips. Repeat the identical original scene twice, just change its lighting, time and atmosphere. Keep camera COMPLETELY fixed for in-game dissolves, same perspective, crop, scale, exact positions of the peaks, bridge, waterfall on the right, distant tiny pavilions at left and foliage in the upper corners. Very important: keep the straight low horizontal stone balustrade the same height, at 60% of EACH strip measured from its own top. Preserve the empty, flat open expanse of stone pavers in the bottom 37 percent of EACH strip all the way across. The game will separately place buildings on this ground. No people, no animals, no added buildings in front, no furniture, no signs. Match the original finely detailed Korean murim fantasy landscape painting, elegant crisp ink contours, translucent mineral pigment washes, luminous watercolor gradients on lightly textured paper. Rich, distinct lighting, convincing atmospheric depth and beautifully legible details even in shadow. Winter. Keep the snow on the pines on both upper corners, snowy rocks along the sides and the vast mountain range frosted white. The paving is cleared.
TOP HALF: Soft daytime MOUNTAIN RAIN. No sun. Vast rolling silver storm clouds and layers of cool blue-gray mist veiling distant ridges. Fine distant rain. The stone paving is wet and glistening with shallow puddles, textured sky reflections on the stone. Keep the original ground and perspective, do not make it a lake. A few warm lights in the distant pavilion contrast with cool jade mountains.
BOTTOM HALF: Luminous MOONLIT NIGHT. A beautiful full ivory moon against a deep indigo-blue starry sky, centered at 34% of the width and about 20% down in this strip, with a fine veil of wispy clouds. Rich blue, teal and violet misty mountains and silver waterfall. Many tiny warm amber window lights in the distant hilltop buildings. A few small traditional warm glowing stone lanterns along the far railing, two small glowing amber silk lanterns hanging from the framing branches at the extreme left and right edges. Cool moonlight on the blue paving and short pools of reflected lantern light. Magical and quiet, carefully detailed, not too dark.
```

</details>

## 확인한 범위

- [단위 테스트](../src/stage/yard-sky.test.ts)로 시간 경계, 배경과 환경음 파일, 그림을 기다리는 동안의 동작, 연속 선택, 연출 줄이기, 기존 원화로의 복귀를 확인한다.
- [브라우저 검사](../tools/browser-smoke.mjs)에서 산문을 열기 전의 요청, 밤에 표국을 터치해 증축하는 과정, 닫은 뒤 초점과 자동 모드 복귀, 큰 글자와 연출 줄이기를 확인한다.
- 별도 Chrome 검사에서 스무 풍경과 환경음을 확인했다. 자동으로 새벽에서 한낮으로 넘어갔고, 연출 줄이기를 켠 뒤 수련 시간을 다음 풍경까지 넘겨도 같은 그림을 유지했다. 겨울밤 그림을 차단해도 기존 겨울 그림으로 표국을 11레벨까지 증축했다.
- 가로 320~2560px와 844×390 가로 모드, 320px에서 글자 200%를 확인했다. 저사양 안드로이드와 iOS Safari 실기기 및 실제 이용자 관찰은 남아 있다.
