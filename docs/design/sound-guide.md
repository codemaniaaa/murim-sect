# 효과음 제작 안내

효과음을 AI 도구로 만들어 게임에 넣는 방법이다. 그림과 같은 방식이다. 만들어서 채팅에 첨부하거나 저장소의 `audio/raw/`에 올리면 가공해서 넣는다.

## 원칙

- 효과음은 열한 가지다. 글로 설명하면 소리를 만들어 주는 도구(예: ElevenLabs의 효과음 생성)를 쓴다.
- 파일이 없는 소리는 지금의 합성음으로 난다. 한꺼번에 다 받지 않아도 되고, 마음에 드는 것부터 넣어도 된다.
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

- 앞뒤의 빈 소리를 잘라 낸다. 누르자마자 소리가 나야 한다
- 표의 길이보다 길면 자르고 끝을 흐린다
- 가장 큰 순간의 크기를 똑같이 맞춘다. 소리마다의 크기는 게임 쪽에서 정한다(`src/sound.ts`의 `FILE_GAIN`)
- 한 채널의 MP3로 저장한다

## 게임이 소리를 트는 방법

- 처음 화면을 누를 때 파일을 받아 둔다. 다 받기 전이나 받지 못한 소리는 합성음으로 난다
- 틀 때마다 높이를 조금씩 흔든다. 같은 소리가 되풀이돼도 똑같이 들리지 않는다. 음이 뚜렷한 현의 소리는 흔들지 않는다
- 여러 벌을 받은 소리는 틀 때마다 하나를 고른다
- 모든 소리에 같은 울림을 조금 싣는다. 따로 만든 소리들이 한 마당에서 나는 것처럼 들리게 한다. 가까이에서 나는 짧은 소리(검, 목탁, 쓰러지는 소리)에는 적게 싣는다

## 관련 문서

- 소리 설정과 나는 때: [화면 구성](ui.md#소리)
- 그림 제작: [그림 제작 안내](art-guide.md)
