# 비무 상대의 등장

2026-12-13 · 1.100.0 · [비무 12장면 영상](images/entrance.mp4) · [기존 전신화와 동작](challengers.md) · [여섯 맞수의 결전](showdown.md)

첫 상대인 산적의 발밑에서 흙먼지가 피어오른다. 서열 90위 낭인을 만날 때는 비무첩에서 본 적풍객의 눈과 붉은 목도리가 보인다. 대결 띠 아래에 별호가 펼쳐지는 동안에도 두 사람은 첫 수를 주고받는다.

![적풍객의 첫 수와 별호](images/entrance-red-scarf.webp)

## 영상에서 확인할 장면

검사용 진행에서 각 소단계의 기준 성장에 맞춰 열두 차례 도전을 눌렀다. 실제 게임의 무대 캔버스에서 각 비무의 첫 1.5초씩을 이어 붙였다. 1268×470, 약 18초이며 소리는 담지 않았다.

| 시작 | 일반 상대 | 이어지는 고수 |
| --- | --- | --- |
| 0초 | 서열 100위 산적의 발밑에 흩어지는 흙먼지 | 1.5초에 삼류 적풍객 |
| 3초 | 서열 63위 살수를 뒤따르는 대숲의 바람 | 4.5초에 절정 월영 |
| 6초 | [서열 26위 협객의 불깃](images/entrance-feather.webp) | 7.5초에 생사경 금봉 |
| 9초 | 선방 108위 요호의 옥빛 연꽃 구름 | 10.5초에 연기 적각 |
| 12초 | 선방 70위 야차의 자색 번개 | 13.5초에 화신 염라 |
| 15초 | 선방 35위 귀선의 금빛 파도 | 16.5초에 [도겁 벽해](images/entrance-blue.webp) |

[선방 36위 요호](images/entrance-tide.webp)도 귀선과 같은 파도를 두르지만, 발을 딛는 대신 옷깃 뒤로 바람을 남기며 미끄러져 들어온다.

## 비무첩과 무대

| 입문의 산적 | 현경의 협객 |
| --- | --- |
| ![첫 상대의 흙먼지](images/entrance-bandit.webp) | ![협객과 불깃](images/entrance-wanderer.webp) |

- 일반 상대 186명은 [상대 경지와 체형](../src/stage/entrance.ts)에 따라 등장한다. 발을 단단히 딛거나, 바람을 남기며 미끄러지거나, 위에서 내려선다. 첫걸음은 0.16초 안에 끝난다. 기운은 0.58~0.88초에 사라진다.
- 고수 16명은 [전신화](../src/stage/challengers.ts)와 별호를 유지한다. [비무첩](../src/ui/duel-book.ts)의 큰 초상을 무대에서 뒤집어 주인공을 바라보게 한다. 각 얼굴의 눈높이에 맞춘 띠가 최대 1.05초 동안 열린다. 이때 주인공의 붉은 경지 도장을 잠시 감춘다. 절초가 나오면 입장 장면을 걷는다.
- 천하오절과 마지막 태고 야차는 전용 결전지와 대면을 유지한다. 무림대회와 자동 반복전, 진행 중인 비무를 다시 읽을 때는 새 입장을 생략한다. [연출 줄이기](images/entrance-calm.webp)에서는 정지된 비무첩 초상과 기존 전신을 볼 수 있다.
- 입문 전에는 그리지 않는다. 비무가 열리면 다음 상대에게 필요한 그림 한 장을 준비한다. 시작 후 0.32초까지 준비되지 않은 그림은 그 판에서 생략한다. 고수의 큰 초상을 못 읽으면 비무첩에는 전신화가 보이고 무대에서는 발아래에 별호가 남는다. 게임의 승패 판정, 전투 시간, 자동 진행, 보상과 저장 형식은 유지했다.

![경지 고수 16명의 비무첩과 눈빛](images/entrance-masters.webp)

## 원본과 게임 파일

내장 ImageGen으로 기존 고수 전신화 네 장씩을 참조해 가로 초상 원화 네 장을 만들었다. 각 원화는 1672×941이다. 왼쪽 위부터 가로로 읽는다. [가공 도구](../tools/art/landscapes.ts)에서 머리칼 쪽 여백을 조정하고 560×400으로 줄였다. 초상 16장은 합계 1,394,660바이트다.

| 서열 | 경지와 별호 | 참조한 전신화 | 원화 | 비무첩과 무대 |
| --- | --- | --- | --- | --- |
| 강호 90위 | 삼류 · 적풍객 | [전신 19](../public/assets/foe-challenger-19.webp) | [1번 왼쪽 위](../art/raw/entrance-1.png) | [foe-master-1.webp](../public/assets/foe-master-1.webp) |
| 강호 78위 | 이류 · 청립 | [전신 20](../public/assets/foe-challenger-20.webp) | [1번 오른쪽 위](../art/raw/entrance-1.png) | [foe-master-2.webp](../public/assets/foe-master-2.webp) |
| 강호 66위 | 일류 · 취송자 | [전신 21](../public/assets/foe-challenger-21.webp) | [1번 왼쪽 아래](../art/raw/entrance-1.png) | [foe-master-3.webp](../public/assets/foe-master-3.webp) |
| 강호 54위 | 절정 · 월영 | [전신 22](../public/assets/foe-challenger-22.webp) | [1번 오른쪽 아래](../art/raw/entrance-1.png) | [foe-master-4.webp](../public/assets/foe-master-4.webp) |
| 강호 42위 | 초절정 · 홍면 | [전신 23](../public/assets/foe-challenger-23.webp) | [2번 왼쪽 위](../art/raw/entrance-2.png) | [foe-master-5.webp](../public/assets/foe-master-5.webp) |
| 강호 30위 | 화경 · 설화 | [전신 24](../public/assets/foe-challenger-24.webp) | [2번 오른쪽 위](../art/raw/entrance-2.png) | [foe-master-6.webp](../public/assets/foe-master-6.webp) |
| 강호 18위 | 현경 · 창해검 | [전신 25](../public/assets/foe-challenger-25.webp) | [2번 왼쪽 아래](../art/raw/entrance-2.png) | [foe-master-7.webp](../public/assets/foe-master-7.webp) |
| 강호 6위 | 생사경 · 금봉 | [전신 26](../public/assets/foe-challenger-26.webp) | [2번 오른쪽 아래](../art/raw/entrance-2.png) | [foe-master-8.webp](../public/assets/foe-master-8.webp) |
| 선방 97위 | 연기 · 적각 | [전신 27](../public/assets/foe-challenger-27.webp) | [3번 왼쪽 위](../art/raw/entrance-3.png) | [foe-master-9.webp](../public/assets/foe-master-9.webp) |
| 선방 85위 | 축기 · 빙람 | [전신 28](../public/assets/foe-challenger-28.webp) | [3번 오른쪽 위](../art/raw/entrance-3.png) | [foe-master-10.webp](../public/assets/foe-master-10.webp) |
| 선방 73위 | 금단 · 금린 | [전신 29](../public/assets/foe-challenger-29.webp) | [3번 왼쪽 아래](../art/raw/entrance-3.png) | [foe-master-11.webp](../public/assets/foe-master-11.webp) |
| 선방 61위 | 원영 · 녹우 | [전신 30](../public/assets/foe-challenger-30.webp) | [3번 오른쪽 아래](../art/raw/entrance-3.png) | [foe-master-12.webp](../public/assets/foe-master-12.webp) |
| 선방 49위 | 화신 · 염라 | [전신 31](../public/assets/foe-challenger-31.webp) | [4번 왼쪽 위](../art/raw/entrance-4.png) | [foe-master-13.webp](../public/assets/foe-master-13.webp) |
| 선방 37위 | 합체 · 백염 | [전신 32](../public/assets/foe-challenger-32.webp) | [4번 오른쪽 위](../art/raw/entrance-4.png) | [foe-master-14.webp](../public/assets/foe-master-14.webp) |
| 선방 25위 | 대승 · 자뢰 | [전신 33](../public/assets/foe-challenger-33.webp) | [4번 왼쪽 아래](../art/raw/entrance-4.png) | [foe-master-15.webp](../public/assets/foe-master-15.webp) |
| 선방 13위 | 도겁 · 벽해 | [전신 34](../public/assets/foe-challenger-34.webp) | [4번 오른쪽 아래](../art/raw/entrance-4.png) | [foe-master-16.webp](../public/assets/foe-master-16.webp) |

투명 기운 두 장은 2172×724다. 한 장에서 왼쪽부터 세 칸씩 나누고 384×384 WebP로 줄였다. 여섯 장 합계는 394,740바이트다. 원화 전체는 `npx tsx tools/art/landscapes.ts --entrance-only`로 다시 가공한다.

| 상대의 경지 | 기운 | 원화 | 게임 파일 |
| --- | --- | --- | --- |
| 삼류~일류 | 흙먼지와 단풍 | [5번 왼쪽](../art/raw/entrance-5.png) | [foe-wind-dust.webp](../public/assets/foe-wind-dust.webp) |
| 절정~화경 | 대숲의 바람 | [5번 가운데](../art/raw/entrance-5.png) | [foe-wind-bamboo.webp](../public/assets/foe-wind-bamboo.webp) |
| 현경~생사경 | 붉은 불깃 | [5번 오른쪽](../art/raw/entrance-5.png) | [foe-wind-feather.webp](../public/assets/foe-wind-feather.webp) |
| 연기~금단 | 옥빛 연꽃 구름 | [6번 왼쪽](../art/raw/entrance-6.png) | [foe-wind-lotus.webp](../public/assets/foe-wind-lotus.webp) |
| 원영~합체 | 자색 번개 | [6번 가운데](../art/raw/entrance-6.png) | [foe-wind-thunder.webp](../public/assets/foe-wind-thunder.webp) |
| 대승~진선 | 금빛 파도 | [6번 오른쪽](../art/raw/entrance-6.png) | [foe-wind-tide.webp](../public/assets/foe-wind-tide.webp) |

## 검증

[단위 검사](../src/stage/entrance.test.ts)는 208명 전체의 그림 배정과 파일, 체형별 첫걸음, 연출 생략과 띠 위치를 확인한다. [브라우저 검사](../tools/browser-smoke.mjs)는 산적의 흙먼지와 적풍객의 입장 초상이 실제로 그려지는지, 작은 화면에서 별호와 도장이 겹치지 않는지, 연출을 줄이면 벽해의 입장 초상을 생략하는지 확인한다.

별도 프로필에서 16명과 기운 6종을 촬영하고 원화 요청을 차단한 채 비무를 진행했다. 2048×983 배율 125%, 2560×1440, 1920×969, 1300×930과 500px, [360px](images/entrance-mobile.webp), 320px [200% 무대](images/entrance-zoom.webp)와 [비무첩](images/entrance-zoom-book.webp)을 확인했다. 휴대폰은 Chrome으로 모의했다. 저사양 Android와 iOS Safari 실기기 확인은 남아 있다.

## 생성 프롬프트

### 고수 초상 공통 지시

```text
Use case: identity-preserve. Create a professional AAA illustrated Korean murim RPG portrait atlas. Wide LANDSCAPE image with exactly FOUR widescreen full-bleed portraits, in a perfectly regular 2x2 grid. Exactly two columns and two rows. Equal panels, seam at 50% width and 50% height. NO gaps, borders, gutters, type, logos, writing, sigils, frames, UI, bubbles or watermark. Each portrait fills its panel edge to edge. Paint a separate continuous background for each image. One adult per quadrant. Never cross the midlines.
Use the four attached character reference sprites in reading order. Preserve the unique facial identity, age, sex, skin color, hair, regalia, and garments of each. Repaint each as a richly layered cinematic close-up from upper chest up, never a full figure. All facing slightly toward the RIGHT, intense gaze to the RIGHT, dramatic three quarter view with both eyes visible if possible. Each face is the hero of its own illustration, nose at horizontal center of its panel, eyes all at 43% height, chin at 75%, crown or hair reaching top edge. These will be used in a small game UI, keep faces large and very readable. No hands, no weapons. Luminous Korean fantasy manhwa, elegant fine ink outlines, painterly cel-shaded skin and fabric, expressive eye highlights, tasteful glints of gold, dynamic windswept hair, bold rim lighting contrasting luminous eyes against deep dramatic shadows. Exquisitely detailed, not photographic or 3D. Environment behind, abstract expressive diagonal ink splashes, mist and floating embers, no text whatsoever.
```

### 1번 그림 · 적풍객 · 청립 · 취송자 · 월영

공통 지시 뒤에 아래 문단을 넣었다.

```text
Top left reference 1: youthful adult dark haired man high ponytail, intense dark eyes, long crimson scarf, ochre mountain pass with vermilion maple leaves. Top right reference 2: graceful adult woman with black braid and broad straw travel hat with a blue ribbon, visible face, cool blue rain falling against a lake. Bottom left reference 3: elderly white haired bearded sage in weathered olive robes, pine needles in green gold light. Bottom right reference 4: mysterious adult woman's eyes above midnight blue embroidered cloth face veil and hood, silver moonlight, indigo storm mist.
```

### 2번 그림 · 홍면 · 설화 · 창해검 · 금봉

공통 지시 뒤에 아래 문단을 넣었다.

```text
Top left reference 1: wild dark ponytail man, a vividly sculpted traditional red demon mask with the same details over his entire face, swirling deep red embers. Top right reference 2: silver-white haired adult woman in white and plum robes with fine bronze veil covering lower face, gold hair jewelry, plum blossoms in snow. Bottom left reference 3: noble dark-haired young man in navy and silver brocade, fluttering blue ribbons, ocean spray. Bottom right reference 4: imperious queen with black hair up, golden phoenix crown, jade green gold brocade and ruby cape, gold feathers sweeping across a dark malachite sky.
```

### 3번 그림 · 적각 · 빙람 · 금린 · 녹우

공통 지시 뒤에 아래 문단을 넣었다.

```text
Four distinct imposing male mythic guardian spirits. Top left reference 1: copper-red face, black beard and topknot, upward golden horns, massive golden beads, fiery vermilion sky. Top right reference 2: frost blue skin, curled cobalt ram horns, long snowy white hair and beard, white fur, ice shards in snowstorm. Bottom left reference 3: yellow gold face, black mane and beard, curved ochre bull horns, burning amber atmosphere. Bottom right reference 4: forest green hair and beard, pale green skin, branching antler crown, jade crystals, enchanted emerald forest.
```

### 4번 그림 · 염라 · 백염 · 자뢰 · 벽해

공통 지시 뒤에 아래 문단을 넣었다.

```text
Four distinct imposing male mythic guardian spirits. Top left reference 1: dark charcoal skin, fiery orange red mane, sharp red horns, flames against a black volcanic sky. Top right reference 2: white skin with vermilion tattoos, long white locks and white beard, sweeping red horns, deep red cords, glowing white fire against crimson. Bottom left reference 3: deep purple skin and beard, long purple hair, gold horns, arc of violet lightning behind him. Bottom right reference 4: deep cobalt blue skin and silver-white flowing mane and beard, thick golden horns, dark blue gilt regalia, brilliant fantasy tsunami with curling white-capped waves.
```

### 5번 그림 · 강호의 기운

```text
Use case: game VFX. A professional 2D Korean wuxia manhwa illustration sprite atlas with TRANSPARENT background. Three completely separate, isolated vividly painted environmental effects arranged in ONE HORIZONTAL ROW of THREE evenly spaced square cells across a very WIDE landscape image, preferably width 3x height. Clear alpha gaps between all three cells. No contact, no overlap, all three at equal scale, nothing clipped. No checkerboard, text, calligraphy, humans or creatures, no frame or panel lines, no floor or horizon, NO dark rectangular background. Only the effects themselves. Lyrical Korean ink wash and gilded silk painting with beautiful tactile dry brush texture, shimmering fine accents and tapering tips. Each shape curves like a large calligraphic crescent open on the LEFT like a right parenthesis, rising from bottom left, building at mid right, sweeping over the top toward the left, empty space inside for character silhouette. No complete circles.
Left: a short, restrained trail of warm umber dust, a few ochre maple leaves and tiny brown stones in a gust of wind. Middle: a bolder, taller sweeping streak of deep cold teal blue ink mingled with small fluttering bamboo leaves and silver highlights. Right: a powerful phoenix-like sweep of rich red and burnt orange feathers traced with delicate golden edges and sparks.
```

### 6번 그림 · 선방의 기운

```text
Use case: game VFX. A professional 2D Korean wuxia manhwa illustration sprite atlas with TRANSPARENT background. Three completely separate, isolated vividly painted environmental effects arranged in ONE HORIZONTAL ROW of THREE evenly spaced square cells across a very WIDE landscape image, preferably width 3x height. Clear alpha gaps between all three cells. No contact, no overlap, all three at equal scale, nothing clipped. No checkerboard, text, calligraphy, humans or creatures, no frame or panel lines, no floor or horizon, NO dark rectangular background. Only the effects themselves. Lyrical Korean ink wash and gilded silk painting with beautiful tactile dry brush texture, shimmering fine accents and tapering tips. Each shape curves like a large calligraphic crescent open on the LEFT like a right parenthesis, rising from bottom left, building at mid right, sweeping over the top toward the left, empty space inside for character silhouette. No complete circles.
Left: curling luminous jade spirit mist with turquoise watercolor swirls, a few floating lotus petals and bright gold dust. Middle: a strong rising indigo storm of dark purple clouds struck through with bright electric violet lightning and white sparks. Right: a majestic rush of dark cobalt waves, crisp white ocean spray, ribbons of brilliant gold, sharp luminous golden stars.
```
