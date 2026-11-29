# 효과음 제작 안내

효과음을 AI 도구로 만들어 게임에 넣는 방법이다. 그림과 같은 방식이다. 만들어서 채팅에 첨부하거나 저장소의 `audio/raw/`에 올리면 가공해서 넣는다.

## 원칙

- 효과음은 열한 가지다. 글로 설명하면 소리를 만들어 주는 도구(예: ElevenLabs의 효과음 생성)를 쓴다.
- 2026-11-29에 열한 가지를 다 받아서 넣었다. 결과는 [아래](#받은-결과)에 있다.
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

'설정'은 그 소리가 나기 시작하는 소리 설정이다. '큰 순간만'이 처음 값이다.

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
- 모든 소리에 같은 울림을 조금 싣는다. 따로 만든 소리들이 한 마당에서 나는 것처럼 들리게 한다. 가까이에서 나는 짧은 소리(검, 목탁, 쓰러지는 소리)에는 적게 싣는다

## 관련 문서

- 소리 설정과 나는 때: [화면 구성](ui.md#소리)
- 그림 제작: [그림 제작 안내](art-guide.md)
