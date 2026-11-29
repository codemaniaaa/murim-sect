# 문서 지도

《무림 문파》의 기획, 디자인, 기술 문서다. 코드와 같은 저장소에서 함께 고친다.

## 읽는 순서

처음이면 [게임 개요](overview.md), [핵심 루프](design/core-loop.md), [개발 순서](roadmap.md) 순으로 읽는다. 나머지는 해당 기능을 만들 때 찾아 읽는다.

## 목록

| 문서 | 내용 | 상태 |
| --- | --- | --- |
| [overview.md](overview.md) | 전제, 확정된 방향, 설계 기둥, 넣지 않는 것 | 확정 |
| [decisions.md](decisions.md) | 결정 기록과 아직 정하지 않은 것 | 계속 추가 |
| [roadmap.md](roadmap.md) | 개발 단계, 통과 기준, 프로토타입 범위 | 확정 |
| [risks.md](risks.md) | 위험 요소와 대응 | 초안 |
| [glossary.md](glossary.md) | 용어 풀이와 코드 식별자 제안 | 초안 |
| [design/core-loop.md](design/core-loop.md) | 핵심 루프와 단기, 중기, 장기 목표 | 확정 |
| [design/economy.md](design/economy.md) | 재화, 생산과 소비 식, 업그레이드 | 초안 |
| [design/combat.md](design/combat.md) | 비무, 강호 서열, 능동 요소, 도전 | 초안 |
| [design/realms.md](design/realms.md) | 경지 사다리와 돌파 | 초안 |
| [design/unlocks.md](design/unlocks.md) | 해금 사다리, 자동화, 해금 주기 | 초안 |
| [design/sect.md](design/sect.md) | 문파: 제자와 전각 | 초안 |
| [design/prestige.md](design/prestige.md) | 환생: 환골탈태, 등선, 천겁 | 초안 |
| [design/offline.md](design/offline.md) | 오프라인 성장: 폐관 수련 | 초안 |
| [design/immortal.md](design/immortal.md) | 선협편. 등선한 뒤의 규칙과 만드는 순서 | 초안 |
| [design/balance.md](design/balance.md) | 수치 출발점, 벽과 해법, 검증 | 초안 |
| [design/player-journey.md](design/player-journey.md) | 시점별 플레이 경험 | 초안 |
| [design/ui.md](design/ui.md) | 화면 구성과 목업 | 초안 |
| [design/art.md](design/art.md) | 그림체, 연출, 리소스 목록 | 초안 |
| [design/art-guide.md](design/art-guide.md) | 그림 제작 안내. 규격, 프롬프트, 올리는 곳 | 초안 |
| [design/sound-guide.md](design/sound-guide.md) | 효과음 제작 안내. 소리 열한 가지, 프롬프트, 올리는 곳 | 초안 |
| [tech/architecture.md](tech/architecture.md) | 기술 선택과 구조 원칙 | 초안 |
| [reference/research.md](reference/research.md) | 기존 게임 조사와 출처 | 참고 |
| [reference/design-principles.md](reference/design-principles.md) | 조사에서 뽑은 설계 원리와 기본 수식 | 참고 |
| [reference/concepts.md](reference/concepts.md) | 검토한 콘셉트 16개 | 참고 |

상태의 뜻은 다음과 같다.

- **확정**: 방향이 정해졌다. 바꾸려면 [결정 기록](decisions.md)에 이유를 남긴다.
- **초안**: 구조는 정해졌고 수치와 세부는 출발점이다. 만들면서 고친다.
- **참고**: 기획 시점의 조사 자료다. 고치지 않는다.

## 문서 관리 규칙 (제안)

아래는 코드와 문서를 같이 굴리기 위해 제안하는 규칙이다. 맞지 않으면 바꿔 쓴다.

1. **기능을 만들거나 바꾸는 커밋에 해당 문서 수정을 함께 넣는다.** 문서와 코드가 어긋나면 코드가 맞는 것으로 보고 문서를 고친다.
2. **수치의 원본은 하나만 둔다.** 코드에 들어간 수치는 `src/core/balance.ts`가 원본이다. [밸런스 문서](design/balance.md)에는 의도와 목표 범위, 아직 만들지 않은 범위의 출발점을 적는다.
3. **방향이 바뀌면 결정 기록에 한 줄을 더한다.** 무엇을 왜 바꿨는지, 버린 대안이 무엇인지 적는다.
4. **정하지 않은 것은 정하지 않았다고 적는다.** [결정 기록의 미정 목록](decisions.md#아직-정하지-않은-것)에 모으고, 정해지면 옮긴다.
5. **용어는 [용어집](glossary.md)의 표기를 따른다.** 새 용어가 생기면 용어집에 먼저 더한다.
