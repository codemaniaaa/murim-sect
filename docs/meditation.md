# 경지별 좌선

2026-12-13 · 1.99.0 · [수련 영상 20초](images/meditation.mp4) · [돌파와 복식 변화](realm-rise.md) · [문파의 번영](prosperity.md)

삼류 무인은 해진 옷차림으로 손을 무릎에 포갠다. 화경에 이르면 두 손바닥 위에 금빛이 맺힌다. 현경에서는 합장한 채 마당 위로 떠오르고, 진선은 두 팔을 벌려 하늘을 받친다.

![현경에서 합장한 주인공과 발밑의 문양](images/meditation-6.webp)

## 영상에서 확인할 변화

| 시작 | 경지 | 볼 곳 |
| --- | --- | --- |
| 0초 | [삼류](images/meditation-0.webp) | 손에 모이는 작은 빛과 마당의 가는 고리 |
| 5초 | 삼류에서 호흡 가속 | 같은 자세에서 빨라지는 들숨과 날숨 |
| 7.5초 | 화경 | 펼친 두 손 위의 금빛과 떠오르는 꽃잎 |
| 10초 | 현경 | 들숨에 떠오르는 몸과 날숨에 퍼지는 물결 |
| 12.5초 | 원영 | 머리 위의 작은 원영, 손바닥 위 도화빛과 금빛 별 |
| 15초 | [진선](images/meditation-16.webp) | 천옥 법의와 법상, 발밑의 스무 잎 연꽃 |

검사용 진행에서 실제 수련 무대를 1208×490으로 녹화했다. 삼류에서 호흡 가속을 누른 뒤 경지별 장면을 이어 붙였다. 왼쪽 위 경지와 가속 상태는 영상에 붙인 자막이다. 소리는 담지 않았다.

## 플레이 중의 동작

- 지금 입은 옷에 맞춰 좌선한다. 초입·숙련·대성은 같은 자세를 쓴다. 큰 돌파에서 기운을 모으는 동안에는 이전 자세가 남는다. 비무와 폐관 복귀에는 기존 동작을 쓴다.
- 손끝의 빛, 기운의 소용돌이, 지면의 연꽃, 부양 높이를 [한 호흡](../src/stage/meditation.ts)에 맞춘다. 평상시 5초, 가속 중 2.5초다. 중간에 가속을 켜도 현재 숨을 이어 간다. 게임의 호흡 가속 지속 시간과 생산량, 자동 진행, 저장 형식은 그대로다.
- 첫 두 경지에서는 가는 고리와 나뭇잎이 보인다. 일류부터 지면에 꽃잎이 피고 현경부터 고리가 두 겹이 된다. 등선하면 공중의 잎을 별빛으로 바꾼다. [연출 줄이기](images/meditation-calm.webp)에서는 회전과 부양의 움직임을 멈추고 지면에 번지는 물결과 떠오르는 입자를 생략한다.
- [무대](../src/stage/stage.ts)는 입문 뒤 좌선할 때 해당 경지 그림을 요청한다. 그림이 오지 않으면 기존 좌선을 유지하고 5초 뒤에 다시 시도한다. 표시할 이미지가 모두 없으면 기존 도형을 쓴다.

## 검증

[17개 경지와 호흡 경계 검사](../src/stage/meditation.test.ts)와 [브라우저 검사](../tools/browser-smoke.mjs)를 더했다. 표지에서 좌선 그림을 받지 않는지, 첫 호흡과 일류 돌파, 생사경에서는 새 자세를 그리고 도왕과의 비무에서는 거두는지 확인한다.

별도 Chrome 프로필에서 17개 경지를 각각 그려 보고 원화 요청을 차단한 상태에서 호흡 가속과 저장, 재접속을 확인했다. 차단을 풀면 새 그림으로 돌아왔다. 2048×983 배율 125%와 2560×1440, 1920×969, 1300×930, 500~320px 너비를 확인했다. [360px 휴대폰](images/meditation-mob360.webp)과 [화면 배율 200%](images/meditation-zoom.webp)는 Chrome 모의 화면이다. 저사양 Android와 iOS Safari 실기기 확인은 남아 있다.

## 원화와 게임 파일

내장 ImageGen으로 기존 주인공의 복장을 참조해 투명 원화 다섯 장을 만들었다. 각 원본은 1254×1254다. [가공 도구](../tools/art/landscapes.ts)는 `npx tsx tools/art/landscapes.ts --meditation-only`로 실행한다. 경지 순으로 잘라 투명 여백을 걷고 높이를 400px로 맞췄다. WebP 17장 합계는 1,007,930바이트다.

| 경지 | 기존 복장 | 원화 위치 | 새 자세 |
| --- | --- | --- | --- |
| 삼류 | [삼류 수련복](../public/assets/hero-1-meditate.webp) | [1번 왼쪽 위](../art/raw/meditation-1.png) | [무릎에 모은 손](../public/assets/meditation-0.webp) |
| 이류 | [강호 무복](../public/assets/hero-2-meditate.webp) | [1번 오른쪽 위](../art/raw/meditation-1.png) | [무릎 위 양손](../public/assets/meditation-1.webp) |
| 일류 | [매화 무복](../public/assets/hero-8-meditate.webp) | [1번 왼쪽 아래](../art/raw/meditation-1.png) | [합장](../public/assets/meditation-2.webp) |
| 절정 | [고수 도포](../public/assets/hero-3-meditate.webp) | [1번 오른쪽 아래](../art/raw/meditation-1.png) | [두 손가락을 세운 수인](../public/assets/meditation-3.webp) |
| 초절정 | [자란 도포](../public/assets/hero-11-meditate.webp) | [2번 왼쪽 위](../art/raw/meditation-2.png) | [상하로 마주 본 양손](../public/assets/meditation-4.webp) |
| 화경 | [종사 법의](../public/assets/hero-4-meditate.webp) | [2번 오른쪽 위](../art/raw/meditation-2.png) | [옆으로 펼친 양손](../public/assets/meditation-5.webp) |
| 현경 | [청송 도포](../public/assets/hero-12-meditate.webp) | [2번 왼쪽 아래](../art/raw/meditation-2.png) | [합장](../public/assets/meditation-6.webp) |
| 생사경 | [현학 도포](../public/assets/hero-9-meditate.webp) | [2번 오른쪽 아래](../art/raw/meditation-2.png) | [두 손가락을 세운 수인](../public/assets/meditation-7.webp) |
| 연기 | [선계 도포](../public/assets/hero-5-meditate.webp) | [3번 왼쪽 위](../art/raw/meditation-3.png) | [무릎에 모은 손](../public/assets/meditation-8.webp) |
| 축기 | [월영 선의](../public/assets/hero-13-meditate.webp) | [3번 오른쪽 위](../art/raw/meditation-3.png) | [상하로 마주 본 양손](../public/assets/meditation-9.webp) |
| 금단 | [금오 선의](../public/assets/hero-14-meditate.webp) | [3번 왼쪽 아래](../art/raw/meditation-3.png) | [합장](../public/assets/meditation-10.webp) |
| 원영 | [옥경 선의](../public/assets/hero-6-meditate.webp) | [3번 오른쪽 아래](../art/raw/meditation-3.png) | [양옆으로 들어 올린 손](../public/assets/meditation-11.webp) |
| 화신 | [벽련 법의](../public/assets/hero-15-meditate.webp) | [4번 왼쪽 위](../art/raw/meditation-4.png) | [두 손가락을 세운 수인](../public/assets/meditation-12.webp) |
| 합체 | [창룡 법의](../public/assets/hero-16-meditate.webp) | [4번 오른쪽 위](../art/raw/meditation-4.png) | [상하로 마주 본 양손](../public/assets/meditation-13.webp) |
| 대승 | [진선 법포](../public/assets/hero-7-meditate.webp) | [4번 왼쪽 아래](../art/raw/meditation-4.png) | [합장](../public/assets/meditation-14.webp) |
| 도겁 | [뇌운 법의](../public/assets/hero-17-meditate.webp) | [4번 오른쪽 아래](../art/raw/meditation-4.png) | [가슴 높이 양손](../public/assets/meditation-15.webp) |
| 진선 | [천옥 법의](../public/assets/hero-10-meditate.webp) | [5번 단독](../art/raw/meditation-5.png) | [하늘을 받치는 양손](../public/assets/meditation-16.webp) |

## 생성 프롬프트

각 요청에 공통 지시를 넣었다. 1~4번에는 네 칸 배열 지시를 이어 붙이고, 그 뒤에 장별 자세를 적었다. 5번은 공통 지시 다음에 진선 한 명만 지정했다.

### 공통 지시

```text
Use case: identity-preserve. Asset for a premium Korean murim fantasy game. Illustrate an alternate seated meditation pose for each supplied sprite. Strictly preserve each reference's specific hair color, young adult male face and proportions, hair ornaments, robe colors, embroidery, collar, belt and ink-wash manhwa painting style. Change pose as described, REMOVE all swords and held objects. Full body seated cross-legged, both knees and the ENTIRE bottom hem visible. Balanced centered pose, head in right-facing three-quarter view, eyes peacefully closed. Fully clothed, anatomy accurate, well-defined graceful hands and five fingers, calm and dignified. Crisp delicate dark linework, exquisite silk texture, lovely cel-shaded folds, luminous hand-painted detail. No aura, no background scenery, no shadow, no chair, no platform, no halo or special effects, absolutely no text, symbols outside the clothes, panels, borders or typography. Real transparent alpha around each silhouette.
```

### 네 칸 배열

```text
Create one SQUARE transparent sprite sheet arranged in an exact 2x2 grid of FOUR distinct separate full seated figures. Reference 1 goes in top left, reference 2 top right, reference 3 bottom left, reference 4 bottom right. Each occupies about 84% of its own quadrant height, center each character in its quadrant, maintain generous fully transparent space at outside edges and a straight clear transparent gutter at horizontal AND vertical midlines. Each character fully contained, no overlap, no clipping. All four heads roughly the same size.
```

### 1번 그림 · 삼류 · 이류 · 일류 · 절정

```text
Top left: in tattered grey, sits modestly with relaxed shoulders, palms cupped together in his lap. Top right: in beige and brown, spine straight both hands open resting palms up on the knees. Bottom left: in red plum robe with red ribbon, both palms joined vertically in front of chest in prayer. Bottom right: in slate blue robe, holds right hand upright vertically at chest with index and middle fingers raised together in a Taoist meditation seal, left palm up at waist.
```

### 2번 그림 · 초절정 · 화경 · 현경 · 생사경

```text
Top left: in rich purple, hands forming a sphere, one palm above and one below with open air between, in front of his stomach. Top right: white and gold, arms spread gently out to both sides with palms up, bringing light into his sleeves. Bottom left: dark pine green and white streak in hair, bring palms together in front of sternum with fingers upright, hair blowing left. Bottom right: ink navy with embroidered golden crane and white streak in hair, right hand vertical two fingers raised together beside chest, left palm up in lap, flowing hair.
```

### 3번 그림 · 연기 · 축기 · 금단 · 원영

```text
Top left: pure white with mint green ribbons, both hands laying cup-like in lap; airy ribbons softly floating. Top right: lavender moon robe, holding an imaginary sphere with hands apart one palm down above one up at waist. Bottom left: golden yellow bird robe with white streak in hair, both palms joined in front of his chest in prayer. Bottom right: light blue white robe and lotus hairpin, arms gracefully out to sides, palms up at the level of the ribs, long draping sleeves.
```

### 4번 그림 · 화신 · 합체 · 대승 · 도겁

```text
Top left: green pink lotus mantle, hand seal with index and middle fingers raised together in front of chest, other palm in lap. Top right: blue robe and sapphire crown, open hands framing an invisible sphere, upper palm downward and lower palm upward at waist. Bottom left: ivory gold and white, palms joined in prayer near heart. Bottom right: dark purple black feather mantle, silver white hair, both arms raised to sides palms up at chest level, rich flowing sleeves. All four hairstyles and silk hems flow slightly in the wind.
```

### 5번 그림 · 진선

```text
Create ONE single majestic figure, centered on a transparent square canvas with wide margins on all sides. The final celestial master in white, jade and gold robes, with a magnificent emerald crown and flowing silver white hair, facing three-quarters towards the viewer's RIGHT with eyes closed. Arms raised out to the sides with relaxed bent elbows, both palms facing upward on either side of the chest, fingers loosely curved as though holding the sky. Grand jade sleeves and white and golden silk ribbons sweep out in graceful curves, hair drifting to the left. Stately floating lotus posture, perfectly composed, elegant silhouette, symmetrical outstretched arms, luminous gold embroidery. Keep center of chest and sash visible. No special effects.
```
