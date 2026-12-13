# 비무의 소리

2026-12-13 · 1.92.0 · [문서 지도](README.md) · [비무 세 판 보기](images/duel-sounds.mp4) · [여섯 소리 듣기](audio/duel-sounds.wav)

**설정 → 소리 → 미리 듣기 → 비무**에서 듣고 싶은 그림을 누른다. 처음 설정에서도 여섯 소리를 모두 시험해 볼 수 있다. 실제 비무 중에도 들으려면 효과음 아래의 **큰 순간에만 울린다**를 끈다. 단추가 흐리면 ‘모든 소리’와 ‘효과음’을 켜고 효과음 음량을 올린다.

[PC에서 본 설정창](images/duel-sounds-settings.webp) · [주요 장면의 소리](resonance.md) · [경지별 무공](duel-arts.md)

![390×844 화면에서 소리 설정과 여섯 그림을 한 번에 보는 모습](images/duel-sounds-phone.webp)

## 녹음 순서와 게임용 그림

[녹음](audio/duel-sounds.wav)은 Chrome에서 효과음 음량을 처음 값인 70으로 두고 카드 여섯 장을 차례로 눌러 담았다. 48kHz, 16비트 스테레오로 약 7초다. 그림을 누르면 해당 WebP 파일이 열린다.

| 순서 | 그림 | 비무에서 들리는 순간 |
| --- | --- | --- |
| 1 | [검기](../public/assets/duel-sound-sword.webp) | 검기가 닿으면 타격 녹음 세 벌 중 하나에 두 줄기 가는 쇳소리가 남는다. |
| 2 | [장풍](../public/assets/duel-sound-palm.webp) | 낮은 울림 뒤로 바람이 두 번 더 밀려와 멀어진다. |
| 3 | [기공](../public/assets/duel-sound-qi.webp) | 서로 다른 높이에서 시작한 두 음이 440Hz와 660Hz의 화음을 이룬다. |
| 4 | [회피](../public/assets/duel-sound-evade.webp) | 상대의 공격을 피하며 옷자락이 옆으로 스친다. |
| 5 | [반격](../public/assets/duel-sound-counter.webp) | 회피한 뒤 다음 수가 닿을 때 짧게 끊기는 소리와 낮은 타격음이 연달아 난다. |
| 6 | [결정타](../public/assets/duel-sound-finisher.webp) | 승리의 북과 함께 두 획이 교차한다. 두 번째 획은 첫 획에서 약 39밀리초 뒤에 들어온다. |

## 녹화와 검증

[비무 영상](images/duel-sounds.mp4)에는 삼류의 적풍객, 초절정의 홍면, 도겁의 벽해가 차례로 나온다. 약 19초, 1216×496, 초당 60프레임이다. Chrome 검사 빌드에서 각 판의 경지와 무공 레벨을 맞추고 환경음과 음악을 껐다. 무대 시간을 한 프레임씩 보내면서 게임이 예약한 소리를 같은 시각에 맞춰 `OfflineAudioContext`로 렌더링했다. 실제 기기의 스피커나 무선 이어폰 지연은 반영하지 않는다.

- [무대](../src/stage/stage.ts)가 접촉 시점을 넘긴 한 프레임에만 [비무 효과음](../src/duel-sound.ts)을 호출한다. [회피와 반격](hero-motion.md)은 연출이므로 피해, 체력, 서열, 보상은 그대로다.
- [재생 간격](../src/sound.ts)은 타격과 회피를 각각 110밀리초로 둔다. 회피 직후 반격도 들린다. 반복전은 기존 타격음만 남기고, 절초와 승리가 한꺼번에 일어나면 결정타 소리는 쉰다. [결정타 그림](../src/stage/combat-art.ts)과 소리는 [같은 시각](../src/resonance.ts)을 쓴다.
- 미리 듣기는 실제 공방의 간격과 효과음 설정에 영향을 주지 않는다. 다른 그림이나 종류로 바꾸면 앞선 소리가 잦아든다. 설정창을 닫거나 탭을 숨겨도 멎는다.
- [소리 검사](../src/sound.test.ts)는 미리 듣기와 실제 음의 구성, 회피 직후 반격, 결정타 시점과 중복 방지, 음소거와 탭 복귀를 다룬다. [브라우저 검사](../tools/browser-smoke.mjs)는 그림을 불러오는 시점과 카드 전환, 재생 표시, 설정 보존을 확인한다.

## 미리 듣기 원화

내장 ImageGen으로 만든 [정사각형 원화 한 장](../art/raw/duel-sounds.png)에 두 열, 세 줄로 여섯 장면을 담았다. `npx tsx tools/art/duel-sounds.ts`로 [가공](../tools/art/duel-sounds.ts)하면 각 칸의 가장자리를 6픽셀씩 덜어 내고 360×240 WebP로 저장한다. `npm run art`에도 포함된다. 여섯 장은 총 195,230바이트다. 설정에서 비무를 처음 고를 때 받는다. 시연용 WAV와 MP4는 게임에 내려받지 않는다.

### 생성 프롬프트

```text
Use case: stylized-concept
Asset: a square, full bleed production texture atlas of SIX cinematic WUXIA sound effect illustrations for an original Korean martial arts RPG. One SQUARE sheet split into an even invisible grid of EXACTLY TWO columns across by THREE rows down. Six separate horizontal landscape vignettes, each wider than tall. Edges meet exactly at 50% of width and at the 1/3 and 2/3 heights. No gutters, no outlines, no panel borders.
Art direction: exquisite traditional East Asian ink painting meets luminous mineral pigments on dark silk. Confident gestural brush strokes, high contrast charcoal against silk, jade and gold, opulent scattering of gold leaf, cinematic dramatic action. One strikingly simple and unmistakable shape fills the middle of each tile, still readable at tiny size. Each subject centered slightly RIGHT of center, with quieter dark areas at lower edge and left edge. Distinct restrained palettes.
TOP LEFT: silver white crescent of sword energy slicing diagonally across a midnight indigo pine grove, fine white energy filaments and sparks. Pure speed.
TOP RIGHT: a large realistic open palm emerging from a flowing red martial sleeve, pressing into three radiant rolling amber shockwaves, flying leaves, burnt orange.
MIDDLE LEFT: a luminous round hovering orb of coiled cyan qi, swirling turquoise brush ribbons and radiant particles against deep abyssal blue.
MIDDLE RIGHT: a dark long-haired adult robed fighter in profile dramatically leaning backwards to dodge, hair whipping through a gale of pale jade bamboo leaves. Deep forest emerald and pale mist.
BOTTOM LEFT: a single strong foreshortened fist with dark plum bracer and flowing silk striking forward through a purple rippling wake, violet and warm highlights, forceful counter.
BOTTOM RIGHT: brilliant X made of two wide crossing gold energy brush strokes bursting like a sun amid vermilion ink, impact sparks and specks of gold against deep oxblood.
All panels: No lettering, symbols, captions, glyphs, text, numbers, UI, logos or watermarks. No blood. No white margins or empty space. Keep every scene within its own rectangle.
```
