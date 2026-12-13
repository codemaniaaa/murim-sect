# 무림 문파: 작업 안내

Claude가 이 저장소에서 일할 때 읽는 파일이다. 규칙의 까닭과 지난 결정은 `docs/decisions.md`에 있다.

## 무엇을 만드는가

- 혼자 하는 증분형 방치형 웹게임이다. 브라우저에서 돌고 글은 한국어다.
- 개인 취미 프로젝트다. 스토어에 내지 않고, 일정이 없고, 시장성과 독창성은 따지지 않는다. AI로 만든 그림과 소리를 자유롭게 쓴다.
- 단순한 자동 루프 위에 기능이 하나씩 열리는 전형적인 방치형이다. 퍼즐, 자원 분배, 덱 짜기처럼 복잡한 구조는 넣지 않는다.
- 프로토타입부터 완성도 다듬기까지 모두 통과했다. 남은 단계는 확장이고 정해진 일은 없다. 지금의 상태는 `docs/roadmap.md`의 '현재 위치'에 있다.
- 사용자에게는 따로 말이 없으면 한국어로 답한다.

## 일하는 순서

1. `main`에서 작업 브랜치를 만든다. `main`에 바로 올리지 않는다.
2. 고치고, 아래의 전체 검사를 돌린다.
3. 스스로 정한 것이 있으면 `docs/decisions.md`에 줄을 더한다. 관련 설계 문서와 `docs/roadmap.md`도 함께 고친다.
4. 커밋하고 PR을 연다. **병합은 사용자가 한다.** 올린 커밋을 고쳐 쓰거나 강제로 밀지 않는다.
5. `main`에 합쳐지면 GitHub Pages에 저절로 배포된다(https://codemaniaaa.github.io/murim-sect/).

- 사용자가 PR을 아직 합치지 않았는데 이어지는 일(받은 그림을 넣는 것 같은)이 생기면 같은 PR에 잇는다. 이미 합쳤으면 새 브랜치를 만든다.
- 규칙이나 수치를 바꾸는 일은 먼저 사용자에게 묻는다. 화면과 연출, 결함은 정해서 하고 무엇을 정했는지 알린다.
- 없는 문제를 만들어 고치지 않는다. 점검을 청하면 재현하거나 잰 것만 적는다.

## 명령

```bash
npm run dev        # 개발 서버
npm run typecheck  # 형 검사
npm test           # 시험 (Vitest)
npm run build      # 형 검사 뒤 dist에 빌드
npm run preview    # 빌드한 것을 띄운다
npm run sim        # 밸런스 봇 (HOURS=60은 무협편만, BOTS=2는 두 봇만)
npm run art        # art/raw의 그림을 가공해 public/assets에 넣는다
npm run sfx        # audio/raw의 소리를 가공한다 (ffmpeg가 있어야 한다)
npm run brand      # 아이콘과 공유 그림
```

커밋하기 전의 전체 검사:

```bash
rm -rf node_modules dist && npm ci && npm run typecheck && npm test && npm run build
```

CI(`.github/workflows/ci.yml`)가 PR마다 시험과 빌드를 돌린다.

## 폴더

```text
src/core/     규칙. 화면 없이 도는 결정적 코어 (0.1초 고정 틱). 수치는 balance.ts에 모은다
src/ui/       DOM 화면. 틀과 책갈피, 타이틀, 설정창, 길잡이, 끝맺음
src/stage/    Canvas 2D 무대. 배경, 주인공, 상대, 연출
src/*.ts      소리(sound, ambience, music), 저장(storage, owner), 시작(main)
tools/        봇(sim), 그림·소리 가공(art, sfx), 아이콘(brand)
art/raw/      받은 그림 원본. 고치지 않는다
audio/raw/    받은 소리 원본. 고치지 않는다
public/assets/ 가공한 그림과 소리. 스크립트가 만든다
docs/         기획·디자인·기술 문서. 이 문서들이 원본이다
```

## 코드의 규칙

- **코어는 화면을 모른다.** `src/core/`에서 DOM, 시간(`Date`), 난수를 쓰지 않는다. 같은 입력이면 결과가 같다. 화면은 코어가 내는 사건(`GameEvent`)을 받아 그린다.
- **수치는 `src/core/balance.ts`에만 둔다.** 수치를 바꾸면 `npm run sim`으로 막히는 벽이 없는지 본다. 봇으로 잰 값은 설계 문서에 적는다.
- **저장을 버리지 않는다.** 새 값이 생기기만 하면 저장의 버전을 올리지 않는다. 뜻이 바뀌면 버전을 올리고 옮겨 읽는다(`src/core/save.ts`).
- **길이는 rem으로 적는다.** 화면 배율이 뿌리의 글자 크기 하나로 정해진다(`src/ui/scale.ts`).
- 화면에서 떼어 낼 수 있는 셈은 순수 함수로 떼어 시험을 붙인다(`placeNote`, `foeLook`, `autoScale`처럼). 시험은 같은 폴더에 `*.test.ts`로 둔다.
- 주석과 시험의 이름은 한국어로 적고, 무엇을 하는지보다 왜 그렇게 하는지를 적는다.
- 큰 수 라이브러리와 PixiJS를 쓰지 않는다. 의존성을 새로 들이기 전에 묻는다.
- 큰 그림은 쓸 때 받는다(배경, 상대, 큰 순간의 그림, 음악).

## 문서의 규칙

- `docs/decisions.md`의 표에 날짜, 결정, 까닭, 버린 대안을 한 줄로 더한다. 뒤에 바뀐 줄은 지우지 않고 결정 칸 끝에 `*(뒤에 바뀜: …)*`을 단다.
- 정하지 않은 것은 `docs/decisions.md`의 '해 보고 정할 것' 한곳에만 적는다.
- 기획 때의 수치는 '기획의 출발점'으로 남기고 봇으로 잰 값을 곁에 적는다.
- 문장은 '~다'로 끝맺고 짧게 쓴다. 문서 사이의 링크는 올리기 전에 깨진 것이 없는지 본다.
- 문서 목록은 `docs/README.md`에 있다. 화면 그림(`docs/images/`)은 화면이 눈에 띄게 달라지면 다시 찍는다.

## 그림과 소리

사용자가 ChatGPT(그림)와 ElevenLabs(소리)로 만들어 건넨다.

1. 프롬프트를 `docs/design/art-guide.md`나 `sound-guide.md`에 다음 묶음으로 적는다. 파일 이름, 첨부할 기준 그림, 받은 뒤 볼 것, 잘 안 나올 때 더할 문장을 함께 적는다.
2. 받은 원본을 `art/raw/`나 `audio/raw/`에 그대로 둔다. 새 그림 원본은 Git에서 제외한다. [원화 보관과 복원](docs/tech/art-archive.md)에 따라 새 이름을 쓰고, 버전이 정해지면 `npm run art:archive -- status`로 검토한 뒤 `npm run art:archive -- pack`으로 묶는다. JSON 목록을 게임용 그림과 함께 남기고 ZIP은 별도 백업한다. GitHub Releases 게시는 사용자가 공개를 요청했을 때만 한다.
3. 가공 스크립트(`tools/art/process.ts`, `tools/sfx/*.ts`)에 더하고 `npm run art`나 `npm run sfx`를 돌린다.
4. 받은 결과와 맞춘 것을 같은 묶음의 '결과'에 적는다.

- 인물은 오른쪽을 보고, 배경은 투명하다. 여러 장을 한 장에 모아 받으면 스크립트가 덩어리별로 자른다. 서로 붙어 나오면 `join`과 `cell`을 줄인다.
- 인물 그림에는 인물만 넣는다. 기운, 검기, 먹물 같은 효과는 흰 바탕의 먹 한 가지로 따로 받아 코드가 물들이고 움직인다(`docs/tech/architecture.md`의 원칙 8).
- 소리는 Claude가 듣지 못한다. 크기는 재서 맞추고(LUFS, A 가중 세기), 듣고 판단할 것은 사용자에게 묻는다.

## 화면을 확인할 때

- 사용자는 QHD(2560×1440) 모니터에서 윈도우 배율 125%, 크롬 100%로 본다. 창 안쪽이 **2048×983**(실제 픽셀 2560×1229)이고 자동 배율은 1.1, 무대는 1.46배로 커진다. **이 크기에서 꼭 본다.** Playwright에서는 `viewport: { width: 2048, height: 983 }, deviceScaleFactor: 1.25`로 맞춘다. 헤드리스 Playwright는 굴리는 막대를 숨기므로(`--hide-scrollbars`), 막대가 보이는지나 자리를 먹는지 볼 때는 `ignoreDefaultArgs: ['--hide-scrollbars']`로 띄운다. 사용자의 크롬에는 막대가 보인다. 사용자가 개발자 도구를 분리해 `innerWidth`로 잰 값이다(전에 적혀 있던 2541×1227은 틀렸다).
- 2560×1440(배율 100%의 전체 화면), 1300×930(배율 1), 1920×969, 좁은 화면(500)도 함께 본다. 창이 넓으면 화면 틀이 한가운데에 놓여 좁은 창에서 안 보이던 것이 어긋난다.
- 주소 뒤에 붙이는 것: `?notitle`(타이틀 건너뛰기), `?speed=10`(배속), `?ending`(끝맺음 미리 보기), `?moment=rebirth|summit|ascend|kalpa`(큰 순간의 그림).
- 개발자 도구에서 `window.murim.state`와 `window.murim.G`로 상태를 보고 바꾼다. `window.murim.seclude(초)`는 그만큼 자리를 비운 것으로 셈한다.
- 길잡이는 갓 시작한 진행에서만 뜬다. 다른 것을 볼 때는 localStorage의 `murim-sect-guide`를 `done`으로 둔다.

## 판의 번호

`package.json`의 `version`이다. 새 내용이나 그림·소리가 들어가면 가운데 자리를, 고치기만 했으면 끝자리를 올리고 `docs/decisions.md`에 한 줄 적는다. 문서만 바꾼 PR은 올리지 않는다.
