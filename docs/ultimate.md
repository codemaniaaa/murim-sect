# 절초를 쓰는 한순간

2026-12-13 · 1.94.0 · [소리와 함께 보는 절초 세 장면](images/ultimate.mp4) · [전체 화면](images/ultimate-desktop.webp)

강호에서는 검은 머리칼 사이로 금빛 눈이 빛난다. 선계에서는 은빛 머리칼을 가로지르는 푸른 빛이 청룡의 눈으로 이어진다. 두 장면 모두 주인공과 영물이 상대를 향해 시선을 모은다.

![강호에서 봉황과 함께 백홍관일을 쓰는 모습](images/ultimate-phoenix.webp)

| 영상에서 시작하는 때 | 비무 |
| --- | --- |
| 0초 | 강호에서 25위 권사에게 백홍관일을 쓴다. 붓끝에 맞춰 불티가 튄다. |
| 3초 | 선계에서 13위 억 년 야차에게 검기충소를 쓴다. 푸른 잔광이 퍼지고 다시 공방이 이어진다. |
| 6초 | 강호에서 21위 검객을 유성간월로 꺾는다. 결정타의 두 획과 지면 충격파가 한 번만 번진다. |

영상에는 게임의 무대 캔버스와 효과음을 담았다. 무대 바깥의 승리 족자는 아래 휴대폰 화면에서 확인할 수 있다.

## 타격과 판정

[절초](../src/core/game.ts)를 쓰는 순간 피해를 적용하고 재사용 대기시간을 잰다. [무대](../src/stage/stage.ts)에서는 초식 이름 아래에 이때 계산한 피해량을 적는다. 타격마다 뜨는 작은 숫자는 잠시 걷는다.

- 비무가 이어지면 [공방 동작](../src/stage/juice.ts)이 평소의 24%로 느려진다. 기존 [절초 효과음](../public/assets/sfx/ult.mp3)의 첫 강박에 맞춰 170밀리초에 붓끝이 상대에게 닿는다. 55밀리초 동안 동작을 멈췄다가 발동 후 475밀리초에 원래 속도로 돌아온다. 제한 시간과 체력은 게임의 시계를 그대로 따른다.
- [컷인](../src/stage/form-cutin.ts)은 흔들리는 무대 밖에서 최대 1.1초 동안 보인다. 넓은 화면에서는 체력과 시계가 작아진다. 좁은 화면에서는 두 눈의 높이를 기준으로 원화의 바깥 여백을 덜어 낸다.
- 절초로 판이 끝나면 승리 충격파를 한 번 그린다. 즉시 승부가 나면 컷인은 620밀리초에 걷히고 [승리 족자](../src/ui/duel-book.css)가 이어진다. 다음 비무는 원래 시각에 시작한다.
- 연출 줄이기를 켰거나 이미 이긴 상대와 반복해서 겨루면 움직임 없이 초식과 피해량만 보여 준다. 그림을 제때 받지 못한 판에서는 글자가 중간에 옆으로 밀리지 않도록 한 번 정한 자리를 지킨다.

| 선계의 검기충소 | 연출 줄이기 |
| --- | --- |
| ![청룡과 검기충소](images/ultimate-dragon.webp) | ![초식과 피해량만 보이는 무대](images/ultimate-calm.webp) |

| 폭 320px에서 200% 확대 | 절초로 끝낸 판 | 뒤이어 나타난 승리와 명성 |
| --- | --- | --- |
| ![확대한 백홍관일](images/ultimate-zoom.webp) | ![청룡과 마지막 일격](images/ultimate-finish.webp) | ![승리와 명성 보상](images/ultimate-result.webp) |

## 내장 ImageGen으로 그린 두 장

| 세계 | 생성할 때 참조한 그림 순서 | 원화 | 게임에서 받는 그림 |
| --- | --- | --- | --- |
| 강호 | [주인공](../public/assets/portrait-8.webp), [봉황](../public/assets/art-phoenix.webp) | [봉황과 주인공](../art/raw/cutin-phoenix.png) | [130KiB](../public/assets/cutin-phoenix.webp) |
| 선계 | [주인공](../public/assets/portrait-16.webp), [청룡](../public/assets/art-dragon.webp), [강호의 컷인](../art/raw/cutin-phoenix.png) | [청룡과 주인공](../art/raw/cutin-dragon.png) | [169KiB](../public/assets/cutin-dragon.webp) |

원화는 각각 2172×724다. `npx tsx tools/art/landscapes.ts --cutin-only`로 1200×400 WebP 두 장을 만든다. 표지를 걷고 절초를 배운 뒤 지금 있는 세계의 그림만 요청한다. 연출을 줄인 상태에서는 새로 요청하지 않는다. 글씨와 피해 수치, 낙관, 눈빛과 금실은 무대에서 그린다.

<details>
<summary>강호의 생성 프롬프트</summary>

```text
Create an ORIGINAL cinematic skill cut-in for an illustrated Korean wuxia RPG. Use the two uploaded game art references as the identity of the same young adult, long raven-haired martial artist and the fire phoenix. New illustration, full bleed opaque horizontal panoramic landscape aspect ratio 3:1 or as wide as possible. A beautifully painted EXTREME CLOSE-UP of the male hero lunging RIGHT in a fierce concentrated three-quarter profile, both intense eyes visible, head lowered, eyebrows knitted, loose black hair flying left across his face in fine strands. His luminous golden eye is near 62% across the canvas, at mid height. Thin scarlet ribbon and hint of red silk at edges. Behind his hair at LEFT a dramatic, enormous mythical vermilion phoenix head of fire, facing RIGHT, recognizable sharp golden hooked beak, blazing iris at 22% across and mid height. BOTH the hero's sharp gold eye and phoenix eye are aligned horizontally in the exact center strip of this image. Two profiles in the same direction, man in foreground, phoenix spirit behind, no other figures. Large readable forms as if from a prestige manhwa splash panel, crisp delicate ink contours, hand-painted mineral pigment shading of the skin, flying incandescent embers and gold flecks, thick energetic dry brush streaks. Obsidian black, lacquer reds and molten amber lighting from right. Rightmost 18 percent fades to deep near-black with sparse horizontal glowing speed lines. Camera so close that the top of his hair, chin and shoulder are cropped by edges. One seamless scene with the faces filling the canvas, no division, no framing. NO text, no letters or symbols, no borders, no logo, no weapon, no interface.
```

</details>

<details>
<summary>선계의 생성 프롬프트</summary>

```text
Use case: original premium illustrated manhwa skill cut-in, very wide horizontal game art 3:1 ratio. The first reference is the immortal version of this game's male hero, the second reference the eastern azure dragon. The third reference is the matching mortal-world panel for style and precise composition only. Paint its IMMORTAL WORLD counterpart as one NEW and different dramatic scene. Same fierce adult male hero at right, now with long ink-black hair with strong silver white streaks whipping diagonally across his face, intense luminous pale blue-green eyes, face angled downward a little and looking powerfully RIGHT, a hint of royal-blue fabric with gold dragon embroidery and silver head ornament. On the left where the bird used to be, an enormous ornate blue-green Chinese LONG DRAGON head with whiskers, horns, reptilian turquoise scales and gold eyelashes, not a bird. Its gaze also to the RIGHT, upper lip curled to show white fangs. Very cold cyan-blue light on pale skin, icy jade energy and gold dust against midnight indigo, slashes of brilliant turquoise. NO warm fire. EXTREME close-up. Align both gazes in the center horizontal strip: dragon eye on left at (22% width, 45% height), man's near eye on right at (69% width, 50% height). Their flowing hair and whiskers merge like sweeping fine Chinese ink strokes. Crisp delicate ink lines and luminous highlights with deep blacks and mineral pigments, masterwork manhwa. Last 13% right edge fades to near black, sparse fine streaks. Full bleed opaque, one seamless panorama. No text or symbols of any kind, no border, absolutely no lettering, logos, UI, other people, weapon or phoenix.
```

</details>

## 확인한 범위

[단위 검사](../src/stage/juice.test.ts)는 감속 시간과 두 눈의 위치, 낙관의 여백, 원화가 없는 경우와 종료 시각을 확인한다. [Chrome 검사](../tools/browser-smoke.mjs)에서는 실제로 무대에 그린 그림과 글자, 승리 족자의 순서, 연출 줄이기를 살핀다. [표지 검사](../tools/title-loading.mjs)에서는 입문 전에 절초 원화가 전송되는지도 확인한다.

Chrome에서 320×568, 390×844, 500×868, 1300×930, 1444×900, 1920×969, 2048×983, 2560×1440 배치를 확인했다. 작은 화면에서 절초로 끝나는 상황은 검사 중 상대의 남은 체력을 1로 맞춰 재현했다. 자동 발동과 원화 요청이 실패한 경우도 따로 확인했다.

영상은 검사 빌드에서 경지와 무공 레벨, 상대를 설정한 뒤 게임이 계산한 체력과 승패를 그대로 썼다. 한 프레임에 60분의 1초씩 진행했고, 게임이 예약한 소리는 `OfflineAudioContext`에서 같은 시각에 재생했다. 1216×496, 초당 60프레임, 9초, 48kHz 스테레오다. 휴대폰 실기기의 프레임 유지율과 스피커 지연은 측정하지 않았다.
