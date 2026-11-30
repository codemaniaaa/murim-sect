# 효과음 제작 안내

효과음을 AI 도구로 만들어 게임에 넣는 방법이다. 뒤쪽에 [효과음 보강](#효과음-보강)과 [배경 소리(환경음과 음악)](#배경-소리-환경음과-음악)를 받는 방법도 있다. 그림과 같은 방식이다. 만들어서 채팅에 첨부하거나 저장소의 `audio/raw/`에 올리면 가공해서 넣는다.

## 원칙

- 효과음은 열다섯 가지다. 처음에 열한 가지를 받았고, 뒤에 셋(벼락, 차오르는 울림, 망치)과 검이 닿는 소리 두 벌을 더 받았다([효과음 보강](#효과음-보강)). 그 뒤에 책장 넘김을 더했다([책갈피와 판의 소리](#책갈피와-판의-소리-타이틀-음악)). 글로 설명하면 소리를 만들어 주는 도구(예: ElevenLabs의 효과음 생성)를 쓴다.
- 2026-11-29에 처음의 열한 가지를 다 받아서 넣었다. 결과는 [아래](#받은-결과)에 있다.
- 파일이 없는 소리는 합성음으로 난다. 소리 하나만 다시 받아 바꿔 넣어도 된다.
- 프롬프트는 영어로 적었다. 이런 도구는 영어 설명을 가장 잘 알아듣는다.
- 한 번에 여러 벌이 나오면 가장 나은 하나를 고른다. 검이 닿는 소리만 두세 벌을 받는다. 자주 나는 소리라 여러 벌을 번갈아 틀어야 덜 물린다.

## 공통 규격

| 항목 | 값 |
| --- | --- |
| 형식 | WAV나 MP3. 도구가 주는 그대로 |
| 길이 | 표의 길이로 맞춘다. 길이를 정할 수 없으면 길게 나와도 된다. 가공할 때 자른다 |
| 파일 이름 | 표의 이름 그대로. 여러 벌이면 `hit-1.wav`, `hit-2.wav`처럼 번호를 붙인다 |
| 내용 | 소리 하나만. 음악, 목소리, 배경 소음이 섞이지 않게 한다 |

앞뒤의 빈 소리, 크기, 긴 꼬리는 가공할 때 맞춘다. 손볼 필요가 없다.

## 열한 가지 소리

처음에 받은 것이다. 뒤에 더한 셋은 [효과음 보강](#효과음-보강)에 있다. 아래 표에서 큰 징과 풍경이 나는 때는 보강하면서 줄었다(큰 징은 환골탈태와 천하제일에만, 풍경은 병기를 뺀 나머지에).

| 파일 이름 | 나는 때 | 길이 | 설정 |
| --- | --- | --- | --- |
| `gong` | 경지를 돌파할 때 | 4초 | 큰 순간만 |
| `bigGong` | 환골탈태, 천하제일 | 6초 | 큰 순간만 |
| `bell` | 새 기능, 비급, 유물, 영천수, 병기, 기연을 잡았을 때 | 2.5초 | 큰 순간만 |
| `chime` | 기연이 나타났을 때 | 1.5초 | 큰 순간만 |
| `pluck` | 새 초식을 깨쳤을 때 | 2.5초 | 큰 순간만 |
| `note` | 경맥을 뚫었을 때 | 1.8초 | 큰 순간만 |
| `drum` | 문파를 복속시켰을 때, 무림대회가 끝났을 때, 비무에서 이겼을 때 | 1.3초 | 큰 순간만 |
| `hit` | 검이 닿을 때. 1초에 두세 번 난다 | 0.5초 | 모두 |
| `ult` | 절초 | 1.5초 | 모두 |
| `thud` | 비무에서 졌을 때 | 0.9초 | 모두 |
| `tap` | 무공을 강화할 때, 버튼 | 0.3초 | 모두 |

'설정'은 그 소리가 나는 효과음 설정이다. '큰 순간만'은 설정창의 '큰 순간에만 울린다'를 켠 때(처음 값)이고, '모두'는 그것을 끈 때다.

### 프롬프트

`gong` (징, 4초)

```text
A single strike on a medium-sized Chinese bronze gong. Warm shimmering tone with a natural long decay, recorded in a quiet stone courtyard. One strike only. No music, no voice.
```

`bigGong` (큰 징, 6초)

```text
A single strike on a very large, deep temple gong. A low rumbling bronze tone that blooms and swells after the strike, then a very long shimmering decay. Majestic and solemn. One strike only. No music, no voice.
```

`bell` (풍경, 2.5초)

```text
A single clear ring of a small bronze wind bell hanging from temple eaves. Bright and delicate, with a gentle natural decay. One ring only. No wind noise, no music.
```

`chime` (방울, 1.5초)

```text
Two tiny, high, bright bell tinkles in quick succession, like a small brass charm bell. Light and magical but natural. Short decay. Nothing else.
```

`pluck` (현 세 번, 2.5초)

```text
Three quick rising notes plucked on a guzheng, a Chinese zither, in a pentatonic scale. Bright and elegant, with a natural short decay. Only three notes, then silence. No melody, no accompaniment.
```

`note` (현 한 번, 1.8초)

```text
A single low note plucked on a guzheng, a Chinese zither. Warm and round, with a slight downward pitch bend and a natural decay. One note only.
```

`drum` (북, 1.3초)

```text
A single hit on a large traditional barrel war drum. Deep and tight, with a short boom. Dry outdoor sound. One hit only. No rhythm, no music.
```

`hit` (검이 닿는 소리, 0.5초, 두세 벌)

```text
A single quick sword slash landing on a padded cloth target. A sharp steel swish and a short dull impact. Martial arts film foley, dry and close, very short. One hit only. No voice, no ring-out.
```

`ult` (절초, 1.5초)

```text
A powerful sword technique in a martial arts film. A fast rising whoosh of a blade cutting through the air, then one heavy slash impact with a short metallic ring. No voice, no music.
```

`thud` (쓰러지는 소리, 0.9초)

```text
A single dull, heavy thud of a body falling onto packed earth. A soft, low impact. Dry and close. No voice, no groan.
```

`tap` (목탁, 0.3초)

```text
A single light tap on a small hollow wooden temple block. Dry, close and very short. No reverb, no echo. One tap only.
```

## 받은 소리에서 들을 것

- 소리가 한 번만 나는가. 징을 두 번 치거나 북을 여러 번 두드리면 다시 받는다
- 목소리나 음악, 바람 소리가 섞이지 않았는가
- `hit`과 `tap`이 짧고 가벼운가. 자주 나는 소리라 울림이 길면 금세 거슬린다
- `gong`과 `bigGong`의 꼬리가 중간에 뚝 끊기지 않는가
- `pluck`이 세 음에서 끝나는가. 가락이 이어지면 다시 받는다

## 잘 안 나올 때

| 증상 | 더할 문장 |
| --- | --- |
| 여러 번 친다 | Exactly one strike. Silence after the sound fades. |
| 음악이나 가락이 붙는다 | Sound effect only. Not music. No melody, no rhythm. |
| 울림이 지나치다 | Dry recording. No reverb, no echo, no room sound. |
| 소리가 전자음 같다 | Realistic acoustic recording of a real instrument. |
| 검 소리가 총소리나 폭발 같다 | A light blade, not an explosion. No bass boom. |

## 올리는 곳

받은 파일을 위 이름으로 채팅에 첨부하거나 저장소의 `audio/raw/` 폴더에 올린다.

```text
audio/raw/               받은 원본. 손대지 않는다
public/assets/sfx/       길이와 크기를 맞춘 결과. 스크립트가 만든다
src/sfx.json             어떤 소리가 파일로 나는지 적은 목록. 스크립트가 만든다
```

가공은 `npm run sfx`로 한다. ffmpeg이 깔려 있어야 한다. 하는 일은 넷이다.

- 앞뒤의 빈 소리를 잘라 낸다. 누르자마자 소리가 나야 한다. 가장 큰 순간보다 46dB 넘게 작은 데를 빈 소리로 본다
- 소리마다 정한 길이보다 길면 자르고 끝을 흐린다. 오래 우는 소리일수록 길게(2초까지) 흐린다
- 가장 큰 순간의 크기를 똑같이 맞춘다. 소리마다의 크기는 게임 쪽에서 정한다(`src/sound.ts`의 `FILE_GAIN`)
- 한 채널의 MP3로 저장한다

## 받은 결과

열한 가지 모두 WAV(48kHz, 두 채널)로 받았다. 가공한 결과는 다 합쳐 212KB다. 만드는 쪽에서는 소리를 듣지 못해서, 아래는 파형을 재서 본 것이다.

| 파일 | 받은 길이 | 넣은 길이 | 잰 것 |
| --- | --- | --- | --- |
| `gong` | 8초 | 5초 | 한 번 친다. 4초쯤이면 거의 잦아든다 |
| `bigGong` | 10초 | 8.5초 | 한 번 친다. 받은 파일이 끝날 때까지 울고 있어서 마지막 2초를 흐렸다 |
| `bell` | 4초 | 1초 | 5.7kHz의 높은 소리. 0.1초에 걸쳐 올라온다 |
| `chime` | 1초 | 0.7초 | 두 번이 아니라 일곱 번쯤 잘게 울린다 |
| `pluck` | 3초 | 2초 | 처음 0.3초 안에 여러 음을 훑고 울린다 |
| `note` | 4초 | 2초 | 본소리 앞에 0.2초쯤 작은 소리가 있어서 잘라 냈다 |
| `drum` | 3초 | 1.6초 | 한 번 친다 |
| `hit` | 1.5초 | 0.5초 | 한 벌만 받았다. 휙 소리 뒤 0.06초에 닿는다 |
| `ult` | 3초 | 1.1초 | 0.1초 뒤에 크게 닿는다 |
| `thud` | 3초 | 0.9초 | 0.2초 사이를 두고 두 번 부딪친다 |
| `tap` | 0.5초 | 0.24초 | 다른 파일보다 22dB 작게 녹음돼 있었다. 크기를 올렸다 |

- 소리마다의 크기는 귀로 맞추지 못했다. 가장 큰 0.3초의 세기를 귀의 민감도를 반영해(A 가중) 재고, 큰 징과 징이 가장 크고 검과 목탁이 그보다 10dB쯤 작게 들리도록 셈했다. 들어 보고 어긋난 것을 고친다.
- 받은 소리에 울림이 이미 들어 있어서 게임이 싣는 울림은 줄였다.
- `chime`은 프롬프트(두 번)와 다르게 나왔지만 기연이 나타나는 소리로는 어울릴 수 있어 그대로 넣었다.
- `hit`은 한 벌이라 되풀이될 때 높이만 흔들린다. 물리면 두세 벌을 더 받아 `hit-1`, `hit-2`로 넣는다.

## 게임이 소리를 트는 방법

- 처음 화면을 누를 때 파일을 받아 둔다. 다 받기 전이나 받지 못한 소리는 합성음으로 난다
- 틀 때마다 높이를 조금씩 흔든다. 같은 소리가 되풀이돼도 똑같이 들리지 않는다. 음이 뚜렷한 현의 소리는 흔들지 않는다
- 여러 벌을 받은 소리는 틀 때마다 하나를 고른다
- 모든 소리에 같은 울림을 조금 싣는다. 따로 만든 소리들이 한 마당에서 나는 것처럼 들리게 한다. 가까이에서 나는 짧은 소리(검, 목탁, 쓰러지는 소리, 책장 넘김)에는 적게 싣는다
- 환경음은 효과음의 크기와 울림을 거치지 않고 따로 나간다. 끝과 처음을 2.5초 겹쳐 넘기며 되풀이하고, 겹칠 때 두 쪽의 힘을 더한 것이 그대로이게 넘긴다(곧은 줄로 넘기면 가운데에서 소리가 꺼진다). 장면이 바뀔 때는 3초에 걸쳐 넘기고, 다른 탭으로 가면 0.12초 만에 잦아들어 멎는다
- 음악은 파일을 받아 가며 트는 요소(`Audio`)를 환경음과 같은 길로 내보낸다. 한 곡이 끝나면 쉬는 시간을 재고, 다 쉬면 그 세계의 다음 곡을 튼다. 다른 탭으로 가면 0.12초 만에 잦아들어 그 자리에서 멈췄다가, 돌아오면 0.6초에 걸쳐 커지며 잇는다

## 효과음 보강

완성도 다듬기에서 받은 소리다. AI 생성물로 더 좋아질 곳을 추린 것 가운데 사용자가 골랐다. 2026-11-30에 다섯 개(`hit-2`, `hit-3`, `thunder`, `ascend`, `forge`)를 받아서 넣었다. 결과는 [아래](#보강한-결과)에 있다. `chime`은 다시 받지 않았다. 지금 것을 그대로 쓴다.

열한 가지를 넣고 나서 남은 아쉬움이 둘이다. 자주 나는 소리가 한 벌뿐이라 되풀이가 들리고, 서로 다른 큰 일들이 같은 소리로 난다.

### 보강할 소리

| 파일 이름 | 내용 | 나는 때 | 길이 | 지금은 |
| --- | --- | --- | --- | --- |
| `hit-2`, `hit-3` | 검이 닿는 소리 두 벌 더 | 검이 닿을 때. 세 벌 가운데 하나를 골라 튼다 | 0.5초 | 한 벌(`hit`)이 높이만 흔들리며 되풀이된다 |
| `thunder` | 가까이 떨어지는 벼락과 굴러가는 천둥 | 천겁을 넘길 때 | 4초 | 큰 징 |
| `ascend` | 위로 차오르는 맑은 울림 | 등선할 때, 선계의 문이 열릴 때 | 5초 | 큰 징 |
| `forge` | 모루 위의 쇠를 망치로 한 번 | 병기를 벼릴 때, 법보와 호심경을 벼릴 때 | 1.2초 | 풍경 |
| `chime` (다시) | 작은 방울 두 번 | 기연이 나타났을 때 | 1.5초 | 일곱 번쯤 잘게 울린다 |

- 큰 징은 환골탈태와 천하제일에만 남는다. 지금은 큰 일 다섯(환골탈태, 천하제일, 등선, 천겁, 선계의 문)이 다 큰 징이다.
- 풍경은 새 기능, 비급, 유물, 영천수, 기연을 잡았을 때에 남는다. 지금은 얻는 것이 다 풍경이라 무엇을 얻었는지 소리로는 갈리지 않는다.
- `chime`은 지금 것이 어울리면 다시 받지 않아도 된다. 프롬프트(두 번)와 다르게 나와서 적어 둔다.
- 새 소리 셋(`thunder`, `ascend`, `forge`)에도 합성음이 있다. 파일을 받지 못하면 그것으로 난다.

### 보강의 프롬프트

ElevenLabs의 효과음 생성으로 만든다. 길이를 표의 값으로 정한다. Looping은 끈다.

`hit-2`, `hit-3` (검이 닿는 소리, 0.5초)

처음에 쓴 것과 같은 프롬프트다. 한 번에 여러 벌이 나오면 지금 것(`hit`)과 다르게 들리는 둘을 고른다. 하나는 조금 날카롭고 하나는 조금 둔하면 좋다.

```text
A single quick sword slash landing on a padded cloth target. A sharp steel swish and a short dull impact. Martial arts film foley, dry and close, very short. One hit only. No voice, no ring-out.
```

`thunder` (벼락, 4초)

처음에 쓴 프롬프트는 뜻대로 나오지 않았다. 무엇이 언제 나는지를 차례로 적고, 나면 안 되는 것을 하나씩 막았다. 도구의 Prompt influence를 높이면 프롬프트를 더 글자 그대로 따른다.

```text
One single lightning bolt striking the ground a few meters away. It starts instantly with a loud sharp crack, like a giant whip or a tree splitting, then about two seconds of deep thunder rumbling away into silence. Very close, dry and powerful. Exactly one strike. No second strike, no distant thunder before it, no build-up. No rain, no wind, no storm ambience, no music, no voice.
```

그래도 어긋나면 증상에 맞는 문장을 맨 뒤에 덧붙인다.

| 증상 | 더할 문장 |
| --- | --- |
| 벼락이 여러 번 친다 | Only one crack in the whole clip. After it, nothing but the fading rumble. |
| 멀리서 우르릉거리기만 한다 | The crack is the loudest part and comes first, at the very beginning. Not distant thunder. |
| 비나 바람이 깔린다 | Completely dry. Silence before and after. Not a storm recording. |
| 처음에 한참 뜸을 들인다 | The sound begins at time zero with the crack. No lead-in. |
| 전기가 지직거린다 | Natural thunder, not an electric zap or spark. |
| 폭발이나 대포 같다 | Thunder from the sky, not an explosion. A crack, not a boom. |

`ascend` (차오르는 울림, 5초)

```text
A majestic rising swell of pure shimmering tone, like light pouring through great gates as they open in the sky. It grows and lifts upward, blooms into a bright warm peak, then fades into soft airy sparkle. Ethereal and uplifting, in the style of a Chinese fantasy film. Sound effect only. No drums, no melody, no singing, no voice.
```

`forge` (망치, 1.2초)

```text
A single strike of a blacksmith's hammer on a hot steel blade resting on an anvil. A bright, ringing metallic clang with a short clear ring-out. Dry and close. One strike only. No fire crackle, no bellows, no music, no voice.
```

`chime` (방울 두 번, 1.5초)

```text
Exactly two tiny bright bell tinkles, one after the other about a quarter of a second apart, like a small brass charm bell tapped twice. Light, clear and delicate. Then silence. No continuous jingling, no shaking, no shimmer, no music.
```

### 보강한 소리에서 들을 것

- `hit-2`, `hit-3`: 지금 것과 다르게 들리는가. 같으면 벌을 늘린 보람이 없다. 짧고 가벼운가
- `thunder`: 벼락이 한 번인가. 비나 바람이 섞이지 않았는가. 환경음의 먼 천둥(`amb-storm`)과 달리 가깝고 날카로운가
- `ascend`: 가락이나 목소리가 붙지 않았는가. 위로 올라가는 느낌인가
- `forge`: 한 번만 치는가. 풍경(`bell`)과 헷갈리지 않게 쇠가 부딪치는 소리인가
- `chime`: 두 번에서 끝나는가

### 보강한 소리를 올리는 곳

받은 파일을 위 이름으로 채팅에 첨부하거나 저장소의 `audio/raw/` 폴더에 올린다. WAV나 MP3 어느 쪽이든 된다.

### 보강한 결과

다섯 개를 WAV(48kHz, 두 채널)로 받았다. 만드는 쪽에서는 소리를 듣지 못해서, 아래는 파형을 재서 본 것이다.

| 파일 | 받은 길이 | 넣은 길이 | 잰 것 |
| --- | --- | --- | --- |
| `hit-2` | 1초 | 0.39초 | 0.6초쯤에 닿는다. 그 앞에 아주 작은 소리가 깔려 있어서 휙 소리의 끝자락부터만 남겼다 |
| `hit-3` | 1초 | 0.37초 | 0.7초쯤에 닿는다. 맨 앞에 작은 소리 한 토막이 있어서 함께 잘라 냈다 |
| `thunder` | 8초 | 4.5초 | 2.5초에 벼락이 친다. 그 앞 2.5초 동안 먼 천둥이 깔려 있어서 벼락부터 남겼다. 벼락 뒤로 2초쯤 크게 구르고 천천히 잦아든다 |
| `ascend` | 6초 | 2.5초 | 소리가 둘이다. 맑은 소리가 한 번 울려 3.5초에 걸쳐 다 잦아들고, 그 뒤에 차오르는 소리가 따로 시작해 5초에 가장 커지고 파일이 끝난다. 뒤의 것만 쓰고 끝을 흐렸다 |
| `forge` | 2초 | 0.42초 | 1.2초 동안 빈 소리 뒤에 한 번 친다. 울림이 0.4초쯤이면 다 잦아든다 |

- **검이 닿는 소리**: 세 벌이 됐다. 새 두 벌은 처음 것보다 낮고 둔하다(소리의 무게중심이 1kHz쯤, 처음 것은 3.5kHz). 다르게 들릴 것이다. 같은 크기로 맞춰도 작게 재어져서 벌마다 크기를 따로 올렸다(`TAKE_GAIN`. `hit-2`는 1.1배, `hit-3`은 1.45배).
- 닿기 앞의 작은 소리를 잘라 내는 기준을 검 소리 모두에 걸었다. 처음 것(`hit`)도 휙 소리의 앞쪽 0.05초쯤이 잘렸다(닿는 순간이 0.09초에서 0.04초로 당겨졌다). 닿는 순간이 무대의 타격과 더 가까워진다.
- **벼락**: 청한 것은 4초였고 8초로 나왔다. 벼락 앞의 먼 천둥을 잘라 벼락이 누르자마자 치게 했다. 벼락 뒤 3.5초쯤에 한 번 더 커지는 데가 있는데, 4.5초에서 끊고 끝 1.4초를 흐려서 묻히게 했다.
- **차오르는 울림**: 받은 파일의 3.4초부터 쓴다(`tools/sfx/process.ts`의 `FROM`). 앞의 맑은 소리가 더 어울리면 그쪽을 쓰게 바꿀 수 있다. 차오르는 소리가 가장 클 때 파일이 끝나서, 끝 0.7초를 흐려 잦아들게 했다. 1.7초 동안 차오르고 0.7초에 잦아든다. 청한 '차올랐다가 잦아드는' 모양과는 다르다. 거슬리면 다시 받는다.
- **크기**: 벼락은 큰 징만큼(1.0), 차오르는 울림은 높고 또렷해서 크게 재어져 절반쯤(0.52), 망치는 풍경과 북 사이로 재어져 그대로(1.0) 뒀다. 귀로 맞춘 값이 아니다.
- 가공한 결과는 효과음 파일 열여섯 개에 264KB다.

## 배경 소리: 환경음과 음악

완성도 다듬기에서 받을 소리다. 환경음 넷과 음악 넷이다. AI 생성물로 더 좋아질 곳을 추린 것 가운데 사용자가 골랐다(2026-11-30). 환경음 넷과 음악 넷을 같은 날 받아서 넣었다. 결과는 아래의 [받은 환경음](#받은-환경음)과 [받은 음악](#받은-음악)에 있다.

지금은 효과음만 있다. 사건이 없는 동안에는 아무 소리도 나지 않는다. 켜 두는 게임이라 그 시간이 대부분이다.

### 무엇을 받는가

| 파일 이름 | 내용 | 나는 때 | 도구 | 길이 |
| --- | --- | --- | --- | --- |
| `amb-hill` | 산속의 솔바람과 먼 새소리, 물소리 | 강호. 뒤뜰부터 산 중턱의 문파까지 | 효과음 생성 | 30초, 이어 붙는 소리 |
| `amb-cloud` | 구름 위의 높은 바람과 먼 폭포 | 구름 위의 대문파, 선계의 맑은 하늘·서광·걷힌 하늘 | 효과음 생성 | 30초, 이어 붙는 소리 |
| `amb-night` | 밤의 풀벌레와 잔바람 | 선계의 별밤(금단과 원영) | 효과음 생성 | 30초, 이어 붙는 소리 |
| `amb-storm` | 거센 바람과 먼 천둥 | 선계의 겁운(대승과 도겁) | 효과음 생성 | 30초, 이어 붙는 소리 |
| `bgm-mortal-1` | 고금과 퉁소. 느리고 성기다 | 강호 | 음악 생성 | 2분 30초 |
| `bgm-mortal-2` | 고쟁과 대금, 비파. 걷는 빠르기 | 강호 | 음악 생성 | 2분 30초 |
| `bgm-immortal-1` | 퉁소와 고쟁의 배음. 떠 있는 듯하다 | 선계 | 음악 생성 | 2분 30초 |
| `bgm-immortal-2` | 공후와 얼후, 낮은 현. 고요하고 장중하다 | 선계 | 음악 생성 | 2분 30초 |

- 환경음은 무대의 배경을 따르고, 음악은 세계(강호, 선계)를 따른다.
- 줄이려면 `amb-night`와 `amb-storm`을 뺀다. 그러면 별밤과 겁운에서도 구름 위의 바람이 난다. 음악은 세계마다 한 곡씩만 받아도 된다. 다만 한 곡이면 같은 가락이 몇 분마다 돌아온다.

### 넣을 때의 계획

- **환경음은 계속 깔린다.** 30초짜리를 되풀이한다. 끝과 처음을 2초쯤 겹쳐서 넘기므로 이음매가 조금 어긋나도 들리지 않는다. 배경이 바뀌면 환경음도 겹쳐 넘어간다.
- **음악은 계속 틀지 않는다.** 한 곡이 끝나면 한동안(1~2분) 환경음만 들리다가 다음 곡이 난다. 몇 시간씩 켜 두는 게임이라 음악이 쉬지 않으면 물린다. 그래서 곡은 이어 붙게 만들 필요가 없고, 조용히 시작해서 잦아들며 끝나면 된다.
- 세계마다 두 곡을 번갈아 튼다.
- 설정창의 소리 책갈피에 '배경 소리'(끔, 환경음, 환경음과 음악)와 그 음량을 효과음과 따로 둔다. *(뒤에 바뀜: 2026-11-30에 환경음과 음악을 저마다 켜고 끄는 줄로 나눴다. [화면 구성](ui.md#소리))*
- 음악은 틀 때 받는다. 한 곡이 2MB쯤이라 처음에 다 받지 않는다.
- 이 계획대로 넣었다. 쉬는 시간만 다르다. 처음에 70초에서 130초로 잡았다가, 사용자가 들어 보고 줄여 달라고 해서 20초에서 40초로 줄였다. 그 뒤에 기다림을 줄이자고 해서 2초에서 4초로 줄이고, 첫 곡도 10초를 기다리지 않고 곧바로 튼다. 화면의 규칙은 [화면 구성](ui.md#소리)에 있다.
- 만드는 쪽에서는 소리를 듣지 못한다. 크기는 효과음 때처럼 재서 맞추고, 들어 보고 어긋난 것을 고친다.

### 환경음의 프롬프트

ElevenLabs의 효과음 생성으로 만든다. 길이를 30초(가장 긴 값)로 하고 **Looping을 켠다**. 켜면 끝이 처음으로 이어지게 만들어 준다. 프롬프트는 450자까지다.

`amb-hill` (산속)

```text
Quiet mountain forest ambience at a remote hillside temple in the daytime. A soft steady breeze through pine trees, a faint stream trickling far away, and a few sparse distant birdsong calls. Calm, natural, wide stereo field recording. Even and continuous with no sudden loud events. No music, no voices, no footsteps, no bells, no insects.
```

`amb-cloud` (구름 위)

```text
High mountain peak above a sea of clouds. A soft airy high-altitude wind, steady and gentle, with a very distant waterfall as a faint continuous hiss far below. Vast, open, serene and weightless. Wide stereo field recording. Even and continuous with no gusts or sudden events. No birds, no music, no voices, no bells, no thunder.
```

`amb-night` (별밤)

```text
Calm clear night on a high mountain terrace. Soft sparse crickets and night insects in the distance, a very gentle cool breeze, and faint water trickling far away. Peaceful, spacious, starlit stillness. Wide stereo field recording. Even and continuous with no sudden events. No owls, no frogs, no music, no voices, no bells.
```

`amb-storm` (겁운)

```text
A storm gathering high above the clouds, heard from an open mountain terrace. A strong steady wind with slow swelling gusts, and low thunder rolling far away every several seconds. Ominous, vast and heavy, but distant. Wide stereo field recording. No rain, no close lightning cracks, no music, no voices.
```

### 음악의 프롬프트

ElevenLabs의 음악 생성(Eleven Music)으로 만든다. 길이를 정할 수 있으면 2분 30초로 하고, 가사 없는 곡(instrumental)으로 정하는 설정이 있으면 켠다. 프롬프트에도 적어 두었다.

`bgm-mortal-1` (강호: 산중의 수련)

```text
Instrumental only, no vocals. A slow, sparse, meditative piece of traditional Chinese music for a lone martial artist training on a quiet mountain. A solo guqin plucks a simple pentatonic melody with long pauses between phrases, joined after a while by a soft, breathy xiao bamboo flute that answers the guqin. Very calm, 60 BPM or slower, with lots of space and silence. Warm and intimate, dry natural room sound. No drums, no percussion, no string section, no synthesizers, no modern instruments. This is background music for a calm idle game: it stays gentle and unobtrusive from start to end and never builds to a climax. It begins softly with a single guqin note and ends by fading away on a long held note.
```

`bgm-mortal-2` (강호: 문파의 아침)

```text
Instrumental only, no vocals. A gentle, flowing piece of traditional Chinese music for a small martial arts school on a mountainside in the morning. A guzheng plays rippling pentatonic arpeggios at an easy walking pace, a bright but soft dizi bamboo flute carries a simple hopeful melody, and a pipa adds light plucked accents. Around 76 BPM, relaxed, warm and unhurried. No orchestra, no big drums, no synthesizers, no modern instruments. This is background music for a calm idle game: it stays gentle and unobtrusive throughout, with no dramatic climax. It starts quietly with solo guzheng and ends with a slow final arpeggio that rings out.
```

`bgm-immortal-1` (선계: 구름 위)

```text
Instrumental only, no vocals. A slow, ethereal, weightless piece in the style of Chinese xianxia fantasy, for an immortal meditating on a terrace above a sea of clouds. A xiao bamboo flute plays long, floating phrases with deep hall reverb over a soft sustained string pad, while a guzheng adds sparse shimmering harmonics and slow glissandi. Free and almost without rhythm, around 50 BPM. Vast, serene, luminous and otherworldly. No drums, no percussion, no choir, no bells, no synthesizer leads. This is background music for a calm idle game: it stays gentle and unobtrusive and never builds to a climax. It fades in from silence and fades out slowly at the end.
```

`bgm-immortal-2` (선계: 하늘의 궁)

```text
Instrumental only, no vocals. A calm, majestic, slow piece in the style of Chinese xianxia fantasy, for a celestial palace floating among the clouds. A konghou harp plays slow, wide arpeggios, an erhu sings a noble and tender melody, and warm low strings hold long chords underneath. Around 58 BPM. Spacious, dignified and peaceful, with a sense of great height and quiet wonder. No drums, no percussion, no choir, no bells, no brass, no synthesizer leads. This is background music for a calm idle game: it stays gentle and unobtrusive throughout, with only a soft swell in the middle and no dramatic climax. It begins softly and ends on a long, fading chord.
```

### 받은 소리에서 들을 것

- 환경음: 30초를 잇달아 틀었을 때 이음매에서 뚝 끊기거나 튀지 않는가. 조금 어긋나는 것은 겹쳐 넘기므로 괜찮다
- 환경음: 한 번 크게 나는 소리(가까운 새 한 마리, 큰 천둥 한 번)가 있는가. 30초마다 똑같이 돌아와서 금방 귀에 걸린다. 있으면 다시 받는다
- 환경음: 음악이나 종소리, 사람 소리가 섞이지 않았는가. 종소리는 게임의 효과음(풍경)과 헷갈린다
- 음악: 목소리나 노래가 없는가
- 음악: 북이나 큰 소리로 치닫는 대목이 없는가. 뒤에 깔리는 음악이다
- 음악: 강호의 두 곡과 선계의 두 곡이 서로 다른 세계로 들리는가. 강호는 가깝고 마른 소리, 선계는 멀고 울리는 소리다
- 음악: 끝이 뚝 끊기지 않고 잦아드는가. 끊기면 가공할 때 끝을 흐린다

### 잘 안 나올 때

| 증상 | 더할 문장 |
| --- | --- |
| 환경음에 새나 천둥이 한 번 크게 난다 | Nothing stands out. No single loud event. A constant, even texture. |
| 환경음에 음악이나 종이 섞인다 | Nature sound only. No instruments, no bells, no chimes. |
| 환경음이 시끄럽다 | Very quiet and soft. Low intensity. |
| 음악에 목소리가 나온다 | Purely instrumental. No singing, no humming, no choir, no spoken words. |
| 음악이 웅장해진다 | Stay quiet and sparse the whole time. No crescendo, no drums, no full orchestra. |
| 음악이 현대적으로 들린다 | Traditional acoustic Chinese instruments only. No piano, no guitar, no electronic sounds. |

### 올리는 곳

받은 파일을 위 이름으로 채팅에 첨부하거나 저장소의 `audio/raw/` 폴더에 올린다. MP3로 받으면 된다. 이어 붙는 효과음은 MP3로만 내려받을 수 있다.

```text
audio/raw/amb-이름       받은 환경음. 손대지 않는다
public/assets/ambience/  크기를 맞춘 결과. 스크립트가 만든다
src/ambience.json        받은 환경음의 목록. 스크립트가 만든다
```

가공은 `npm run sfx`가 효과음에 이어서 한다(`tools/sfx/ambience.ts`). 길이는 받은 그대로 두고, 들리는 크기(통합 음량)만 -24 LUFS로 같게 맞춰 두 채널의 MP3(96kbps)로 저장한다. 앞뒤를 자르거나 흐리지 않는다. 게임이 겹쳐 넘긴다.

### 받은 환경음

네 가지를 받았다. 만드는 쪽에서는 소리를 듣지 못해서, 아래는 재서 본 것이다.

| 파일 | 받은 것 | 받은 크기 | 0.5초마다의 세기의 폭 | 잰 것 |
| --- | --- | --- | --- | --- |
| `amb-hill` | WAV, 25초 | -44.1 LUFS | -0.7 ~ +2.2dB | 고르다. 좌우가 서로 닮지 않아 넓게 들린다 |
| `amb-cloud` | MP3, 25초 | -40.9 LUFS | -0.9 ~ +1.6dB | 고르다. 낮은 소리가 많다 |
| `amb-night` | MP3, 30초 | -45.4 LUFS | -2.1 ~ +4.2dB | 8초쯤에 한 번 4dB 커진다. 좌우가 거의 같다 |
| `amb-storm` | MP3, 30초 | -25.4 LUFS | -12.9 ~ +8.6dB | 천둥이 처음과 9~17초에 굴러오고 21~28초는 잦아든다. 200Hz 아래가 대부분이다 |

- 받은 크기가 제각각이라(20dB 차이) 가공할 때 같게 맞췄다. 게임에서의 크기는 `src/ambience.ts`의 `GAIN`이 정한다. 풀벌레는 귀가 예민한 높은 소리라 0.8, 구름 위의 바람은 가장 오래 듣는 소리라 0.9로 조금 줄였다. 귀로 맞춘 값이 아니다. 들어 보고 어긋난 것을 고친다.
- `amb-hill`은 WAV라 이어 붙게 만든 것이 아닐 수 있다. 겹쳐 넘기므로 상관없다.
- 겹쳐 넘기는 것을 80초 그려서 이음매 둘레의 세기를 쟀다. 산속, 구름 위, 별밤은 이음매에서 1.5dB 안쪽으로만 움직인다. 소리 자체의 흔들림과 같은 크기다. 꺼지거나 튀는 데가 없다.
- 겁운은 파일이 큰 천둥으로 시작해서, 되풀이할 때마다 잦아든 끝에서 천둥이 2.5초에 걸쳐 올라온다. 30초에 두 번 천둥이 지나가는 셈이다. 이것이 거슬리면 다시 받는다.
- 가공한 결과는 네 개에 1.3MB다. 그 배경에 처음 갈 때 하나씩 받는다.

### 받은 음악

네 곡을 MP3(48kHz, 두 채널)로 받았다. 만드는 쪽에서는 소리를 듣지 못해서, 아래는 재서 본 것이다. 목소리가 섞였는지, 악기가 프롬프트대로인지는 재서는 알 수 없다.

| 파일 | 길이 | 받은 크기 | 10초마다의 세기의 폭 | 처음과 끝 |
| --- | --- | --- | --- | --- |
| `bgm-mortal-1` | 2분 48초 | -18.8 LUFS | -1 ~ +3dB | 첫 음부터 바로 난다. 마지막 8초에 걸쳐 잦아든다 |
| `bgm-mortal-2` | 2분 48초 | -17.8 LUFS | -2 ~ +2dB | 첫 음부터 바로 난다. 마지막 4초에 걸쳐 잦아든다 |
| `bgm-immortal-1` | 3분 38초 | -16.3 LUFS | -3 ~ +2dB | 4초에 걸쳐 올라온다. 마지막 4초에 걸쳐 잦아든다 |
| `bgm-immortal-2` | 3분 34초 | -16.5 LUFS | -4 ~ +2dB | 2초에 걸쳐 올라온다. 울림이 남은 채로 끝난다 |

- 네 곡 모두 처음부터 끝까지 세기가 고르다. 크게 치닫는 대목이 없다. 청한 대로다.
- 길이는 청한 2분 30초보다 길게 나왔다. 선계의 두 곡은 3분 반이다. 그대로 쓴다.
- `bgm-immortal-2`는 소리가 다 잦아들기 전에 파일이 끝난다. 가공할 때 네 곡 모두 마지막 3초를 흐려서 뚝 끊기지 않게 했다.
- 받은 파일에 표지 그림이 붙어 있어서 뺐다.
- 가공은 `npm run sfx`가 환경음에 이어서 한다(`tools/sfx/music.ts`). 앞뒤의 빈 소리를 자르고, 끝을 흐리고, 들리는 크기를 -20 LUFS로 같게 맞춰 두 채널의 MP3(112kbps)로 저장한다. 환경음(-24 LUFS)보다 조금 크게 얹힌다. 게임에서의 크기는 `src/music.ts`의 `GAIN`이 정한다. 귀로 맞춘 값이 아니다.
- 가공한 결과는 네 곡에 10.3MB다. 틀 때 한 곡씩 받아 가며 튼다. 통째로 받아 풀어 두지 않는다(한 곡을 풀면 50MB를 넘는다).

## 책갈피와 판의 소리, 타이틀 음악

완성도 다듬기에서 AI 생성물로 더 좋아질 곳을 추린 것 가운데 사용자가 골랐다(2026-11-30). 결과는 [아래](#받은-책갈피와-판의-소리와-타이틀-음악)에 있다.

이 묶음을 정할 때는 책갈피를 넘기거나 설정창과 강호 기록을 열고 닫아도 소리가 나지 않았다. 화면이 옛 서책이라 종이 소리가 손에 닿는 느낌을 가장 싸게 올린다. 타이틀 화면은 소리 없이 뜬다.

### 무엇을 받는가

| 파일 이름 | 내용 | 나는 때 | 도구 | 길이 |
| --- | --- | --- | --- | --- |
| `page-1`, `page-2`, `page-3` | 한지 한 장을 넘기는 소리 세 벌 | 책갈피를 넘길 때. 세 벌 가운데 하나를 골라 튼다 | 효과음 생성 | 0.5초 |
| `book-open` | 묶은 책을 펼치는 소리 | 설정창과 강호 기록을 열 때 | 효과음 생성 | 1초 |
| `book-close` | 묶은 책을 덮는 소리 | 설정창과 강호 기록을 닫을 때 | 효과음 생성 | 0.8초 |
| `bgm-title` | 타이틀의 주제곡 | 타이틀 화면 | 음악 생성 | 2분 |

- 책갈피는 자주 넘기므로 세 벌을 번갈아 튼다. 검이 닿는 소리와 같은 까닭이다.
- 종이 소리는 아주 작고 가깝게 깐다. 효과음 가운데 가장 작다.

### 종이 소리의 프롬프트

ElevenLabs의 효과음 생성으로 만든다. 길이를 표의 값으로 정한다. Looping은 끈다.

`page-1`, `page-2`, `page-3` (책장 넘김, 0.5초)

같은 프롬프트로 여러 번 만들어 서로 다르게 들리는 셋을 고른다. 하나는 가볍고, 하나는 조금 묵직하고, 하나는 바삭하면 좋다.

```text
A single page of thin traditional mulberry paper in an old hand-bound book being turned quickly by hand. A soft, dry, papery flick and brief rustle. Very close and intimate, in a quiet room. One page turn only. No music, no voice, no room noise, no book cover sound.
```

`book-open` (책을 펼친다, 1초)

```text
An old hand-bound paper book being opened on a wooden desk. The soft cover lifts and a few thin pages flutter open with a gentle papery whoosh, then settle. Close, dry and quiet. One opening only. No music, no voice, no knock, no room noise.
```

`book-close` (책을 덮는다, 0.8초)

```text
An old hand-bound paper book being gently closed on a wooden desk. The thin pages fold together with a soft papery brush, ending in a soft muted thump of the cover. Close, dry and quiet. One close only. No music, no voice, no slam.
```

### 타이틀 음악의 프롬프트

ElevenLabs의 음악 생성(Eleven Music)으로 만든다. 길이를 2분으로 하고 가사 없는 곡(instrumental)으로 정한다. 지금의 음악 넷(고금, 퉁소, 고쟁, 대금, 비파, 얼후)과 같은 악기로, 그보다 가락이 또렷한 주제곡이다. 타이틀에 오래 머물면 되풀이하므로 조용히 끝맺는다.

```text
Main title theme for a wuxia martial arts game set in ancient East Asia. Instrumental only, no vocals, no choir. It opens quietly with a lone bamboo flute playing a simple, memorable pentatonic melody over soft guqin. A low frame drum and pipa join, then erhu and warm low strings carry the full theme in a wide, heroic yet calm swell around the middle, nostalgic like the opening of a wuxia drama. It then settles back to the solo flute and resolves gently, the last note ringing out softly. About 80 BPM, cinematic, warm, spacious.
```

### 받은 소리에서 들을 것 (책갈피와 판)

- 책장 넘김 셋이 0.5초 안에 끝나는가. 책 표지가 덮이는 '툭' 소리가 섞이지 않았는가
- 책장 넘김 셋이 서로 다르게 들리는가
- 펼치는 소리와 덮는 소리가 서로 갈리는가. 덮는 소리는 끝에 부드러운 '툭'이 있다
- 타이틀 음악에 목소리나 합창이 없는가. 처음이 조용하고 가운데가 크며 끝이 잦아드는가
- 타이틀 음악의 가락이 한 번 듣고 흥얼거릴 만큼 또렷한가

### 잘 안 나올 때 (책갈피와 판)

| 증상 | 더할 문장 |
| --- | --- |
| 책장이 여러 장 넘어간다 | Exactly one page, one flick. |
| 종이가 아니라 비닐이나 천처럼 들린다 | Dry paper only. Crisp and light, like rice paper. |
| 펼치는 소리에 '쾅' 하는 큰 소리가 난다 | Very gentle. No impact, the cover is soft and light. |
| 타이틀 음악이 지금의 곡과 너무 닮았다 | A clear lead melody that repeats twice, like a theme song. |
| 타이틀 음악이 갑자기 끝난다 | End with a slow fade on a single sustained note. |

### 받은 책갈피와 판의 소리와 타이틀 음악

- **책장 넘김**: 2026-11-30에 한 벌(`page.wav`)을 받아서 넣었다. 사용자가 책장 넘김만 먼저 넣자고 했다. 받은 파일은 2초(48kHz, 두 채널)이고 -42.6 LUFS로 작게 녹음되었다. 앞 0.45초에 넘기는 소리가 있고(가장 큰 순간 -17dBFS), 그 뒤로 작은 바스락거림이 이어지다가 끝에서 한 번 커진다. 앞의 것만 쓴다. 가공은 `npm run sfx`가 하고 0.5초에서 끊어 흐린다(`tools/sfx/process.ts`의 `LIMIT`). 가장 큰 순간의 세기를 재서 목탁(`tap`)보다 3dB쯤 작게 들리게 크기(`FILE_GAIN`)를 0.55로 두었다. 귀로 맞춘 값이 아니다. 한 벌뿐이라 틀 때마다 높이를 6%까지 흔든다.
- 펼치는 소리, 덮는 소리, 타이틀 음악은 아직 받지 않았다. 사용자가 SUNO로 만드는 것을 생각하고 있다. SUNO의 효과음(Sounds)은 2026년 1월에 베타로 나왔고, 써 본 사람들의 평으로는 실제 녹음보다 악기로 흉내 낸 소리에 가깝다고 한다.

## 관련 문서

- 소리 설정과 나는 때: [화면 구성](ui.md#소리)
- 그림 제작: [그림 제작 안내](art-guide.md)
