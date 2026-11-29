# 무림 문파

주인공 한 명이 수련과 비무로 삼류 무인에서 신선까지 오르고, 그 뒤에서 문파가 함께 자라는 증분형 방치형 웹게임이다. 개인 취미 프로젝트이며 스토어에 출시하지 않는다.

## 현재 상태

프로토타입, 수직 슬라이스, MVP가 통과했다. 무협편이 처음부터 끝까지 있고, 다음은 등선과 선협편(정식 버전)이다. 무협편의 여덟 경지(삼류에서 생사경까지)가 다 있고, 무공 4종과 자동 비무 위에 기연, 제자와 은자, 대리 강화, 병기, 약방과 연무장, 경맥 타통, 표국, 환골탈태, 장경각, 폐관실, 비동 탐험, 절초, 무림대회, 문파 대전, 자동 돌파와 자동 탐험, 생사현관, 천하오절이 차례로 열린다. 강호 서열 1위를 꺾으면 등선의 문이 열리고, 문 너머의 선계는 아직 만들지 않았다. 배경과 주인공, 비무 상대와 천하오절, 전각, 제자, 병기와 유물, 등선의 문이 모두 수묵 담채풍 그림이다. 화면은 목판본 서책을 본떠 다듬었다. 진행 상황은 [개발 순서](docs/roadmap.md)에 있다.

![게임 화면. 왼쪽 무대에서 흰 도포의 주인공과 상대가 구름 위의 문파를 뒤로하고 겨루고, 아래에 무공서 네 권과 경맥이 있다. 오른쪽에는 비동에서 가져온 유물의 목록이 있다](docs/images/mvp.png)

진행은 브라우저에 저장되고 다시 열면 이어진다. 자리를 비운 시간은 폐관 수련으로 셈해지고, 오래 비웠다 돌아오면 그동안 쌓인 것을 보여 준다. 맨 아래의 '저장 관리'에서 진행을 글자나 파일로 내보내고 다른 브라우저에서 가져올 수 있다. 소리는 맨 아래 줄에서 끄거나 고른다.

## 실행

Node.js 22 이상이 필요하다.

```sh
npm install
npm run dev      # 개발 서버. 터미널에 나오는 주소를 브라우저로 연다
npm test         # 코어 테스트
npm run sim      # 밸런스 봇. 해금 시점과 벽의 길이를 출력한다
npm run build    # dist/에 배포용 파일을 만든다
npm run art      # art/raw의 그림 원본을 가공해 public/assets에 넣는다
npm run sfx      # audio/raw의 효과음 원본을 가공해 public/assets/sfx에 넣는다 (ffmpeg 필요)
```

주소 뒤에 `?speed=10`을 붙이면 10배속으로 돈다. 밸런스를 빨리 볼 때 쓴다.

## 배포

`main`에 푸시하면 GitHub Actions가 테스트와 빌드를 돌리고 GitHub Pages에 올린다. 처음 한 번은 저장소의 Settings → Pages에서 Source를 "GitHub Actions"로 바꿔야 한다. 주소는 `https://codemaniaaa.github.io/murim-sect/`가 된다.

## 구조

```text
src/core/     시뮬레이션 코어. 화면과 브라우저 API를 쓰지 않는다
  balance.ts  수치 표. 수치의 원본이다
  game.ts     상태, 행동, 틱
src/stage/    무대. 배경과 주인공, 상대를 그림으로 그리고 효과를 얹는다
src/ui/       숫자, 버튼, 패널
tools/sim/    밸런스 봇
tools/art/    그림 가공 스크립트
tools/sfx/    효과음 가공 스크립트
art/raw/      그림 원본
audio/raw/    효과음 원본
public/assets/ 가공한 그림과 효과음
docs/         기획, 디자인, 기술 문서
```

## 문서

| 문서 | 내용 |
| --- | --- |
| [게임 개요](docs/overview.md) | 전제, 확정된 방향, 설계 기둥, 넣지 않는 것 |
| [핵심 루프](docs/design/core-loop.md) | 짧은 루프, 중간 루프, 긴 루프와 목표 |
| [경지 사다리](docs/design/realms.md) | 무협 8경지와 선협 9경지 |
| [해금과 자동화](docs/design/unlocks.md) | 기능이 열리는 순서와 목표 시점 |
| [밸런스](docs/design/balance.md) | 수치 출발점, 벽과 해법, 검증 방법, 프로토타입 봇 결과 |
| [개발 순서](docs/roadmap.md) | 단계별 범위와 통과 기준 |
| [결정 기록](docs/decisions.md) | 무엇을 왜 정했는지, 아직 정하지 않은 것 |

전체 목록과 문서 관리 규칙은 [docs/README.md](docs/README.md)에 있다.

## 글꼴

송명(Song Myung), 고운돋움(Gowun Dodum), East Sea Dokdo를 쓴다. 셋 다 SIL 오픈 폰트 라이선스이고 [Fontsource](https://fontsource.org) 패키지로 함께 싣는다.
