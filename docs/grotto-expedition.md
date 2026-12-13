# 비동 탐험과 비고

2026-12-13 · 1.78.0 · [문서 지도](README.md) · [참고 그림과 원화, 생성 프롬프트](design/art-guide.md#쉰여섯째-묶음-비동의-아홉-층과-비고와-탐험대)

화경 초입에 **비동**이 열린다. [책갈피](images/grotto-ready.webp)에서 제자를 200명까지 모아 첫 탐험대를 보낸다. **탐험 확대**를 누르면 등불을 든 길잡이가 일행을 이끌고 보물함으로 다가가는 모습을 볼 수 있다.

![청옥 월문에서 야명주를 얻은 직후. 그림 아래에는 은자 수입 증가 효과가 나오고 다음 층에 보낼 수 있다.](images/grotto-find.webp)

## 아홉 곳의 탐험지

| 층 | 풍경 | 필요한 제자 | 파견 시간 | 보물 |
| --- | --- | ---: | ---: | --- |
| 1층 | [청옥 월문](../public/assets/grotto-land-1.webp) | 200명 | 5분 | [야명주](../public/assets/grotto-treasure-1.webp) |
| 2층 | [연화 석굴](../public/assets/grotto-land-2.webp) | 225명 | 10분 | [옥돌 방석](../public/assets/grotto-treasure-2.webp) |
| 3층 | [향운전](../public/assets/grotto-land-3.webp) | 250명 | 20분 | [청동 향로](../public/assets/grotto-treasure-3.webp) |
| 4층 | [지하 대장간](../public/assets/grotto-land-4.webp) | 275명 | 30분 | [현철 숫돌](../public/assets/grotto-treasure-4.webp) |
| 5층 | [용골 협곡](../public/assets/grotto-land-5.webp) | 300명 | 45분 | [용골 조각](../public/assets/grotto-treasure-5.webp) |
| 6층 | [금사각](../public/assets/grotto-land-6.webp) | 325명 | 60분 | [금사 배자](../public/assets/grotto-treasure-6.webp) |
| 7층 | [바람 종루](../public/assets/grotto-land-7.webp) | 350명 | 90분 | [풍령](../public/assets/grotto-treasure-7.webp) |
| 8층 | [천년 영지림](../public/assets/grotto-land-8.webp) | 375명 | 120분 | [천년 영지](../public/assets/grotto-treasure-8.webp) |
| 심층 | [지하 영천](../public/assets/grotto-land-9.webp) | 375명 | 30분 | [영천수](../public/assets/grotto-treasure-9.webp) |

기존 [비동 규칙](design/sect.md#비동-탐험과-비고)을 따른다. 인원 조건과 시간은 [게임 수치](../src/core/balance.ts)의 `RELICS`와 `DEEP_CAVE_SECONDS`에서 가져온다. 일행 세 명은 탐험대를 대표한다. 그림 아래의 시간과 이동 거리는 `exploreLeft`를 함께 읽는다.

![용골 협곡에서 62%를 지난 탐험대](images/grotto-dragon.webp)

## 발견과 다시 보기

- 유물 획득 사건이 오면 보물함이 세 단계로 열리고 빛 속에 보물이 떠오른다. 심층에서는 물결 위에 영천수 병이 나타난다. 획득 결과는 5.2초 뒤에 사라진다. **탐험 보기**를 누르면 바로 현재 층으로 돌아온다.
- 자동 탐험은 개봉 중에도 다음 층으로 이어진다. 상단과 파견 단추는 현재 진행할 층을 가리킨다. 자리를 비운 동안 얻은 보물은 돌아왔을 때 비고에서 확인한다.
- **비고**에서 모은 보물을 누르면 발견 장면을 다시 본다. 누적 수확 기록을 읽으므로 영천수를 전부 단약으로 만들어도 다시 볼 수 있다. 파견과 보상 지급, 저장 형식은 그대로다.
- 확대할 때 파견 단추와 그림을 창으로 옮긴다. Tab과 Shift+Tab은 창 안을 순환한다. 닫기 또는 Esc로 처음 누른 단추에 돌아간다. 연출 줄이기에서는 정수 진행률에 맞춰 위치를 갱신하고 보물함은 즉시 열린 모습으로 보여 준다.

![비고에서 청동 향로 다시 보기](images/grotto-replay.webp)

| 390×844 비동 책갈피 | 390×844 심층 수확 | 320×640 글자 200% |
| --- | --- | --- |
| ![천년 영지림](images/grotto-phone.webp) | ![영천수를 길어 온 모습](images/grotto-spring.webp) | ![용골 조각을 다시 보는 모습](images/grotto-large.webp) |

## 그림과 검증

- 풍경 10장, 걸음 8장, 보물함 3장, 보물 9장으로 WebP 30장, 총 2,710,888바이트다. 비동 배경은 비동을 열 때 요청한다. 새 그림을 못 받으면 기존 층별 배경과 보상 그림을 쓴다.
- 원화에서 비동 그림만 뽑을 때는 `npx tsx tools/art/landscapes.ts --grotto-only`와 `npx tsx tools/art/process.ts --grotto-only`를 실행한다. 전체 그림을 만들 때는 `npm run art`에 포함된다.
- [탐험과 발견 상태](../src/stage/grotto.ts), [책갈피와 비고](../src/ui/grotto.ts), [공통 확대 창](../src/ui/scene-window.ts), [단위 검사](../src/stage/grotto.test.ts), [브라우저 검사](../tools/browser-smoke.mjs)에서 확인할 수 있다.
- `npm run typecheck`, `npm test` 91개 파일 1,057건, `npm run build`, `npm run test:browser -- --with-title`, `npm run test:release`를 통과했다. 모바일 표지를 다섯 번 측정했고 입문 전에 비동 배경을 받지 않았다.
- 별도 Chrome 검사에서 배경과 보물 파일을 차단하고 대체 그림, 자동 파견, 연출 줄이기, 비고에서의 초점 복귀를 확인했다. 화면 예시는 검사용 진행 상태다. 휴대폰 크기는 Chrome으로 재현했으며 실기기의 발열이나 프레임 속도는 측정하지 않았다.
