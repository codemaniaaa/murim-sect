# 문파의 하루

1.105.0부터 제자 100명과 500명에 [축제와 연회](festival.md)도 열린다. 처음 두 날은 **제자들의 일상**을 누르면 볼 수 있다.

2026-12-14 · 1.104.0 · [소리와 함께 보는 28초 영상](images/sect-life.mp4) · [문파 탭](images/sect-life-sect.webp) · [휴대폰 크기의 목록](images/sect-life-gallery360.webp) · [폭 320px의 감상창](images/sect-life-size320.webp)

**문파 → 문파의 하루**에서 그림을 누른다. **강호 기록 → 연대기**에서도 문파의 번영 아래에 같은 그림이 걸린다. 좌우 화살표와 방향키로 넘기고 휴대폰에서는 그림을 옆으로 쓸어 넘긴다. 닫기나 Esc로 그림을 닫으면 고른 그림으로, 연대기도 닫으면 처음 누른 단추로 돌아온다.

![문파의 하루에서 소하의 첫날과 동문이 생긴 뒤를 위아래로 비교한 화면](images/sect-life-gallery.webp)

## 두 날을 여는 조건

- **소하의 첫날**은 첫 제자가 들어오면 열린다. 그날의 연무장과 밥상, 처마 밑에서 처음 만난 고양이를 볼 수 있다.
- **동문과 함께**는 제자가 모두 다섯 명이 되면 열린다. 제자 등급은 구분하지 않는다. 첫날 세 장도 계속 남아 있다.
- 지금 있는 제자 수로 정하므로 예전 저장도 바로 볼 수 있다. 시간대나 접속 날짜는 상관없다. 감상 중 분신이 영입해도 읽던 장과 넘김 순서는 그대로다. 감상창을 닫으면 목록에서 새 그림을 고를 수 있다.
- 수련과 자동 진행은 계속된다. 산문 둘러보기, 전각 증축, [문파의 번영](prosperity.md)과 소하의 수기도 그대로다. 새 보상이나 화첩 점수, 저장 항목은 없다.

## 삽화와 환경음

작은 그림을 누르면 게임용 원화가 열린다. 원본은 위아래 두 장을 한 파일에 담았다.

| 시각 | 소하의 첫날 | 동문과 함께 | 원본 |
| --- | --- | --- | --- |
| 새벽 | [![새벽 수련](../public/assets/sect-life-mini-1.webp)](../public/assets/sect-life-1.webp) 새벽 수련 | [![나란한 발소리](../public/assets/sect-life-mini-4.webp)](../public/assets/sect-life-4.webp) 나란한 발소리 | [PNG](../art/raw/sect-life-1.png) |
| 점심 | [![밥 한 그릇](../public/assets/sect-life-mini-2.webp)](../public/assets/sect-life-2.webp) 밥 한 그릇 | [![한 솥 가득](../public/assets/sect-life-mini-5.webp)](../public/assets/sect-life-5.webp) 한 솥 가득 | [PNG](../art/raw/sect-life-2.png) |
| 비 오는 오후 | [![처마 밑 첫 벗](../public/assets/sect-life-mini-3.webp)](../public/assets/sect-life-3.webp) 처마 밑 첫 벗 | [![빗속의 낮잠](../public/assets/sect-life-mini-6.webp)](../public/assets/sect-life-6.webp) 빗속의 낮잠 | [PNG](../art/raw/sect-life-3.png) |

- 새벽에는 햇살 속 꽃잎이 흘러가고 [산새 소리](../public/assets/afterword/amb-17.mp3)가 난다. 동문이 생긴 뒤에는 [북장단과 옷자락 소리](../public/assets/afterword/amb-5.mp3)가 어우러진다.
- 점심에는 밥그릇과 국에서 김이 오르고 [아궁이 불씨 소리](../public/assets/afterword/amb-1.mp3)가 들린다.
- 오후에는 [빗소리](../public/assets/afterword/amb-2.mp3)가 들린다. 기와 끝에 맺힌 물방울이 떨어진 자리에 파문이 번진다. 무릎에 고양이를 재운 동문들 앞에는 비가 들이치지 않는다.

그림과 인물은 고정하고 [움직임](../src/ui/sect-life-motion.ts)을 투명 캔버스 한 겹에 초당 최대 24회 그린다. 게임이나 기기에서 연출 줄이기를 켜거나 다른 탭으로 가면 멈춘다. 기존 [후일담 환경음](afterword-motion.md) 네 곡을 골라 썼다. 소리는 환경음 설정을 따르며 감상을 끝내면 현재 무대 소리로 돌아간다.

목록에서는 열린 그림의 280×140 미리보기만 읽는다. 감상창을 열 때 해당 그림의 1240×620 원화 한 장을 불러오고 실패하면 작은 그림으로 대체한다. 영상은 임시 진행에서 게임의 그림과 움직임을 녹화하고 아래에 제목과 글을 붙였다. 배경 음악과 조작음을 끄고 환경음만 담았다.

## 원화 제작

내장 ImageGen으로 기존 [소하의 초상](../public/assets/pupil-1.webp), [동문의 초상](../public/assets/pupil-2.webp), [문파 전경](../public/assets/chapter-sect.webp)을 이 순서로 참조해 새 장면으로 확장했다. 원본 세 장을 보관하고 [가로 삽화 제작 도구](../tools/art/landscapes.ts)로 위아래 경계를 조금씩 덜어 낸다.

```powershell
node_modules/.bin/tsx.cmd tools/art/landscapes.ts --sect-life-only
```

### 생성 프롬프트

각 그림에 아래 공통 지시문과 해당 장면의 지시문을 한 칸 띄어 이어 붙였다.

```text
Transform and expand the supplied paintings into ONE square diptych production sheet for an original Korean murim game. A perfectly square 1:1 image containing TWO separate full bleed 2:1 horizontal panoramic illustrations, stacked vertically. Exactly equal heights. One sharp horizontal cut at the exact midpoint with absolutely no gap, margin, border or divider. No UI, signs, letters, words, logos, text or calligraphy anywhere. Each panorama a complete scene of its own. Never blend the scenes.
Repaint portrait 1 into BOTH scenes as Soha, the same cheerful young adult male apprentice, untidy brown high ponytail bound with ivory trailing ribbon, gray-lavender robe with patched shoulder and ivory lapels. Preserve his face, expressive dark eyes and clothes. UPPER painting: Soha is entirely alone on his first day. LOWER painting: several months later, Soha plus exactly FOUR other adult disciples, friends in varied slate-blue and cream traditional Korean training robes; expand portrait 2 into one of them, all have distinct adult faces, hair and natural poses. Reference 3 provides the same mountain school location, curved tiled eaves, pines and misty distant peaks. Adapt it to new angles. No weapons or combat. No modern objects. Rich hand-painted Korean manhwa key art: delicate ink lines, luminous layered watercolor, warm mineral pigments, complex reflected light and airy depth. Cinematic compositions with expressive faces readable even small. Beautiful human storytelling in gestures and eye lines. Believable hands, clothing, perspective and props. Faces away from edges and central seam.
```

#### 새벽 수련

```text
Dawn practice in the stone courtyard in the mountains. The first golden sunlight enters from upper left through spring peach blossoms, a few pale pink petals drifting in the breeze. Long shadows and cool blue morning haze. TOP: striking low angle medium-wide side view, Soha on center right, barefoot in a graceful slow open-handed tai chi stance facing left, one palm extended toward the warm dawn light as his sleeves and hair ribbons flutter, with the vast empty flagstones around him and humble wooden gate in distance. BOTTOM: Wider view across the same courtyard. Soha smiling with quiet confidence at front right leads four companions staggered behind him in two loose rows practicing the same slow flowing open-palm movement in unison, facing left. Separate the silhouettes. Dynamic sweeping fabric and glancing light. A visual rhyme between solitude and belonging.
```

#### 점심 밥상

```text
Midday meal inside the wooden dining hall. Sunlit green bamboo beyond lattice windows, a shaft of light across an old wooden low table with rustic ceramic bowls, fluffy rice, soup and a few vegetable side dishes. Honey amber shine on the wood, cool celadon shadows and a little steam against dark wood. TOP: Medium view, seated alone Soha center-left gazing with delight into a single humble ceramic rice bowl cradled near his chest, cheeks full. A small earthenware pot sits at the right side of the table. The opposite place is empty. BOTTOM: bustling closer group scene. Soha in the middle laughs with his eyes closed surrounded by his four companions shoulder to shoulder eating together, one passing a bowl across the table. Simple relaxed gestures, one small rice bowl per person, a steaming shared soup pot at front center, rich appetizing food. Capture spontaneous warmth, a shared joke.
```

#### 비 오는 처마

```text
Late afternoon shower, intimate peaceful scene from inside a sheltered wooden veranda looking out at a rain-swept jade green mountain courtyard. Dramatic juxtaposition of glowing warm wood under cover with deep blue-green rain outside. Thin rivulets drip off dark curved roof at the top of each frame, ripples in shallow puddles. A single glowing amber hanging paper lantern. Keep the LEFT THIRD of BOTH panels as an open unobstructed view out into the rain, a dark timber pillar near center. TOP: On the dry RIGHT half Soha sits alone in profile on the raised wooden edge, gazing left at the falling rain, smiling quietly, knees drawn up, chin on folded arms. An orange kitten sits on the wood next to him, watching. BOTTOM: Soha and his four fellow disciples sitting close under cover on the right, relaxing after practice in loose natural poses, smiling as the very same orange cat curls up asleep on Soha's lap. Their clothes and hair are dry. Characters are a large readable part of this scene. A feeling of time slowing down.
```
