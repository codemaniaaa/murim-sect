# 개발과 배포

[게임 소개](../../README.md) · [기술 구조](architecture.md) · [문서 지도](../README.md)

## 로컬 실행

코드 수정과 테스트에는 [필요한 폴더만 받는 방법](asset-size.md#개발용-파일만-받기)을 쓸 수 있다. GitHub Actions와 같은 Node.js 22.x(22.12 이상)와 npm을 기준으로 한다. 저장소 루트에서 실행한다.

```sh
npm ci
npm run dev
```

터미널의 주소를 브라우저로 연다.

## 수련 배속

1.107.0부터 공개판에서도 주소 끝에 `?speed=10`을 붙이면 수련이 10배속으로 진행된다. 배속은 0.1~200배 범위로 제한한다. 값을 생략하거나 0, 음수, 잘못된 값을 넣으면 기본 1배속으로 시작한다.

배속으로 진행한 내용도 같은 브라우저에 자동 저장된다. 기존 기록을 보존하며 시험하려면 별도 브라우저 프로필에서 연다. 주소에서 `?speed=10`을 지우고 다시 열면 같은 진행을 1배속으로 이어 간다. 게임을 닫아 둔 시간과 절전 뒤의 폐관 수련은 실제 경과 시간으로 정산한다.

## 개발 서버와 검사 전용 빌드의 추가 옵션

| 옵션 | 동작 |
| --- | --- |
| `?notitle` | 표지 건너뛰기 |
| `?ending` | 끝맺음 미리 보기 |
| `?moment=summit` | 천하제일 연출 미리 보기 |

## 검사

브라우저 검사는 Chrome을 임시 프로필로 실행한다. 설치 위치가 기본값과 다르면 환경 변수 `CHROME_BIN`에 실행 파일 경로를 지정한다.

| 명령 | 확인할 내용 |
| --- | --- |
| `npm run typecheck` | TypeScript 형 검사 |
| `npm test` | Vitest 단위 테스트 |
| `npm run build` | 형 검사 후 공개용 파일을 `dist/`에 생성 |
| `npm run preview` | 방금 빌드한 공개판을 로컬에서 실행 |
| `npm run test:browser` | 검사 전용 빌드에서 입문부터 결말까지 확인. 표지 전송량도 재려면 뒤에 `-- --with-title` 추가 |
| `npm run test:release` | 공개 빌드에서 화면 회전, 터치, 저장 이전과 복구 확인 |
| `npm run test:soak` | 공개 빌드에서 30분 동안 자동 비무, 저장과 재접속 확인 |
| `npm run test:rollback -- path/to/old-dist` | 이전 공개판과 현재 공개판에서 같은 출처의 저장 데이터 확인 |

`preview`, `test:release`, `test:soak`, `test:rollback`을 실행하기 전에 `npm run build`로 공개판을 갱신한다. [저장 복구와 공개 전 검사](../release-readiness.md)에 시나리오를 정리했다.

## 진행 속도 비교

- `npm run sim`으로 해금 시점과 성장이 더뎌지는 구간을 확인한다. 환경 변수 `BOTS=2`, `HOURS=60`을 지정하면 두 봇으로 60시간까지 진행한다.
- `npm run sim -- --visits`로 접속 일정 세 가지와 비동 파견 생략·재개를 비교한다.
- `npm run --silent sim -- --pacing`으로 첫 주 돌파와 복귀 안내, 일정별 결말을 비교한다. `--details`를 덧붙이면 매 접속을 기록하고 `--together`를 덧붙이면 지난 생의 경지까지 연속 돌파한다.

## 파일 위치

| 위치 | 용도 |
| --- | --- |
| [src/core](../../src/core) | 수치 표 `balance.ts`, 진행 상태와 행동 `game.ts` |
| [src/stage](../../src/stage) · [src/ui](../../src/ui) | 무대와 효과, 책갈피와 설정 등 화면 구성 |
| [src](../../src) | 시작, 저장 및 여러 탭 사이의 진행 관리, 소리 |
| [tools/sim](../../tools/sim) | 밸런스와 접속 일정 비교 |
| [public/assets](../../public/assets) | 게임에서 사용하는 그림과 소리 |
| [CLAUDE.md](../../CLAUDE.md) | 저장소의 작업 절차와 검증 기준 |

## 그림과 소리 제작

게임 실행에 쓰는 가공본은 이미 저장소에 있다. 그림을 다시 만들 때는 [원화 복원 절차](art-archive.md#다시-제작할-때)를 먼저 확인한다. 제작 명령을 실행하면 가공본이 갱신된다.

| 명령 | 입력과 결과 |
| --- | --- |
| `npm run art` | [그림 원본](../../art/raw)에서 게임용 그림 생성. [제작 안내](../design/art-guide.md) |
| `npm run brand` | 원화와 글꼴로 아이콘 및 공유용 표지 생성 |
| `npm run sfx` | [소리 원본](../../audio/raw)에서 효과음, 환경음, 음악 생성. ffmpeg 필요. [제작 안내](../design/sound-guide.md) |

게임의 본문은 Noto Serif KR, 큰 글씨는 Song Myung, 붓글씨는 East Sea Dokdo를 쓴다. 모두 SIL 오픈 폰트 라이선스이며 [Fontsource](https://fontsource.org) 패키지로 함께 배포한다.

## 배포

[PR 검사](../../.github/workflows/ci.yml)와 [배포 작업](../../.github/workflows/deploy.yml)은 루트 파일과 `src`, `public`, `tools`만 내려받는다. PR 검사에서는 원화 보관 도구와 목록도 검사한다. 두 작업 모두 단위 테스트, 빌드, 검사 전용·공개용 브라우저 테스트를 실행한다.

`main`에 병합하면 검사를 통과한 `dist/`만 [GitHub Pages](https://codemaniaaa.github.io/murim-sect/)에 올린다. 복구 시험용 공개 빌드는 커밋별로 30일간 보관한다. 새 저장소에 배포를 설정할 때는 **Settings → Pages → Source**에서 **GitHub Actions**를 선택한다.
