# 여섯 맞수와의 결전

2026-12-13 · 1.95.0 · [효과음과 함께 보는 세 판](images/showdown.mp4) · [결전지의 배경과 기상](boss-arenas.md)

도왕이 단풍 고개에서 “그 발놀림, 누가 가르쳤나?” 하고 묻는다. 두 사람이 마주 보고, 남은 체력이 삼 할에 이르면 맞수의 기운이 짙어진다. 주인공이 이긴 뒤에는 도왕이 무릎을 꿇고 “산길이 자네 스승이었군.” 하고 답한다.

![단풍 고개에서 처음 마주친 도왕](images/showdown-king.webp)

1.98.0에서 첫 대면이 간헐적으로 빠지던 문제를 고쳤다. 그리기 직전에 누른 도전은 해당 프레임의 기준 시각보다 몇 밀리초 늦게 기록될 수 있다. 이때 장면을 0ms부터 그린다. Chrome에서 두 원화를 미리 읽은 뒤 도전 입력이 기준 시각보다 2.6ms 늦은 조건을 재현해 두 사람의 얼굴이 모두 그려지는지 확인했다.

## 영상에서 볼 수 있는 것

| 시작 | 상대 | 장면 |
| --- | --- | --- |
| 0초 | 도왕 | 첫 대면과 첫 승리의 대사가 이어진다. 승리 족자에 단풍 고개와 명성이 남는다. |
| 5초 | 창성 | 첫 수에 자동으로 검기충소가 나간다. 두 사람 사이에 초식과 피해량이 나타난다. |
| 10초 | 태고 야차 | 천식대의 일식 아래에서 맞수의 기운이 보랏빛으로 번진다. 승리하면 선계의 문이 열린다. |

![첫 수에 절초를 쓰는 주인공과 창성](images/showdown-star.webp)

## 태고 야차와 겨룰 때

![두 시선 사이에 놓인 태고 야차와 천식대](images/showdown-yaksha.webp)

[대치 그림](../src/stage/showdown.ts)은 정규 도전이 시작되면 최대 1.55초 동안 펼쳐진다. [절초](ultimate.md)를 쓰면 두 사람의 눈빛은 그대로 두고 가운데 글자를 바꾼다. 사용한 초식과 피해량, 판정은 실제 비무에서 읽는다. 화면 효과가 끝나기를 기다리지 않고 다음 수를 둔다.

![체력 삼 할 아래에서 피어나는 두 줄기 기운](images/showdown-stand.webp)

맞수의 [체력 띠](../src/stage/stage.ts) 위에 놓인 금빛 마름모가 삼 할을 가리킨다. 체력이 이 경계에 닿으면 표식과 체력 띠의 색이 바뀐다. 기존 발밑 문양과 함께 [결전지](../src/stage/arena.ts)의 가장자리가 어두워지고 맞수 뒤로 두 줄기 기운이 돈다. [비무첩](../src/ui/duel-book.ts)에서도 ‘최후의 공방’이라고 알려 준다. 체력이 바로 0 이하로 떨어지면 이 단계는 건너뛴다.

![승리한 뒤 맞수의 답사와 명성 보상](images/showdown-victory.webp)

승리 족자에는 방금 겨룬 맞수와 결전지, 받은 명성을 적는다. 비무첩은 다음 상대를 예고한다. 반복전과 무림대회, 같은 이름을 가진 다른 야차는 이 연출을 쓰지 않는다. 재접속으로 이미 겨루던 판에 돌아오면 대치 장면을 되풀이하지 않는다.

## 휴대폰 화면과 예외 처리

| 320px · 200% 확대 | 첫 절초로 승리 | 절초가 걷힌 뒤 |
| --- | --- | --- |
| ![홍월루의 마존](images/showdown-lord.webp) | ![한 수로 끝낸 도왕과의 비무](images/showdown-quick.webp) | ![첫 문답과 승리 족자](images/showdown-result.webp) |

| 연출 줄이기 | 맞수의 새 그림을 받지 못한 판 |
| --- | --- |
| ![연출을 줄이면 남는 체력 표식](images/showdown-calm.webp) | ![기존 학 그림과 명성](images/showdown-fallback.webp) |

연출 줄이기를 켜면 대치와 회전하는 기운은 생략하고 체력 표식과 비무첩의 글자, 승리 족자는 남긴다. 원화를 받지 못한 경우에도 대사와 보상은 표시한다.

## 내장 ImageGen 원화와 게임 파일

[첫 원화](../art/raw/showdown-1.png)는 도왕·창성·권황, [둘째 원화](../art/raw/showdown-2.png)는 마존·검신·태고 야차 순이다. 두 원화의 크기는 각각 1254×1254다. 아래 첫 열의 기존 초상 세 장씩을 표 순서대로 참조했다. 주인공은 기존 [강호](../public/assets/cutin-phoenix.webp)와 [선계](../public/assets/cutin-dragon.webp) 원화에서 시선을 맞췄다.

| 참조한 초상 | 결전지 | 게임 파일 | 적용 예시 |
| --- | --- | --- | --- |
| [도왕](../public/assets/rival-king.webp) | [단풍 고개](../public/assets/arena-king.webp) | [king](../public/assets/showdown-king.webp) | [게임 화면](images/showdown-king.webp) |
| [창성](../public/assets/rival-star.webp) | [비취 폭포](../public/assets/arena-star.webp) | [star](../public/assets/showdown-star.webp) | [게임 화면](images/showdown-star.webp) |
| [권황](../public/assets/rival-emperor.webp) | [금종대](../public/assets/arena-emperor.webp) | [emperor](../public/assets/showdown-emperor.webp) | [게임 화면](images/showdown-emperor.webp) |
| [마존](../public/assets/rival-lord.webp) | [홍월루](../public/assets/arena-lord.webp) | [lord](../public/assets/showdown-lord.webp) | [게임 화면](images/showdown-lord.webp) |
| [검신](../public/assets/rival-sage.webp) | [설운봉](../public/assets/arena-sage.webp) | [sage](../public/assets/showdown-sage.webp) | [게임 화면](images/showdown-sage.webp) |
| [태고 야차](../public/assets/rival-yaksha.webp) | [천식대](../public/assets/arena-yaksha.webp) | [yaksha](../public/assets/showdown-yaksha.webp) | [게임 화면](images/showdown-yaksha.webp) |

`npx tsx tools/art/landscapes.ts --showdown-only`로 위아래 경계를 덜고 960×312 WebP 여섯 장을 만든다. 한 장에 약 101~135KiB다. 표지에서는 받지 않는다. 대치에 쓸 그림은 해당 맞수가 도전 상대가 됐을 때 준비한다.

<details>
<summary>원화 1 생성 프롬프트</summary>

```text
A square 1:1 texture atlas for a Korean wuxia manhwa video game. Paint exactly THREE equal-height panoramic landscape panels stacked vertically, each panel 3:1 ratio, edge to edge with perfectly horizontal hard cuts at 1/3 and 2/3 height, NO gutters, borders or writing. Three original cinematic close-ups depicting the same adult men as in the three reference paintings in order, one per strip. Each character is now facing LEFT (opposite to the references), three-quarter view, head lowered slightly with piercing eye contact towards an unseen rival at the left. In EACH wide strip compose the HUGE face slightly RIGHT of centre, both eyes clustered around x=62% and y=48% of that panel. Crop the top of the head and shoulders, eyes and brow sharp and dramatically lit. LEFT THIRD is landscape and atmospheric dark negative space with no people. Loose hair and garments sweep to the RIGHT. Vivid cinematic lighting, rich blacks, traditional mineral pigments and beautifully precise hand painted fine hair, realistic mature faces and strong ink brush lines, luminous gold leaf particles in the atmosphere. Maintain distinct expressions and unique features of each reference.
TOP third: image 1. The rugged middle-aged Mountain King, thick black eyebrows, heavy moustache and short dense black beard, red cheek scar and blazing amber eyes, brown fur collar, windswept tied dark hair under a gleaming antique golden crown. Autumn mountains, maple leaves carried in a gale, sunset and orange light, black ink, golden sparks.
MIDDLE third: image 2. A handsome austere middle-aged general, narrow moustache and pointed black goatee, green robes with bronze shoulder, dark hair in a topknot, thin scarlet ribbon streaming out to the right. Lush wet bamboo and jade waterfall, brilliant glistening slanting rain, rich malachite and cool dark green.
BOTTOM third: image 3. A fierce muscular old master, rigid white eyebrows, majestic thick angular white beard, white tied hair and saffron robes. Ancient stone courtyard blazing in the rays of the sun, streaks of gilt dust and gold streamers, deep ochre and molten yellow.
No other figures, no hands, no weapons. No text, frames, dividers, calligraphy, lettering, symbols, logos, watermark or UI. All three strips must be equally tall. Full bleed.
```

</details>

<details>
<summary>원화 2 생성 프롬프트</summary>

```text
A square 1:1 texture atlas for a Korean wuxia manhwa video game. Paint exactly THREE equal-height panoramic landscape panels stacked vertically, each panel 3:1 ratio, edge to edge with perfectly horizontal hard cuts at 1/3 and 2/3 height, NO gutters, borders or writing. Three original cinematic close-ups depicting the same adult men as in the three reference paintings in order, one per strip. Each character is now facing LEFT (opposite to the references), three-quarter view, head lowered slightly with piercing eye contact towards an unseen rival at the left. In EACH wide strip compose the HUGE face slightly RIGHT of centre, both eyes clustered around x=62% and y=48% of that panel. Crop the top of the head and shoulders, eyes and brow sharp and dramatically lit. LEFT THIRD is landscape and atmospheric dark negative space with no people. Loose hair and garments sweep to the RIGHT. Vivid cinematic lighting, rich blacks, traditional mineral pigments and beautifully precise hand painted fine hair, realistic mature faces and strong ink brush lines, luminous gold leaf particles in the atmosphere. Maintain distinct expressions and unique features of each reference.
TOP third: image 1. The charismatic young adult crimson lord, angular fair face with a dangerous smile and red eyes, long free black windswept hair, gold embroidered scarlet collar, red eclipsed moon rising over black silhouettes of mountains at left, crimson sparks, deep vermilion and black.
MIDDLE third: image 2. The supreme white-haired old master, with solemn pale blue eyes, long flowing white moustache and long white beard, blue white brocade collar, snow blowing across his snowy white bound hair. Moonlit mountain peak, indigo sky, pine trees under snow, glittering flakes, snow white and arctic steel blue.
BOTTOM third: image 3. The last primordial yaksha, ash-grey skin with furrowed brow, shining white eyes and wild white mane and beard, gigantic ridged dark gold black horns, ornate bronze armour with red cape. Violent sky of violet, night indigo and amethyst, thin streaks of turquoise lightning.
No other figures, no hands, no weapons. No text, frames, dividers, calligraphy, lettering, symbols, logos, watermark or UI. All three strips must be equally tall. Full bleed.
```

</details>

## 확인한 범위

[단위 검사](../src/stage/showdown.test.ts)는 여섯 원화의 규격, 화면별 눈높이와 글자 영역, 체력 삼 할의 경계와 절초 전환을 살핀다. [Chrome 검사](../tools/browser-smoke.mjs)는 캔버스에 실제 그린 두 그림, 도왕의 첫 문답과 비무첩, 승리 족자에 남은 얼굴을 확인한다.

화면은 Chrome에서 320×568, 390×844, 500×880, 1300×930, 1444×900, 1920×969, 2048×983, 2560×1440으로 확인했다. 일부 정지 화면은 체력을 조정해 판정 전후를 재현했다. 영상에서는 검사 빌드에 경지와 무공, 상대를 설정한 뒤 게임이 계산하는 체력과 승패를 그대로 썼다. 게임의 시간을 60분의 1초씩 진행하며 두 프레임마다 무대와 대사, 보상을 함께 담았다. 효과음은 `OfflineAudioContext`로 기록했다. 1216×496, 초당 30프레임, 15초, 48kHz 스테레오다. 휴대폰 실기기의 성능과 iOS Safari는 확인하지 않았다.
