# 문서 지도

《무림 문파》의 기획, 디자인, 기술 문서다. 코드와 같은 저장소에서 함께 고친다.

## 읽는 순서

처음이면 [게임 개요](overview.md), [핵심 루프](design/core-loop.md), [개발 순서](roadmap.md) 순으로 읽는다. 나머지는 해당 기능을 만들 때 찾아 읽는다.

## 목록

| 문서 | 내용 | 상태 |
| --- | --- | --- |
| [overview.md](overview.md) | 전제, 확정된 방향, 설계 기둥, 넣지 않는 것 | 확정 |
| [decisions.md](decisions.md) | 결정 기록과, 해 보고 정할 것 | 계속 추가 |
| [roadmap.md](roadmap.md) | 개발 단계와 통과 기준, 단계마다 만든 것 | 계속 추가 |
| [text-review.md](text-review.md) | 플레이어 문구 82건의 검수 결과와 화면 길이, 2차 검수(줄이 넘어가는 자리) | 기록 |
| [code-review.md](code-review.md) | 1.40.10 전체 리뷰와 후속 수정 검증 | 기록 |
| [audit-report.md](audit-report.md) | 1.51.3 정밀 감사 보고서(안정성·밸런스·시각·접근성) | 기록 |
| [action-plan.md](action-plan.md) | 정밀 감사 후속 조치 계획과 Track A/B 처리 상태 | 기록 |
| [visual-upgrade-plan.md](visual-upgrade-plan.md) | 화면과 연출의 다음 단계(Track B+) 기획. 네 축 스물여덟 항목과 워커 셋의 파일 소유권, 1·2차(1.52.0~1.53.0)의 처리 상태 | 기록 |
| [risks.md](risks.md) | 위험 요소와 대응, 지금의 모습 | 확정 |
| [glossary.md](glossary.md) | 용어 풀이와 코드의 식별자 | 확정 |
| [design/core-loop.md](design/core-loop.md) | 핵심 루프와 단기, 중기, 장기 목표 | 확정 |
| [design/economy.md](design/economy.md) | 재화, 생산과 소비 식, 업그레이드 | 확정 |
| [design/combat.md](design/combat.md) | 비무, 강호 서열, 능동 요소, 도전 | 확정 |
| [design/realms.md](design/realms.md) | 경지 사다리와 돌파 | 확정 |
| [design/unlocks.md](design/unlocks.md) | 해금 사다리, 자동화, 해금 주기 | 확정 |
| [design/sect.md](design/sect.md) | 문파: 제자와 전각, 장경각, 비동, 문파 대전 | 확정 |
| [design/prestige.md](design/prestige.md) | 환생: 환골탈태, 등선, 천겁 | 확정 |
| [design/offline.md](design/offline.md) | 오프라인 성장: 폐관 수련 | 확정 |
| [design/immortal.md](design/immortal.md) | 선협편. 등선한 뒤의 규칙과 수치, 봇 결과 | 확정 |
| [design/balance.md](design/balance.md) | 기획의 출발점, 만들면서 맞춘 수치, 봇 결과 | 확정 |
| [design/player-journey.md](design/player-journey.md) | 시점별 플레이 경험과 봇으로 잰 시점 | 확정 |
| [design/ui.md](design/ui.md) | 화면 구성, 타이틀 화면, 설정창, 길잡이 | 계속 추가 |
| [design/art.md](design/art.md) | 그림체, 연출, 들어간 리소스 | 확정 |
| [design/art-guide.md](design/art-guide.md) | 그림 제작 안내. 규격, 묶음마다의 프롬프트와 받은 결과 | 기록 |
| [design/sound-guide.md](design/sound-guide.md) | 효과음 제작 안내. 소리 열다섯 가지, 프롬프트, 올리는 곳. 배경 소리(환경음 넷, 음악 넷)의 프롬프트와 받은 결과 | 기록 |
| [tech/architecture.md](tech/architecture.md) | 기술 선택과 구조 원칙, 저장 | 확정 |
| [reference/research.md](reference/research.md) | 기존 게임 조사와 출처 | 참고 |
| [reference/design-principles.md](reference/design-principles.md) | 조사에서 뽑은 설계 원리와 기본 수식 | 참고 |
| [reference/concepts.md](reference/concepts.md) | 검토한 콘셉트 16개 | 참고 |

상태의 뜻은 다음과 같다.

- **확정**: 만든 것과 맞춰 두었다. 바꾸려면 [결정 기록](decisions.md)에 이유를 남긴다.
- **계속 추가**: 일이 나아갈 때마다 줄이 는다.
- **기록**: 그림과 소리를 받을 때 쓴 안내와 그 결과다. 새로 받을 때만 고친다.
- **참고**: 기획 시점의 조사 자료다. 고치지 않는다.

정식 버전이 통과한 뒤(2026-11-30)에 문서를 한 번 훑어 만든 것과 맞췄다. 그 전에는 설계 문서 대부분이 '초안'이었다.

## 문서 관리 규칙

코드와 문서를 같이 굴리려고 처음부터 따른 규칙이다.

1. **기능을 만들거나 바꾸는 커밋에 해당 문서 수정을 함께 넣는다.** 문서와 코드가 어긋나면 코드가 맞는 것으로 보고 문서를 고친다.
2. **수치의 원본은 하나만 둔다.** 수치는 `src/core/balance.ts`가 원본이다. [밸런스 문서](design/balance.md)와 [선협편](design/immortal.md)에는 그 수치를 정한 까닭과 봇 결과를 적는다.
3. **방향이 바뀌면 결정 기록에 한 줄을 더한다.** 무엇을 왜 바꿨는지, 버린 대안이 무엇인지 적는다.
4. **정하지 않은 것은 한곳에 모은다.** [결정 기록의 목록](decisions.md#해-보고-정할-것)에만 적는다. 다른 문서에는 따로 두지 않는다. 정해지면 결정 기록의 표로 옮긴다.
5. **용어는 [용어집](glossary.md)의 표기를 따른다.** 새 용어가 생기면 용어집에 먼저 더한다.
