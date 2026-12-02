# A안 목판본·수묵의 글꼴 비교

2026-12-02 · 3단계 · 게임 1.40.12 · 현경 초입과 타이틀 화면

현재 조합을 추천한다. 작은 설명과 재화는 Noto Serif KR의 굵기 차이로 읽히고, 송명의 짧은 획은 인장과 책등에 어울린다. East Sea Dokdo는 산 위에 걸린 타이틀에서도 붓끝이 뚜렷하다. 다섯 창 크기에서 네 역할 모두 현재 조합의 대조군과 상자·줄바꿈이 일치했다. [재질 기준 A안](../ui-concepts/a-woodblock.webp)

![현경 초입의 본문·숫자·제목과 타이틀 붓글씨를 네 가지씩 나란히 본 화면](comparison.webp)

## 읽는 법

현경 초입의 실제 게임에 A안의 한지·먹·책등 이미지를 미리보기로 입히고 한 번에 한 역할만 교체했다. 붓글씨는 게임 타이틀에서 대조했다. 각 행의 첫 후보가 교체 전이다. 표의 화면 링크를 누르면 2048×983, DPR 1.25에서 촬영한 2560×1229 원본 크기로 볼 수 있다. 주인공과 무대는 게임의 기존 그림이다.

‘견본 폭’은 같은 글자를 DOM Range로 잰 CSS px다. ‘배치’는 x·y·너비·높이 중 1px를 초과한 요소 수와 네 값 중 최대 차이다. 글자 크기는 그대로 두었다. ‘줄바꿈’은 줄이 갈린 글 조각의 수이며 줄 수가 같아도 끝 글자가 달라지면 센다. 본문은 긴 문장이 있는 설정 → 도움말도 함께 쟀다.

‘화면 용량’은 캐시가 빈 Chrome이 해당 장면에서 그 역할의 글꼴에 실제로 요청한 WOFF2 파일 크기의 합이다. ‘전체 용량’은 시험한 굵기의 모든 문자 조각을 합한 값이다. 두 값 모두 KiB(1,024바이트)이며 화면 전체의 다운로드 증가량은 역할 사이의 글꼴 공유와 캐시에 따라 달라진다. 프로젝트의 배포 용량 증가는 0바이트다.

## 본문

환골탈태의 “아직 얻을 근골이 없다. 내공을 더 쌓는다” 한 줄을 쟀다. 숫자 견본에 속한 칸은 현재 글꼴로 고정했다.

| 후보 | 견본 폭 · 차이 (px) | 배치 개수 · 최대 (px) | 줄바꿈 수련 / 도움말 | 화면 / 전체 (KiB) | 실제 화면 (KiB) |
| --- | ---: | ---: | ---: | ---: | --- |
| Noto Serif KR (현재) | 252.39 · 0.00 | 0 · 0.00 | 0 / 0 | 553.9 / 9,828.6 | [화면](body-noto-serif-kr.webp) 531.9 · [도움말](help-noto-serif-kr.webp) 262.5 |
| Nanum Myeongjo | 244.78 · -7.61 | 178 · 42.14 | 0 / 5 | 521.0 / 3,760.6 | [화면](body-nanum-myeongjo.webp) 531.4 · [도움말](help-nanum-myeongjo.webp) 258.4 |
| Noto Sans KR | 238.80 · -13.59 | 206 · 41.02 | 0 / 8 | 262.6 / 5,562.0 | [화면](body-noto-sans-kr.webp) 534.6 · [도움말](help-noto-sans-kr.webp) 262.0 |
| IBM Plex Sans KR | 228.50 · -23.89 | 214 · 39.97 | 0 / 8 | 409.0 / 3,427.7 | [화면](body-ibm-plex-sans-kr.webp) 536.2 · [도움말](help-ibm-plex-sans-kr.webp) 261.8 |

- **Noto Serif KR**. 작은 명조의 획 끝이 남아 한지 위에서 문장을 따라가기 쉽다. 굵기 세 단계로 설명과 이름을 구분한다. [Fontsource](https://fontsource.org/fonts/noto-serif-kr)
- **Nanum Myeongjo**. 획이 섬세하고 글줄이 조금 짧다. 작은 회색 설명은 현재보다 가늘어 보인다. [Fontsource](https://fontsource.org/fonts/nanum-myeongjo)
- **Noto Sans KR**. 작은 받침과 속공간이 또렷하다. 종이에 찍힌 표제와 설명의 서체 차이가 커진다. [Fontsource](https://fontsource.org/fonts/noto-sans-kr)
- **IBM Plex Sans KR**. 작은 크기에서도 획이 선명하고 네 안 중 문장이 가장 짧게 맺힌다. [Fontsource](https://fontsource.org/fonts/ibm-plex-sans-kr)

## 숫자

머리 줄 내공의 “1,023자”를 쟀다. 재화·부수 수치·주인공 수치·무공 레벨·강화 비용·경지 막대의 숫자를 바꿨다. 단위가 붙은 값은 함께 바꿨다.

| 후보 | 견본 폭 · 차이 (px) | 배치 개수 · 최대 (px) | 줄바꿈 변경 | 화면 / 전체 (KiB) | 실제 화면 (KiB) |
| --- | ---: | ---: | ---: | ---: | --- |
| Noto Serif KR (현재) | 91.34 · 0.00 | 0 · 0.00 | 0 | 193.5 / 9,828.6 | [화면](numbers-noto-serif-kr.webp) 532.0 |
| Noto Sans KR | 92.75 · +1.41 | 23 · 4.08 | 0 | 93.8 / 5,562.0 | [화면](numbers-noto-sans-kr.webp) 532.7 |
| IBM Plex Sans KR | 92.66 · +1.31 | 30 · 11.75 | 0 | 146.2 / 3,427.7 | [화면](numbers-ibm-plex-sans-kr.webp) 533.4 |
| Nanum Gothic Coding | 90.08 · -1.27 | 38 · 11.06 | 0 | 196.6 / 2,994.4 | [화면](numbers-nanum-gothic-coding.webp) 531.2 |

- **Noto Serif KR**. 부리 있는 숫자와 한글 단위가 본문에 자연스럽게 이어진다. [Fontsource](https://fontsource.org/fonts/noto-serif-kr)
- **Noto Sans KR**. 숫자 윤곽이 굵고 쉼표가 잘 보인다. 숫자 대안 중 주변 칸의 변동이 가장 작다. [Fontsource](https://fontsource.org/fonts/noto-sans-kr)
- **IBM Plex Sans KR**. 수치의 획이 단단해 빠르게 훑기 좋다. 큰 수치 옆 보조 문구의 폭도 줄어든다. [Fontsource](https://fontsource.org/fonts/ibm-plex-sans-kr)
- **Nanum Gothic Coding**. 고정폭 숫자라 자릿값을 좇기 좋다. 단위 앞의 간격이 도드라진다. [Fontsource](https://fontsource.org/fonts/nanum-gothic-coding)

## 제목

머리 줄의 “무림 문파”를 쟀다. 머리 줄 문파 이름과 무공서 책등 등 제목 글꼴을 쓰는 곳에 적용했다.

| 후보 | 견본 폭 · 차이 (px) | 배치 개수 · 최대 (px) | 줄바꿈 변경 | 화면 / 전체 (KiB) | 실제 화면 (KiB) |
| --- | ---: | ---: | ---: | ---: | --- |
| Song Myung (현재) | 86.81 · 0.00 | 0 · 0.00 | 0 | 77.2 / 788.5 | [화면](title-song-myung.webp) 531.9 |
| Noto Serif KR | 96.23 · +9.42 | 21 · 9.42 | 0 | 74.6 / 6,606.0 | [화면](title-noto-serif-kr.webp) 533.0 |
| Gowun Batang | 92.41 · +5.59 | 21 · 5.59 | 0 | 66.1 / 2,999.1 | [화면](title-gowun-batang.webp) 532.0 |
| Nanum Myeongjo | 94.05 · +7.23 | 21 · 7.24 | 0 | 82.6 / 3,760.6 | [화면](title-nanum-myeongjo.webp) 532.1 |

- **Song Myung**. 짧고 굵은 획이 인장과 어울리며 네 안 중 폭이 가장 좁다. [Fontsource](https://fontsource.org/fonts/song-myung)
- **Noto Serif KR**. 획의 굵기가 고르고 본문과 통일된다. 네 안 중 머리 줄 이름이 가장 넓다. [Fontsource](https://fontsource.org/fonts/noto-serif-kr)
- **Gowun Batang**. 곡선과 속공간이 가볍다. 종이의 결이 진한 곳에서는 현재보다 제목의 무게가 줄어든다. [Fontsource](https://fontsource.org/fonts/gowun-batang)
- **Nanum Myeongjo**. 세로획과 가로획의 대비가 커서 책 제목 같은 인상이 난다. [Fontsource](https://fontsource.org/fonts/nanum-myeongjo)

## 붓글씨

타이틀의 첫 두 글자 “무림”을 쟀다. 나란히 보기에는 타이틀 네 글자를 모두 담았다. 무대 캔버스의 승패와 경지 연출은 이번 견본 범위 밖이다.

| 후보 | 견본 폭 · 차이 (px) | 배치 개수 · 최대 (px) | 줄바꿈 변경 | 화면 / 전체 (KiB) | 실제 화면 (KiB) |
| --- | ---: | ---: | ---: | ---: | --- |
| East Sea Dokdo (현재) | 189.34 · 0.00 | 0 · 0.00 | 0 | 86.9 / 1,107.4 | [화면](brush-east-sea-dokdo.webp) 266.6 |
| Nanum Brush Script | 155.42 · -33.92 | 4 · 30.25 | 0 | 93.4 / 1,975.3 | [화면](brush-nanum-brush-script.webp) 266.7 |
| Yeon Sung | 209.06 · +19.72 | 4 · 67.34 | 0 | 89.4 / 1,147.7 | [화면](brush-yeon-sung.webp) 266.3 |
| Nanum Pen Script | 176.98 · -12.36 | 4 · 8.86 | 0 | 79.6 / 1,687.0 | [화면](brush-nanum-pen-script.webp) 266.0 |

- **East Sea Dokdo**. 짧게 끊긴 굵은 붓끝이 하늘 위에서 잘 읽힌다. [Fontsource](https://fontsource.org/fonts/east-sea-dokdo)
- **Nanum Brush Script**. 빠르게 쓸어 올린 가는 획과 여백이 넓다. 전체 제목 폭이 줄어든다. [Fontsource](https://fontsource.org/fonts/nanum-brush-script)
- **Yeon Sung**. 묵직하고 둥근 획의 존재감이 크다. 네 안 중 전체 제목이 가장 넓다. [Fontsource](https://fontsource.org/fonts/yeon-sung)
- **Nanum Pen Script**. 둥글게 이어지는 획이 부드럽다. 붓글씨 대안 중 주변 배치 변동이 가장 작다. [Fontsource](https://fontsource.org/fonts/nanum-pen-script)

## 허락이 필요한 차이

현재 조합을 고르면 아래의 배치 변경은 생기지 않는다. 다른 후보는 2048 화면에서 모두 1px를 초과했다. 글자 크기·자간으로 상쇄하는 보정은 시험에 넣지 않았다.

| 교체 예 | 기존 → 후보, 2048×983에서의 CSS px | 선택할 이유 | 교체 전후 |
| --- | --- | --- | --- |
| 본문 → Noto Sans KR | 경맥 카드의 ‘내공 생산’ 칸이 오른쪽으로 41.02px, 위로 26.52px 이동한다. 도움말의 ‘다른 탭을 봐도…’는 5줄에서 4줄이 된다 | 작은 받침을 더 선명하게 읽을 수 있다 | [도움말 전](help-noto-serif-kr.webp) · [후](help-noto-sans-kr.webp) |
| 숫자 → Noto Sans KR | 머리 줄 근골 칸의 폭이 204.86px에서 200.78px로 줄고 시작점이 왼쪽으로 2.05px 이동한다 | 쉼표와 자릿수가 굵고 분명하다 | [전](numbers-noto-serif-kr.webp) · [후](numbers-noto-sans-kr.webp) |
| 제목 → 고운바탕 | 머리 줄 이름과 인장을 감싼 칸이 128.61px에서 134.20px로 넓어진다 | 제목의 획을 가볍고 부드럽게 보이게 한다 | [전](title-song-myung.webp) · [후](title-gowun-batang.webp) |
| 붓글씨 → 나눔손글씨 붓 | 타이틀 네 글자의 칸이 422.97px에서 392.72px로 줄고 시작점이 오른쪽으로 15.13px 이동한다 | 붓으로 쓸어 올린 획을 강조한다 | [전](brush-east-sea-dokdo.webp) · [후](brush-nanum-brush-script.webp) |

## 실측 범위와 파일

Chrome 158.0.8127.88에서 굴림 막대를 허용했다. 2048×983은 DPR 1.25, 2560×1440·1920×969·1300×930·500×800은 DPR 1이다. 같은 창 크기·진행도에서 후보마다 대조군을 다시 쟀다. 수련 화면의 서랍과 도움말 내부의 스크롤 아래 요소도 포함한다. 80건 모두 대표 요소에서 Chrome이 실제 사용한 웹폰트 이름과 글리프 수를 확인했다. [다섯 크기의 좌표 차이·바뀐 글줄·정확한 바이트](measurements.json) · [1단계 기준 화면](../../../tools/ui-baseline/README.md)

본문·숫자는 CSS 굵기 500·600·700, 제목·붓글씨는 400·700을 기준으로 패키지가 제공하는 굵기를 썼다. 제목의 Noto Serif KR은 기존에 싣는 500·700으로 시험했다. 제공하는 굵기가 하나인 경우 브라우저가 기존 게임과 같은 방식으로 굵기를 처리한다. 실제 사용한 파일 굵기와 패키지 버전은 실측 JSON의 fonts에 있다. 각 Fontsource 패키지의 메타데이터와 동봉 라이선스에서 SIL Open Font License 1.1을 확인했다. 글꼴은 임시 미리보기에만 읽어 들였다. [SIL OFL 1.1 원문](https://openfontlicense.org/open-font-license-official-text/)

비교 모음은 118.5 KiB다. 전체 화면 16장, 도움말 4장, 비교 모음 1장을 합친 문서용 그림은 8,827,988바이트다. 게임이 받는 UI 이미지와 폰트의 추가 용량은 0바이트다.
