# 경지를 건너는 순간

2026-12-13 · 1.97.0 · [돌파 네 장면을 소리와 함께 보기](images/realm-rise.mp4) · [휴대폰의 일류 돌파](images/realm-rise-calm.webp)

이류 대성의 주인공이 강호 무복을 입고 앉아 있다. 기운이 몸으로 모였다가 터지는 순간 붉은 매화 무복이 보인다. 붓이 원을 한 바퀴 그리면 눈 덮인 산과 매화가 무대에 펼쳐진다. 첫 제자가 찾아왔다는 소식이 그 아래에 뜬다.

![일류 초입에 들어선 주인공과 매화 무복](images/realm-rise-plum.webp)

## 영상에서 확인할 장면

| 시작 | 돌파 | 주인공의 변화 |
| --- | --- | --- |
| 0초 | 이류 대성 → 일류 초입 | 강호 무복에서 붉은 매화 무복으로 바뀐다. |
| 4.6초 | 현경 대성 → 생사경 초입 | 푸른 소나무가 수놓인 도포를 벗고 흰 학이 새겨진 검은 도포를 입는다. 붉은 일식 앞을 학이 가로지른다. |
| 9.2초 | 대승 대성 → 도겁 초입 | 금빛 어깨 장식이 검은 깃으로 바뀐다. 하늘이 보랏빛 번개로 갈라진다. |
| 13.8초 | 도겁 대성 → 진선 초입 | 뇌운 법의에서 천옥 법의로 바뀐다. 구름 너머 비취색 하늘이 열린다. |

각 경지 직전의 별도 진행을 준비해 게임의 돌파 단추를 누르고 무대 영역을 촬영했다. 1220×500, 초당 30장, 총 18.4초다. 게임이 내는 효과음을 담았다.

![생사경 초입과 현학 도포](images/realm-rise-crane.webp)

## 돌파와 다시 보기

- [기운이 모였다가 터지는 순간](images/realm-rise-burst.webp)은 돌파 후 0.65초다. 큰 돌파에서는 새 경지의 색과 금빛 줄기가 사방으로 퍼진다. 원을 그리는 0.28초가 지나면 무대에 새 복장과 경지, 기본 생산·공격·체력 배율, 열린 기능을 2.6초 동안 표시한다.
- 같은 경지 안의 숙련·대성은 기존 1.6초짜리 짧은 알림을 쓴다. 연속 돌파에서는 새 경지를 하나라도 건너면 도착한 경지의 그림을 한 번 펼친다. 이류 숙련에서 초절정 숙련까지 아홉 단계를 넘으면 초절정의 자란 도포와 ×512가 함께 뜬다.
- 생사경 진입 직후 자동으로 생사현관을 뚫으면 돌파 뒤에 작은 두루마리로 결과를 알린다. [연출 줄이기](images/realm-rise-calm.webp)를 켜면 움직이는 빛과 확대를 생략하고 결과를 바로 읽을 수 있다.
- **강호 기록 → 연대기 → 돌파의 기록**에서 이전·다음 단추로 장면을 넘긴다. 단추에 초점을 두고 좌우 방향키도 쓸 수 있다. 처음 경지에 오른 시간을 알면 함께 적는다. 기록을 보는 동안 경지가 올라도 읽던 쪽을 유지한다.
- 현재 최고 경지까지의 그림만 열리며 환골탈태와 천겁 후에도 다시 볼 수 있다. 입문과 등선에는 각각 기존 장면을 쓴다. 비용과 능력치, 전투 결과, 저장 형식은 그대로다.

![도겁 초입의 뇌운 법의](images/realm-rise-storm.webp)

![진선 초입의 천옥 법의](images/realm-rise-jade.webp)

[데스크톱 연대기](images/realm-rise-gallery.webp) · [휴대폰 연대기](images/realm-rise-mobile.webp) · [200% 확대](images/realm-rise-zoom.webp)

## 내장 ImageGen 원화와 게임 파일

[경지별 복장 순서](../src/stage/stage.ts)에 맞춰 기존 초상 세 장씩을 참조했다. 원화는 각각 1254×1254이며 위에서 아래로 세 장면이다. [가공 도구](../tools/art/landscapes.ts)가 각 칸의 위아래 네 줄을 덜어 낸 뒤 1200×400 WebP로 저장한다. 파일 번호는 연대기에서 쓰는 경지 번호다.

| 세계 | 경지 | 참조한 복장 | 원화 | 게임 파일 |
| --- | --- | --- | --- | --- |
| 강호 | 이류 | [강호 무복](../public/assets/portrait-2.webp) | [1번 위](../art/raw/realm-rise-1.png) | [break-realm-1.webp](../public/assets/break-realm-1.webp) |
| 강호 | 일류 | [매화 무복](../public/assets/portrait-8.webp) | [1번 가운데](../art/raw/realm-rise-1.png) | [break-realm-2.webp](../public/assets/break-realm-2.webp) |
| 강호 | 절정 | [고수 도포](../public/assets/portrait-3.webp) | [1번 아래](../art/raw/realm-rise-1.png) | [break-realm-3.webp](../public/assets/break-realm-3.webp) |
| 강호 | 초절정 | [자란 도포](../public/assets/portrait-11.webp) | [2번 위](../art/raw/realm-rise-2.png) | [break-realm-4.webp](../public/assets/break-realm-4.webp) |
| 강호 | 화경 | [종사 법의](../public/assets/portrait-4.webp) | [2번 가운데](../art/raw/realm-rise-2.png) | [break-realm-5.webp](../public/assets/break-realm-5.webp) |
| 강호 | 현경 | [청송 도포](../public/assets/portrait-12.webp) | [2번 아래](../art/raw/realm-rise-2.png) | [break-realm-6.webp](../public/assets/break-realm-6.webp) |
| 강호 | 생사경 | [현학 도포](../public/assets/portrait-9.webp) | [3번 위](../art/raw/realm-rise-3.png) | [break-realm-7.webp](../public/assets/break-realm-7.webp) |
| 선계 | 축기 | [월영 선의](../public/assets/portrait-13.webp) | [3번 가운데](../art/raw/realm-rise-3.png) | [break-realm-9.webp](../public/assets/break-realm-9.webp) |
| 선계 | 금단 | [금오 선의](../public/assets/portrait-14.webp) | [3번 아래](../art/raw/realm-rise-3.png) | [break-realm-10.webp](../public/assets/break-realm-10.webp) |
| 선계 | 원영 | [옥경 선의](../public/assets/portrait-6.webp) | [4번 위](../art/raw/realm-rise-4.png) | [break-realm-11.webp](../public/assets/break-realm-11.webp) |
| 선계 | 화신 | [벽련 법의](../public/assets/portrait-15.webp) | [4번 가운데](../art/raw/realm-rise-4.png) | [break-realm-12.webp](../public/assets/break-realm-12.webp) |
| 선계 | 합체 | [창룡 법의](../public/assets/portrait-16.webp) | [4번 아래](../art/raw/realm-rise-4.png) | [break-realm-13.webp](../public/assets/break-realm-13.webp) |
| 선계 | 대승 | [진선 법포](../public/assets/portrait-7.webp) | [5번 위](../art/raw/realm-rise-5.png) | [break-realm-14.webp](../public/assets/break-realm-14.webp) |
| 선계 | 도겁 | [뇌운 법의](../public/assets/portrait-17.webp) | [5번 가운데](../art/raw/realm-rise-5.png) | [break-realm-15.webp](../public/assets/break-realm-15.webp) |
| 선계 | 진선 | [천옥 법의](../public/assets/portrait-10.webp) | [5번 아래](../art/raw/realm-rise-5.png) | [break-realm-16.webp](../public/assets/break-realm-16.webp) |

다시 가공하는 명령은 `npx tsx tools/art/landscapes.ts --realms-only`다. 게임용 15장은 합계 1,963,050바이트다. 대성에서 다음 초입의 그림 한 장을 준비한다. 연대기는 현재 펼친 장면만 요청한다. 새 그림을 읽지 못하면 강호에는 [학](../public/assets/break-sun.webp), 선계에는 [용](../public/assets/break-moon.webp)을 쓴다.

## 확인한 범위

- Chrome에서 1300×930, 1920×969, 2048×983과 배율 125%, 2560×1440을 확인했다. 320×568, 360×740, 390×844, 500×900은 휴대폰 화면을 모의했다. 실제 휴대폰에서의 성능은 측정하지 않았다.
- 화경 원화의 요청을 차단해 학 그림과 경지·배율이 남는지 확인했다. 진선까지 오른 진행에서 열다섯 장을 넘기며 경지와 옷 이름을 대조했다.
- 360×740에서 200%로 확대한 연대기의 시간과 사건을 두 줄로 나눴다. 표시 폭과 내용 폭이 모두 278px다.

## 생성 프롬프트

### 1번 원화 · 이류 · 일류 · 절정

```text
Paint a square full-bleed illustration sheet for a premium Korean wuxia cultivation RPG, an EXACT triptych of THREE horizontal 3:1 panoramas stacked vertically, same height, straight hard cuts at one third and two thirds, no gaps or panel borders. The three attached images are character references in top-to-bottom order. In each panorama show the exact adult male from the corresponding reference, his own hairstyle, accessories, and fabric colors, in an original dramatic close-up, looking LEFT towards the center. Shoulders and chest visible, beautiful heroic face, well defined eyes at x=76% and halfway down his strip, flying long hair toward the right edge. One man per strip. The LEFT 42 percent of each strip is a deep near-black atmospheric ink wash, with just faint shadow landscape textures, fading into the brilliant central scenery and bright character on the right. Leave this space very dark for our lettering later. No lettering now. Make each scene distinctly different, conveying rising power.
TOP strip: First step into the world. Ivory cotton shirt with dark brown wrap vest and ponytail, proud quiet smile. Swirling copper leaves against the peach-gold sun rising through layered blue karst peaks. A flock of tiny birds.
MIDDLE strip: Plum blossom. His black hair is tied with a flying red ribbon. Rich crimson silk robes with golden blossom embroidery. A vivid shower of scarlet plum blossoms sweeps off gnarled branches over a snow-white mountain forest.
BOTTOM strip: Steel peak. Navy blue scholarly robes, silver headpiece. Stern gaze in profile. Enormous silver-blue waterfalls plunging over dark sheer cliffs, spray swirling in an elegant silver brush arc.
Exquisite hand-inked manhwa key art, handsome and angular East Asian faces, fine brushwork and antique mineral pigments, elegant flowing silk, dramatic rim light. Saturated highlights and brilliant dust on black lacquer. Atmospheric scenery and energy trails sweep across the center, faces clear at small size. No visible weapons. No typography, no letters, no writing, no numbers, no emblems, no UI, no watermark, no margins.
```

### 2번 원화 · 초절정 · 화경 · 현경

```text
Paint a square full-bleed illustration sheet for a premium Korean wuxia cultivation RPG, an EXACT triptych of THREE horizontal 3:1 panoramas stacked vertically, same height, straight hard cuts at one third and two thirds, no gaps or panel borders. The three attached images are character references in top-to-bottom order. In each panorama show the exact adult male from the corresponding reference, his own hairstyle, accessories, and fabric colors, in an original dramatic close-up, looking LEFT towards the center. Shoulders and chest visible, beautiful heroic face, well defined eyes at x=76% and halfway down his strip, flying long hair toward the right edge. One man per strip. The LEFT 42 percent of each strip is a deep near-black atmospheric ink wash, with just faint shadow landscape textures, fading into the brilliant central scenery and bright character on the right. Leave this space very dark for our lettering later. No lettering now. Make each scene distinctly different, conveying rising power.
TOP strip: Transcendent summit. Deep violet robes with delicate orchid embroidery in white. Wild white orchid petals swirl in a violet sunset. Glowing lavender crescent moon and distant crags.
MIDDLE strip: Returning to simplicity. Flowing plain white and gold robe with one jade hairpin. Eyes gently closed in bliss. A massive round vermilion sun breaks through golden clouds, swirling pale-gold light.
BOTTOM strip: Profound realm. Dark forest green brocade with gold embroidery, black hair. A forest of windswept ancient pines, glittering emerald currents spiraling up from a vast gorge in the dusk.
Exquisite hand-inked manhwa key art, handsome and angular East Asian faces, fine brushwork and antique mineral pigments, elegant flowing silk, dramatic rim light. Saturated highlights and brilliant dust on black lacquer. Atmospheric scenery and energy trails sweep across the center, faces clear at small size. No visible weapons. No typography, no letters, no writing, no numbers, no emblems, no UI, no watermark, no margins.
```

### 3번 원화 · 생사경 · 축기 · 금단

```text
Paint a square full-bleed illustration sheet for a premium Korean wuxia cultivation RPG, an EXACT triptych of THREE horizontal 3:1 panoramas stacked vertically, same height, straight hard cuts at one third and two thirds, no gaps or panel borders. The three attached images are character references in top-to-bottom order. In each panorama show the exact adult male from the corresponding reference, his own hairstyle, accessories, and fabric colors, in an original dramatic close-up, looking LEFT towards the center. Shoulders and chest visible, beautiful heroic face, well defined eyes at x=76% and halfway down his strip, flying long hair toward the right edge. One man per strip. The LEFT 42 percent of each strip is a deep near-black atmospheric ink wash, with just faint shadow landscape textures, fading into the brilliant central scenery and bright character on the right. Leave this space very dark for our lettering later. No lettering now. Make each scene distinctly different, conveying rising power.
TOP strip: Life and death. One white forelock in long black hair, black and gold crane robes with a red sash. A sweeping white crane flies behind him across a blood-red eclipse in the black sky, loose white feathers and a scattering of crimson sparks.
MIDDLE strip: Foundation. Long black hair, lavender robes embroidered with a crescent moon and gold ripples, silver crown. A giant crystalline violet crescent, stars, white mist above mountains floating in an indigo night sky.
BOTTOM strip: Golden core. One broad white forelock amidst black hair, striking gold-orange silk embroidered with a golden bird. A glorious blazing golden three-legged sun raven rising in an aureole of flame above orange clouds.
Exquisite hand-inked manhwa key art, handsome and angular East Asian faces, fine brushwork and antique mineral pigments, elegant flowing silk, dramatic rim light. Saturated highlights and brilliant dust on black lacquer. Atmospheric scenery and energy trails sweep across the center, faces clear at small size. No visible weapons. No typography, no letters, no writing, no numbers, no emblems, no UI, no watermark, no margins.
```

### 4번 원화 · 원영 · 화신 · 합체

```text
Paint a square full-bleed illustration sheet for a premium Korean wuxia cultivation RPG, an EXACT triptych of THREE horizontal 3:1 panoramas stacked vertically, same height, straight hard cuts at one third and two thirds, no gaps or panel borders. The three attached images are character references in top-to-bottom order. In each panorama show the exact adult male from the corresponding reference, his own hairstyle, accessories, and fabric colors, in an original dramatic close-up, looking LEFT towards the center. Shoulders and chest visible, beautiful heroic face, well defined eyes at x=76% and halfway down his strip, flying long hair toward the right edge. One man per strip. The LEFT 42 percent of each strip is a deep near-black atmospheric ink wash, with just faint shadow landscape textures, fading into the brilliant central scenery and bright character on the right. Leave this space very dark for our lettering later. No lettering now. Make each scene distinctly different, conveying rising power.
TOP strip: Nascent soul. Black hair turning grey at the temples, pale blue and white robes with tiny gold embroidery. Eyes closed contemplatively, pearl-like orb levitating by his chest surrounded by multiple rings of bright cyan light, a silvery palace rising from a cool sea of fog.
MIDDLE strip: Spirit transformation. A white forelock in long black hair with a jade lotus crown. Mint-green and cream lotus robes with pink lotus pauldrons. A giant translucent pink lotus blooming, thousands of pale petals float in a luminous turquoise sky.
BOTTOM strip: Union. Black hair with white streaks and moon crown. Rich midnight blue and gold robes with a white dragon motif. A luminous sapphire eastern dragon soars behind him, clouds curling in a blue vortex.
Exquisite hand-inked manhwa key art, handsome and angular East Asian faces, fine brushwork and antique mineral pigments, elegant flowing silk, dramatic rim light. Saturated highlights and brilliant dust on black lacquer. Atmospheric scenery and energy trails sweep across the center, faces clear at small size. No visible weapons. No typography, no letters, no writing, no numbers, no emblems, no UI, no watermark, no margins.
```

### 5번 원화 · 대승 · 도겁 · 진선

```text
Paint a square full-bleed illustration sheet for a premium Korean wuxia cultivation RPG, an EXACT triptych of THREE horizontal 3:1 panoramas stacked vertically, same height, straight hard cuts at one third and two thirds, no gaps or panel borders. The three attached images are character references in top-to-bottom order. In each panorama show the exact adult male from the corresponding reference, his own hairstyle, accessories, and fabric colors, in an original dramatic close-up, looking LEFT towards the center. Shoulders and chest visible, beautiful heroic face, well defined eyes at x=76% and halfway down his strip, flying long hair toward the right edge. One man per strip. The LEFT 42 percent of each strip is a deep near-black atmospheric ink wash, with just faint shadow landscape textures, fading into the brilliant central scenery and bright character on the right. Leave this space very dark for our lettering later. No lettering now. Make each scene distinctly different, conveying rising power.
TOP strip: Great ascension. Long dark grey hair and regal gold crown. White ceremonial robes with heavy gold-edged feather shoulder pieces. A huge radiant golden phoenix spreads its wings in a white-and-gold dawn, a celestial city above the clouds.
MIDDLE strip: Crossing the heavenly storm. Long white hair with ornate purple and gold crown. Purple silk with layered black feather pauldrons edged in gold. An immense branching violet lightning bolt shatters the stormy purple sky above floating mountains, dark feathers.
BOTTOM strip: True immortal. Long snow-white hair and majestic golden crown, white silk with brilliant deep turquoise and gold-trimmed ceremonial shoulder pieces. Tranquil victorious expression. A monumental ring of golden constellations opens into a jade cosmic ocean above the clouds, shooting stars and gold leaf.
Exquisite hand-inked manhwa key art, handsome and angular East Asian faces, fine brushwork and antique mineral pigments, elegant flowing silk, dramatic rim light. Saturated highlights and brilliant dust on black lacquer. Atmospheric scenery and energy trails sweep across the center, faces clear at small size. No visible weapons. No typography, no letters, no writing, no numbers, no emblems, no UI, no watermark, no margins.
```
