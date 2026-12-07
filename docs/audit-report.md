# 무림 문파 (`murim-sect`) 1단계 종합 코드리뷰 및 현황 진단 보고서

- **진단 기준 버전**: `murim-sect@1.51.3` (브랜치 `qa/swarm-audit`, 2026-12-07 기준)
- **제약 준수**: 기존 소스 코드(`src/`, `tests/`, `tools/` 등) 무수정. 본 보고서(`docs/audit-report.md`)만 생성.
- **검증 환경 요약**:
  - `npm run typecheck` (`tsc --noEmit`): **통과** (종료 코드 0, 오류 0건)
  - `npm test` (`vitest run`, Vitest 5.1.2): **64개 테스트 파일 / 595개 테스트 전부 통과** (2.10s)
  - `BOTS=2 HOURS=60 npm run sim`: **통과** (능동/느긋한 2봇 60시간 + 보조 300시간 완주 확인)
  - 실브라우저(`/browser`, `http://localhost:5173/`): **통과** (콘솔 에러 0건, 미처리 예외 0건, HTTP 4xx/5xx 0건; 타이틀·하계/선계 8개 책갈피·설정·내보내기/가져오기·500px 모바일 검증 완료)
  - 코드 교차 검증(`verifier`): **완료** (초안 내 모든 파일 경로·심볼명·라인 번호·로직 근거 전수 대조 및 오탐/과장 제거 반영)

---

## 1. 심각도별 종합 요약

| 심각도 | 건수 | 핵심 요약 |
| --- | :---: | --- |
| **치명 (Critical)** | 2 | ① `deserialize`/`repair`의 음수·비정수·범위 초과·대형 루프 입력 미검증(크래시·브라우저 프리징), ② 연속 경지 번호(`IMMORTAL_STAGE = STAGE_COUNT`) + 하드코딩 상한으로 확장 시 기존 세이브 오프셋 붕괴 및 조기 엔딩 위험 |
| **높음 (High)** | 10 | 저장소 부분 장애 미격리·IDB `onclose` 미처리, 시계 역전 시 오프라인 손실·백업 지연, 폐관↔실시간 계산 괴리 및 `autoKalpa` 경지 역행 표기, `autoKalpaStep`/`autoTour`의 보스 비무 무단 중단, 등선 시 업적 3종·화첩 100% 영구 불가 및 `forms-master` 집계 결함, 순차 카운터 확장 취약성·마이그레이션 부재, 3대 모놀리스(60.4%)·확장 결합도, 매 프레임 레이아웃 스래싱, AudioContext `resume` 누락·BGM 실패 스킵, `Ending` 모달 포커스 트랩 누락·소형 텍스트/모바일 차트 판독성 저하 |
| **보통 (Medium)** | 13 | `seclude()` 상한 부재·`affordable*` `Infinity`/`NaN` 전파, 멀티탭 잠금 우회 구간, 저장 실패 무알림·`replaceState` 잔여 상태, 가져오기 크기 무제한·파일 오류 미처리, 부팅 60초 미만 유실·`keptAway` 누락, `formatDuration(Infinity)`/`formatNumber(NaN)` 오표기, Canvas 그라데이션 재할당·캐시 미정리, `pointermove`/배너 타이머 누수, `innerHTML` 교체 포커스 소실·SVG 재파싱, `Ambience`/`Music` 리소스 정리, `--ui-scale` 오버레이·`@media` 충돌 및 레이아웃/접근성, `format.ts` 전역 상태·`localStorage` 분산, 등선 직후 연기 공백·생사경 정체 밸런스 |
| **개선 제안 (Suggestion)** | 3 | 소규모 전환·제어 일관성 개선(`rebirth` 절초 쿨다운, 절초 즉사 반격, `setAuto*` 가드, `yieldToOther` 인터벌 정리), `ascend()` 마지막 생 `lifeQi` 반영 검토 및 `foeRank` 방어, `tools/sim/run.ts` 지표 왜곡 수정 및 설계 문서 구 수치 최신화 |

---

## 2. 치명 (Critical)

### C-1. `deserialize`/`repair`의 음수·비정수·범위 초과·대형 루프 입력 미검증 → 크래시 및 브라우저 프리징
- **영역**: 세이브 역직렬화 · 입력 안정성
- **위치**:
  - `src/core/save.ts:66-82` (`repair`), `85-151` (`deserialize`)
  - `src/core/game.ts:495-528` (`stageName`, `breakRequirement`), `772-817` (`foeKind`, `foeStage`, `foeStats`), `1693` (`nextArtifact`), `1884` (`nextBranch`), `2212-2230` (`fillAnnals`), `2240` (`nextManual`), `2384` (`nextRival`)
  - `src/ui/ui.ts:2094, 2098-2107` (`save-pick` 파일 가져오기, `saveText` `input` 핸들러)
- **근거 및 시나리오**:
  - `repair()`(`save.ts:66-82`)는 숫자 필드에 `Number.isFinite`만 검사하고 `weapon`·`codexClaimed`(`145행`)를 제외한 대부분의 정수·인덱스·카운터의 하한(`>= 0`), 상한, 정수 여부를 검증하지 않는다.
  - **즉시 프리징(DoS)**: 가져온 JSON에 `peak: 1e9`가 있으면 `deserialize()` → `fillAnnals()`(`game.ts:2219, 2225`)가 약 `3.3e8`회(`÷ SUBSTAGE 3`) 루프를 돌며 객체 키를 생성하고, `ascended: true` + `seals: 1e9`(`2228행`)는 `1e9`회 루프를 돌아 브라우저 탭이 즉시 멈춘다. `saveText` `input` 리스너(`ui.ts:2098`)와 파일 가져오기(`ui.ts:2094`)가 동기 실행하므로 확인 카드 표시 전 프리징된다.
  - **즉시 런타임 크래시**: `rank: -5`·`1.5`, `duel.foe: -1`·`1.5` 입력 시 `foeKind()`(`-1 % 3 = -1` → `undefined`)·`referenceStats()`(`REFERENCE_LEVELS[-1]`)에서 `TypeError`가 발생한다. `manuals: -1`·`artifacts: -1`도 `nextManual()`·`nextArtifact()`가 `undefined`를 반환해 `next !== null`을 통과한 뒤 `.cost`/`.work` 접근에서 크래시한다(`rivals: -1`·`branches: -1`은 영구 정체).
  - **음수·오버플로우·상태 모순**: `bone: -100`으로 `qiRate < 0`이 누적돼 `pastQi < 0`이 되면 `Math.sqrt`에서 `NaN`이 전파된다. `stage >= 1048`이면 `realmMult(stage) = Infinity`가 되어 다음 저장 시 `qi: null`로 직렬화되고 재접속 시 저장 손상 판정을 받는다(`stage: 1000`은 `≈ 6.4e293`). `ascended: true` + `stage: 0` 등 교차 필드 모순 및 `runs[].stage` 범위도 미검증 상태다.
- **권장 개선 방향**: `repair()`에 필드별 스키마 제약(음수 금지 `>= 0`, `mentalArt >= 1`, `stage`/`peak`/`rank`/`meridians`/`manuals`/`relics`/`rivals`/`artifacts`/`branches`/`seals` 정수화 및 테이블 길이 기준 클램핑, `ascended`↔`stage`/`rank` 정합성 보정, `duel.foe`/`repeat`/`tour` 범위 검증) 추가.

### C-2. 연속 단계 번호(`IMMORTAL_STAGE = STAGE_COUNT`) + 하드코딩 상한으로 경지 확장 시 기존 세이브 오프셋 붕괴 및 조기 엔딩 위험
- **영역**: 세이브 호환성 · 확장 아키텍처
- **위치**:
  - `src/core/balance.ts:85-89` (`STAGE_COUNT`), `276` (`FOE_COUNT`), `579-618` (`IMMORTAL_STAGE`, `IMMORTAL_STAGE_END`, `IMMORTAL_FOE`, `IMMORTAL_RANK_BOTTOM`)
  - `src/core/game.ts:486-528, 820-861, 2101-2106` (`trueSummitStep`), `2212-2230`
  - `src/core/codex.ts:46-63`
- **근거 및 시나리오**:
  - `IMMORTAL_STAGE = STAGE_COUNT`(24)와 `IMMORTAL_FOE = FOE_COUNT`(100)가 무협편 배열 길이에 직결되어 있어, 무협편 경지나 상대를 1개만 추가해도 기존 등선 유저의 `stage`·`peak`·`rank`·`runs[].stage`·`annals['realm-8'..]` 전체가 한 경지씩 밀린다(`stage: 24` 연기 초입 선인이 `immortalStage(24) === false`가 되어 무협편 경지로 추락).
  - `docs/roadmap.md:273` 계획대로 진선 이후 새 선계 경지를 추가할 때 `IMMORTAL_STAGE_END = IMMORTAL_STAGE + 26`(`balance.ts:583`)과 `IMMORTAL_RANK_BOTTOM = 108`(`617행`)이 하드코딩되어 있다. `IMMORTAL_STAGE_END`를 늘렸는데 `IMMORTAL_BREAK_QI_STEPS`나 `IMMORTAL_RANK_BOTTOM`을 함께 갱신하지 않으면 돌파 요구량(`req.qi`)에 `NaN`이 생기거나 서열이 `0위, -1위`로 내려가고, 반대로 `trueSummitStep`(`game.ts:2102`)이 `IMMORTAL_RANK_BOTTOM`에 묶여 있어 새 경지 도달 전 엔딩이 조기 발동한다.
- **권장 개선 방향**: 확장 착수 전(`SAVE_VERSION = 4` 마이그레이션) `IMMORTAL_STAGE`/`IMMORTAL_FOE`를 고정 오프셋 또는 세계 분리 스키마(`{ world, stage }`)로 전환하고, `IMMORTAL_STAGE_END`와 `IMMORTAL_RANK_BOTTOM` 및 `trueSummitStep`을 배열 길이에서 자동 파생.

---

## 3. 높음 (High)

### H-1. `storage.ts:load()`의 저장소 오류 미격리 및 `dbPromise` 비정상 종료(`onclose`) 미처리
- **영역**: 브라우저 저장 안정성
- **위치**: `src/storage.ts:31-56` (`dbPromise`, `db`), `68-75` (`localGet`), `98-114` (`load`), `117-138` (`writeDb`)
- **근거 및 시나리오**:
  1. `db()`(`48-52행`)는 `SecurityError`만 `null`로 폴백하고 `InvalidStateError`·`UnknownError`·`VersionError`·`onblocked`는 reject한다. `load()`(`100-103행`)가 `localGet`과 `await dbGet`을 단일 `try` 블록에서 직렬 실행하므로, IndexedDB 장애 시 **멀쩡한 `localStorage` 세이브가 있어도** `{ problem: 'read' }` 오류 화면(`main.ts:85-98`)에 갇힌다(`loadBefore()` `173-177행`이 백엔드별 독립 `try/catch`를 쓰는 것과 대비됨).
  2. `dbPromise`는 `handle.onversionchange`(`45행`)와 열기 실패 `catch`(`54행`)에서만 초기화되고 `handle.onclose` 핸들러가 없다. 장기 방치·OS 절전·브라우저 저장소 정리로 IDB 연결이 닫히면 닫힌 `IDBDatabase` 인스턴스가 영구 캐시되어 이후 `writeDb()`의 IDB 주 저장본(`MAIN`)·예비본(`BACKUP`) 기록이 `InvalidStateError`로 조용히 실패(`135-137행`)한다(`replace`·`loadBefore`는 `localStorage` 폴백 존재).
- **권장 개선 방향**: `load()`에서 `localStorage`와 `IndexedDB` 읽기를 독립 `try/catch`로 격리(한쪽 성공 시 정상 복구 + 경고). `handle.onclose = () => { dbPromise = undefined; }` 및 `InvalidStateError` 1회 재연결 추가.

### H-2. 시스템 시계 역전 시 `savedAt` 단조 고정으로 인한 오프라인 진행 손실 및 백업 지연
- **영역**: 시간 처리 · 오프라인/백업
- **위치**: `src/main.ts:117, 244, 370-374, 385-387` (`awaySeconds`, `saveState`, `boot`, `advance`), `src/storage.ts:130` (`writeDb` `BACKUP_EVERY`), `src/ui/savecard.ts:19-25` (`savedAgo`)
- **근거 및 시나리오**:
  - `saveState()`(`main.ts:244`)가 `const now = Math.max(Date.now(), savedAt + 1)`로 미래 시각을 계속 유지하므로, NTP 보정이나 OS 시계 수정으로 시스템 시계가 미래로 갔다가 정상 시각으로 복귀(또는 미래 `savedAt` 세이브 로드)하면 실제 벽시계가 과거 미래 시각을 따라잡을 때까지 매번 `awaySeconds() < 0`이 되어 **시계 오차 구간 동안의 폐관 수련이 0초로 무효화**된다.
  - 동시에 `storage.ts:130`의 `now - previous >= BACKUP_EVERY`(600,000ms)가 10초 저장마다 `+1ms`씩만 증가해 `min(시계 오차 + 10분, 약 69.4일)` 동안 IndexedDB 예비본(`BACKUP`) 갱신이 중단되며 `savedAgo()`도 계속 `'방금'`만 표시한다.
- **권장 개선 방향**: 명확한 시계 역전(`Date.now() < savedAt - 60_000`) 감지 시 `savedAt` 기준을 현재 벽시계로 재동기화(`load()` 최신 판별에 `state.time` 보조 비교 병행)하고, 백업 주기는 `state.time` 또는 단조 타이머 기준으로 보완.

### H-3. `seclude()`와 실시간 `tick()` 간 계산 괴리 및 `autoKalpa` 발동 시 복귀 경지 역행 표기
- **영역**: 오프라인 폐관 수련 로직
- **위치**: `src/core/game.ts:2624-2695, 2701-2813` (`idleDuels`, `idleTours`, `idleSegment`, `seclude`), `src/ui/ui.ts:4139-4146` (`onSeclusion`)
- **근거 및 시나리오**:
  1. **반복 비무 일괄 소비로 인한 자동 돌파 지연 (`game.ts:2661-2666`)**: `idleDuels`가 구간 전체 시간을 반복 비무에 소비한 뒤 `autoAdvance(s)`를 마지막에 1회 호출한다. 명성이 1 부족한 돌파 직전 상태에서 실시간 `advance`는 11.0초 만에 돌파하지만, 7일 폐관(구간 길이 **2,517.5초**)에서는 2,517.5초(약 42분)까지 돌파가 지연된다.
  2. **무림대회 시간 무소모 동시 진행 (`game.ts:2676-2695`)**: `idleTours`가 `idleDuels`와 별개로 0초 만에 대회를 처리하고 쿨다운을 600초 주기로 계산해 1시간 실측 기준 실시간 대비 명성 +2.7% 초과 지급.
  3. **`autoKalpa` 발동 시 `SeclusionReport` 경지 역행 표기 (`game.ts:2792-2812`, `ui.ts:4139-4146`)**: 천겁으로 경지·공법·서열이 초기화되면 `levels < 0`, `foes = 0`은 UI 가드(`> 0`, `4143/4146행`)로 숨겨지지만 `stageBefore: 48(진선 초입) → stageAfter: 26(연기 대성)` 경지 변화 줄이 그대로 노출되어 복귀 족자에 경지가 하락한 것처럼 표시된다. *(참고: `idleSegment` 중 기연 유지(`2699행`)는 의도된 설계이며 복귀 후 ≤20초 내 만료된다.)*
- **권장 개선 방향**: `idleDuels`에서 돌파 필요 명성만큼 먼저 잘라 `autoAdvance` 재평가, `idleTours` 소요 시간 차감, `SeclusionReport`에 천겁 회차 전후 누적 격파/레벨 및 `kalpas > 0` 전용 표시 분기 추가.

### H-4. `autoKalpaStep`과 `autoTour`가 진행 중인 보스 비무(선방 1위·천하오절 포함)를 무단 중단
- **영역**: 경지 돌파 · 환생 · 자동화
- **위치**: `src/core/game.ts:2089-2093, 2057-2077` (`autoKalpaStep`, `kalpaReset`), `1086-1105, 2490` (`canEnterTour`, `enterTour`, `automationStep`), `tools/sim/run.ts:158`
- **근거 및 시나리오**:
  - `autoKalpaStep(s)`(`2089-2093행`)에 `!s.duel`·`!trueSummitReached(s)`·돌파 임박 검사가 없다. 실측 결과, **진선 대성에서 선방 1위(태고 야차)와 비무 중** 선골 배수 2배 조건에 닿는 순간 1틱 만에 `duel: null`, `stage: 24(연기 초입)`로 강제 리셋된다.
  - `canEnterTour(s)`(`1087행`)는 `!tourActive(s)`만 검사하고 `!s.duel`을 검사하지 않는다. 실측 결과, **서열 1위 검신과 비무 중** `tourCooldown`이 0이 되면 `autoTour`(`2490행`)가 `duelEnd` 없이 진행 중이던 보스 비무를 덮어쓰고 무림대회를 강제 시작하며, 보스전에 소모한 절초는 낭비된 채 쿨다운이 그대로 이어진다(교차 검증 결과 `tools/sim/run.ts:158` 시뮬 봇 역시 `!s.duel` 없이 `canEnterTour`를 호출함).
- **권장 개선 방향**: `autoKalpaStep`에 `!s.duel` 및 선방 1위 격파 가능/돌파 임박 보류 가드 추가. `canEnterTour`(또는 `autoTour` 분기)에 `!s.duel` 조건 추가.

### H-5. 등선(`ascend`) 시 미완료 무협편 업적 3종·강호 화첩 100% 영구 불가(Soft-lock) 및 `forms-master` 통산 집계 결함
- **영역**: 등선 전환 · 수집/업적
- **위치**:
  - `src/core/game.ts:1078` (`tourUnlocked`), `1409` (`canForge`), `1635` (`ascend`), `2265` (`canStudy`)
  - `src/core/achievements.ts:29-31, 43, 46, 48, 62` (`sumForms`, `weapon-master`, `manual-all`, `tour-ten`, `forms-master`)
  - `src/core/codex.ts:78-85`, `src/core/balance.ts:321` (`CODEX_TIERS`)
- **근거 및 시나리오**:
  - 등선하면 `canForge`, `canStudy`, `tourUnlocked`가 `false`로 영구 잠긴다(이미 해독 중인 비급 1권만 등선 뒤 완독 가능). 신병 미제작(`weapon < 3`), 비급 미완독(`manuals < 8`), 무림대회 10연승 미달성(`tourBest < 10`) 상태로 등선하면 `meridian-all`(`|| s.ascended` 예외 보유)과 달리 업적 3종(`weapon-master`, `manual-all`, `tour-ten`)과 화첩 병기 3종(`weapon-1..3`)이 **영구 달성 불가**가 된다. `CODEX_TIERS` 최종 단계가 48/48이므로 병기 1종 누락만으로 최종 화첩 보상(`+5%`)까지 영구 봉쇄된다(`docs/design/balance.md:37` "되돌릴 수 없는 손해는 없다" 위배).
  - `ascend()`(`1635행`)가 `s.forms`를 `{0,0,0,0}`으로 초기화하는 반면, `forms-master`("무공·공법 초식을 **통산** 24개 깨친다", `world: 'immortal'`)는 현재 `s.forms` 합만 검사한다. 선계 공법 초식 상한은 무공당 17(총 68)이고 천겁 시 유지되므로 이론상 영구 불가는 아니나, 진선 대성 완주 시점(공법 268~297레벨 → 초식 약 20개)에 통산 24개가 집계되지 않아 문구("통산")와 실제 조건이 어긋난다.
- **권장 개선 방향**: 등선 시 미완료 하계 항목 경고 또는 `meridian-all`과 동일한 등선 대체/소급 경로 제공. `forms-master`는 하계·선계 통산 초식 카운터 분리 또는 등선 전 `forms` 최대치 합산.

### H-6. 순차 정수 카운터 기반 저장의 확장 취약성 & 마이그레이션 파이프라인 부재
- **영역**: 세이브 확장 호환성
- **위치**:
  - `src/core/game.ts:82-90, 118-206, 1362-1394, 2312-2314, 2865`
  - `src/core/save.ts:9-27, 94-95, 108-146`, `src/core/save.test.ts:36-80, 96-122`
- **근거 및 시나리오**:
  - **경맥 확장 시 즉시 강등(×0.375)**: `game.ts:1393`이 `s.meridians > B.MERIDIANS.length`로 생사현관(`×4`)을 판정하므로, `B.MERIDIANS`에 9번째 경맥을 추가하면 기존 `meridians: 9` 유저가 `×4 DEATH_GATE_MULT`를 잃고 9번째 경맥(`×1.5`)만 받아 순배수가 **×0.375로 하락**하며 생사현관을 다시 뚫어야 한다.
  - **수집형 카운터 불일치**: `B.RELICS`/`MANUALS`/`RIVALS`/`ARTIFACTS`/`BRANCHES`/`SEALS` 확장 시 기존 완료 유저의 업적(`relic-all`, `seal-all`) 보유 상태와 실제 수집 수가 어긋나며, 중간 삽입 시 기존 인덱스 의미가 전면 붕괴한다.
  - **마이그레이션 파이프라인 부재**: `SAVE_VERSION = 3` 고정 상태에서 `MIGRATIONS`는 `2: (state) => state` 1개뿐이며 모든 스키마 진화가 `deserialize()` 내 ad-hoc `if (saved.X === undefined)` 분기(`108-146행`)에 누적되어 있다(`save.test.ts:96-122`가 v2→v3만 간접 검출). 선계 v3 골든 세이브 픽스처가 없고, 신규 업적 추가 시 `saved.achievements`가 이미 존재하는 기존 v3 유저는 `save.ts:141`의 조용한 소급 분기를 타지 못해 첫 틱(`game.ts:2865`)에 달성 이벤트가 발생한다(토스트는 `TOAST_MAX = 3` 제한 및 복귀 중 억제 적용).
- **권장 개선 방향**: `meridians`와 `deathGate`(boolean) 분리, 향후 확장 콘텐츠는 문자열 ID 배열/레코드로 저장. `SAVE_VERSION_MIN..SAVE_VERSION-1` 체인 완결성 테스트 및 v2/v3(무협·선계·진선) 골든 픽스처 추가, 신규 업적 초기 동기화 분기 마련.

### H-7. 3대 모놀리스 파일 집중(비테스트 `src/`의 60.4%) 및 데이터 표 확장 시 8~10개 파일 동시 수정 결합도
- **영역**: 아키텍처 부채
- **위치**:
  - `src/ui/ui.ts` (**4,176줄**, `createUi()` 단일 함수 2,955줄), `src/stage/stage.ts` (**3,083줄**, `Stage` 클래스 2,483줄), `src/core/game.ts` (**2,876줄**, `const`/`function` 208개·전체 export 219개) — 합계 `10,135 / 16,788줄`(60.4%)
  - 결합 지점: `src/core/balance.ts`, `src/core/game.ts:547-621, 1853, 2176-2194`, `src/core/codex.ts:33-63`, `src/ui/nextgoal.ts:39-136` (35개 해금 분기), `src/ui/record.ts:56`, `src/ui/warm.ts:14, 38`, `src/stage/stage.ts:42-49, 86-94, 140, 314-322`, `src/ui/ui.ts:53-85, 2267-2278`
- **근거 및 시나리오**:
  - 새 경지·전각·도전 1종을 추가할 때 "데이터 표에 줄을 더하는 것만으로 확장"(`docs/roadmap.md:21`, `docs/tech/architecture.md:33`) 원칙과 달리 `balance.ts` 외에 `game.ts` 해금 `if` 체인, `nextgoal.ts` 35개 분기, `ui.ts` `UNLOCK_TEXT`/하드코딩 HTML, `record.ts` `REALM_SEALS`, `stage.ts` `costumeFor`/`backgroundFor`/`AURA`/`HALL_SPOTS`, `codex.ts` 등 최소 8~10개 파일을 수동 동기화해야 한다.
  - `Stage` 클래스가 45개 이상 가변 필드를 보유하면서도 상태 교체용 `reset()` 메서드가 없어 세이브 교체 시 내부 시각 상태 정리가 어렵다.
- **권장 개선 방향**: 확장 전 `game.ts` 도메인 분할(배럴 re-export 유지), `ui.ts` 패널별 분리, `stage.ts` 에셋/전투/배경 분리 및 `reset()` 추가. 해금 사다리(`UNLOCKS`)와 경지 메타(`REALMS`) 단일 진실 공급원(SSOT) 테이블화.

### H-8. 매 프레임/매 틱 강제 동기 레이아웃(Layout Thrashing) 및 `getComputedStyle` 반복 호출
- **영역**: 렌더링/DOM 성능
- **위치**:
  - `src/stage/stage.ts:67-72` (`drawScale`), `957-960` (`Stage.draw`), `2655-2669` (`Stage.reservedLeft`)
  - `src/ui/guide.ts:246-264` (`place`), `267-325` (`update`)
  - `src/ui/inkscroll.ts:80-118` (`place`), `src/ui/ui.ts:4039-4097` (`update`)
- **근거 및 시나리오**:
  - `Stage.draw()`가 매 `requestAnimationFrame`마다 `drawScale()`로 `getComputedStyle(document.documentElement).fontSize`와 `this.canvas.clientWidth`를 읽고, 비무 중 `reservedLeft()`가 0.5초마다 `getBoundingClientRect()`를 읽어 `ui.update()` DOM 변경 직후 스타일/레이아웃 플러시를 유발한다.
  - `ui.update()` 말미(100ms 틱마다)에 길잡이 활성 시 `guide.ts:246-256`이 `getBoundingClientRect()` 3회 + `offsetWidth`/`offsetHeight`를 매번 측정한다.
  - `inkscroll.ts:82-102` `place()`는 90행 이후 `thumb.style`·`fadeTop.style` 쓰기를 수행한 뒤 **98행에서 `fadeBottom.offsetHeight`를 다시 읽어** Read→Write→Read 스래싱을 일으킨다.
- **권장 개선 방향**: `drawScale`을 `resize`/`applyScale` 시점에 캐시, `guide.ts` `place()`를 `step` 전환·`ResizeObserver`·스크롤 시로 제한, `inkscroll.ts:98` `offsetHeight` 읽기를 첫 쓰기(90행) 이전으로 이동.

### H-9. `AudioContext.resume()` 비동기 타이밍에 의한 첫 효과음 누락 및 BGM 실패 시 트랙 스킵·`src` 미정리
- **영역**: 오디오 · 브라우저 Autoplay 정책
- **위치**:
  - `src/sound.ts:536-538` (`constructor`), `579-582` (`setMuted`), `679-682` (`setEffects`), `706-764` (`wake`), `794-798` (`play`)
  - `src/music.ts:115-133` (`hold`, 129-132 해제 분기), `145-174` (`start`, `finish`), `src/main.ts:363`
- **근거 및 시나리오**:
  - `Sound.wake()`(`751행`)가 `void this.ctx.resume()` 후 동기 복귀하므로, 특히 키보드 `Enter`로 타이틀 진입(`main.ts:363`)하거나 음소거/효과음 토글(`580-581, 680-681행`) 직후 `ctx.state`가 아직 `'suspended'`이면 `play()` 797행 가드에 걸려 첫 피드백 음이 누락된다(마우스 클릭은 `pointerdown`이 선행해 완화됨).
  - `Music.start()`(`161행`)와 `hold(false)`(`131행`)는 `element.play().catch(() => this.finish(playing))`으로 처리해, 빠른 탭 전환(`AbortError`) 등 일시적 재생 거절 시 **곡이 재생되지 않은 채 다음 트랙으로 넘어가고 휴식(`restFor`)으로 빠진다**. 또한 `finish()`(`169-174행`)는 `leave()`(`186-187행`)와 달리 `element.pause(); element.removeAttribute('src')` 정리가 빠져 있다.
  - `Sound` 생성자의 `window` `pointerdown`/`keydown` 리스너(`537-538행`)는 `ctx`가 `running`이 된 뒤에도 해제되지 않는다.
- **권장 개선 방향**: `wake()`가 `resume()` 완료 후 피드백 음 재생 및 리스너 1회 제거. `Music` `play().catch(err)`에서 `AbortError` 무시·재시도 대기 분리 및 `finish()`에서도 `src` 속성 정리.

### H-10. `Ending` 모달 포커스 트랩 누락 & `0.8125rem` 하한 미달 소형 텍스트·모바일 SVG 차트 판독성 저하
- **영역**: UI 접근성 · 가독성
- **위치**:
  - `src/ui/ending.ts:42-46, 161-186` (`showEnding`), `src/main.ts:144-171` (`openEnding`)
  - `src/ui/style.css:617-620` 대비 `7185, 7470, 7716, 7732, 7849, 7896` 등 다수, `src/ui/charts.ts:40-41, 91`
- **근거 및 시나리오**:
  - `title.ts`·`moment.ts`·`ui.ts`(설정/강호 기록)와 달리 `ending.ts`에는 `aria-modal="true"`, `lockSiblings(screen)`, `cycleTab` 및 닫힘 시 직전 포커스(`opener`) 복원이 모두 누락되어 `Tab` 키로 뒤쪽 `#app`에 포커스가 빠져나간다.
  - `style.css:617-620`의 최소 글자 크기(`0.8125rem`=13px) 원칙과 달리 정보성 텍스트인 `.codex-hint`(`0.7rem`), `.ach-title-tag`(`0.6875rem`), `.codex-name`·`.ach-desc`·`.fortune-boost-pill`(`0.78rem`), `.stats-kpi span`·`.ach-btn`(`0.75rem`)이 13px 미만이다.
  - `charts.ts:91`의 `.timeline-svg`(`viewBox="0 0 820 204"`, `40-41행` `W`/`H` 상수) 내 `.chart-tick`(`12px`, `style.css:7185`)이 500px 모바일에서 비례 축소되면 실측 **~7px**로 판독이 어렵다.
- **권장 개선 방향**: `ending.ts`에 `modal-focus.ts`(`lockSiblings`, `cycleTab`)와 `aria-modal="true"`·포커스 복원 적용. 정보성 텍스트 `0.8125rem`(최소 `0.75rem`) 이상 상향 및 좁은 화면 `.annals-chart` 가로 스크롤 또는 모바일 SVG 폰트 보정.

---

## 4. 보통 (Medium)

### M-1. `seclude()` 경과 시간 상한 부재 및 `Infinity` 유입 시 상태 오염·`affordable*` `Infinity`/`NaN` 전파
- **위치**: `src/main.ts:117, 370-373, 385-391` (`awaySeconds`, `boot`, `advance`), `src/core/game.ts:442-468` (`skillCost`, `affordableLevels`, `buySkill`), `1201-1227` (`discipleCost`, `affordableDisciples`, `recruit`), `1790-1821` (`beastCost`, `affordableBeast`, `buyBeast`), `2712, 2732-2790` (`seclude`)
- **근거**: `main.ts:372, 386, 388`에 음수(`Math.max(0)`)와 60초 하한 가드는 있으나 **최대 경과 시간 상한과 `Number.isFinite` 가드가 없다**. devtools(`window.murim.seclude(Infinity)`) 등으로 `Infinity`가 유입되면 `seclude()` 루프는 `growing` 전환 및 `Infinity - Infinity = NaN`으로 13~26ms 내 종료되지만 `qi`/`time`이 `Infinity`, 비성장 `silver`가 `NaN`으로 오염된다. 또한 대규모 시계 점프(`+1000년`) 시 근골이 `Number.MAX_SAFE_INTEGER`를 초과해 정밀도를 잃고, `s.qi === Infinity`에서 `affordableLevels(s, id, Infinity)`는 `Infinity > Infinity === false`로 무한 루프에 빠지며 `buySkill(s, id, 1)`은 `s.qi = NaN`을 유발한다(`affordableDisciples`, `affordableBeast` 동일).
- **권장**: `G.seclude()` 진입부에 `if (!Number.isFinite(seconds) || seconds <= 0)` 가드 및 1회 폐관 상한(예: 30~365일 클램프) 적용, `affordable*` 루프에 `!Number.isFinite(c) || !Number.isFinite(cost + c)` 중단 조건 추가.

### M-2. 멀티탭 잠금(`owner.ts`) 용량 초과 및 저장소 초기화 시 동시 쓰기 허용
- **위치**: `src/owner.ts:33-51` (`takeOwnership`, `owns`), `63-67` (`watchOwner`), `src/main.ts:76-80, 103, 109`, `src/storage.ts:140-146` (`save`), `149-171` (`replace`)
- **근거**: `owner.ts:33-34, 41-42` 주석상 의도된 트레이드오프이지만, `localStorage` 용량 초과 상태에서 두 번째 탭을 일반 오픈하면 `takeOwnership()`이 `null`을 반환하고 `resuming` 분기(`main.ts:80`)를 타지 않아 무경고로 IndexedDB 동시 덮어쓰기가 발생한다. 또한 사이트 `localStorage`가 비워지면 `watchOwner`(`65행`)는 `e.newValue === null`을 무시하고 `owns()`(`47행`)는 `true`를 반환해 양쪽 탭이 동시 저장한다.
- **권장**: `ownerStore === null && browser !== null`이면 일반 오픈에서도 경고 표시, `BroadcastChannel`('murim-sect-owner')을 보조 잠금 채널로 병행.

### M-3. 저장 완전 실패 무알림 및 `replaceState` 시 `Stage`·1프레임 잔여 상태 미초기화
- **위치**: `src/main.ts:237-272` (`saveState`, `replaceState`), `379` (`fresh`), `src/storage.ts:140-146`
- **근거**: `saveState()`는 `Store.save()`가 `false`(양쪽 저장소 실패)를 반환해도 사용자에게 알리지 않으며, `localPut`만 성공하고 `writeDb`가 지속 실패해도 `true`를 반환한다. `replaceState()`는 `fresh` 이벤트 큐(최대 1프레임분)와 `Stage` 내부 시각 상태(연출/깃발/행렬)를 초기화하지 않는다.
- **권장**: 연속 저장 실패 시 UI 경고 노출, `replaceState`에서 `fresh.length = 0`·`stage?.reset()` 호출.

### M-4. 내보내기/가져오기 입력 크기 무제한 · 파일 읽기 오류 미처리 · 잉여 속성 통과
- **위치**: `src/core/save.ts:101-105, 119-120, 162-166, 180-191`, `src/ui/ui.ts:2088-2107`
- **근거**: `ui.ts:2092` `file.text().then(...)`에 `.catch()`가 없어 파일 읽기 실패 시 미처리 Promise rejection이 발생하고 `input.value`가 초기화되지 않는다. 파일/문자열 바이트 상한도 없다. `save.ts:101-105` `{ ...fresh, ...saved }`는 임의의 잉여 키를 영구 잔존시키며, `annals`(`120행`)도 허용 키 제한이 없다.
- **권장**: 가져오기 상한(예: 1MB) 및 `file.text().catch(...)` 추가, `deserialize`에서 `Object.hasOwn(fresh, key)` 화이트리스트 복사 및 `annals` 허용 키 필터링.

### M-5. 부팅 시 60초 미만 경과 시간 유실, 백그라운드 1분 스로틀 서브틱 버림 및 `keptAway` 이벤트 누락
- **위치**: `src/main.ts:29, 326-340, 370-374, 382-399`, `src/kept.ts:10-26`
- **근거**: `boot()`(`370-374행`)에서 `away < 60초`이면 `seclude`를 건너뛰고 `last = Date.now()`로 덮어써 최대 59.99초가 유실된다. 백그라운드 1분 스로틀 시 매분 `elapsed >= 60`으로 `seclude()`가 호출되며 `carry` 미소비·서브틱 최대 0.099초가 버려지고 `?speed=N`도 무시된다. `kept.ts:10-21` `KEPT`에 `'branch'`, `'achievement'`, `'breakthrough'`, `'milestone'`이 빠져 백그라운드/오프라인 중 달성한 분파 완공·업적·소단계 돌파 알림이 유실된다.
- **권장**: `0 < away < SECLUSION_MIN` 시 `G.advance(state, away)` 실행, `KEPT`에 `'branch'`·`'achievement'`(및 최초 초식) 추가.

### M-6. `formatDuration(Infinity)` → `"Infinity시간 NaN분"` 및 `formatNumber(NaN)` → `"∞"` 경계 오표기
- **위치**: `src/core/format.ts:70-71, 113-121`, `src/core/game.ts:1905-1911, 2413-2419`, `src/ui/ui.ts:3241, 3290`
- **근거**: `warSecondsLeft`/`branchSecondsLeft`가 `sectPower <= 0`에서 `Infinity`를 반환할 때 `formatDuration(Infinity)`가 `"Infinity시간 NaN분"`을 출력하고, `formatNumber(NaN)`은 `!Number.isFinite(NaN)`에 걸려 `"∞"`를 반환한다.
- **권장**: `formatDuration`에 비유한 가드(`'—'`), `formatNumber`에 `Number.isNaN` 가드(`'0'`) 추가.

### M-7. Canvas 매 프레임 그라데이션 재할당, 비리사이즈 DPR 변경 미감지, 오프스크린 캐시 미정리
- **위치**: `src/stage/stage.ts:626, 671, 714, 812-823, 957-960, 1093, 1138, 1665-1674, 1777, 1858, 2720-2948`, `src/main.ts:415`
- **근거**: `.calm` 모드나 비무 없는 기본 수련에서도 매 rAF마다 `stage.ts:1093, 1138, 1777, 1858` 및 비무 시 `2720-2948`에서 다수 `CanvasGradient`를 재할당한다. `Stage.draw()` 리사이즈 가드(`958행`)는 `clientWidth`와 `drawScale()`만 비교해 창 크기 변화 없이 모니터 이동 등으로 `devicePixelRatio`만 바뀐 경우 백버퍼 갱신이 누락된다. `foeArt`(최대 23종 + `struck`)와 `tinted` 캐시가 등선 후에도 해제되지 않는다.
- **권장**: `lastRatio` 추적으로 DPR 변화 감지, 등선 전환 시 하계 캐시 정리 또는 LRU 상한 적용.

### M-8. `inkscroll.ts` `pointermove` 타이머 누적 및 `ui.ts` 돌파 배너 타이머 미취소
- **위치**: `src/ui/inkscroll.ts:120-126, 136`, `src/ui/ui.ts:1308-1312, 2580-2585`
- **근거**: `inkscroll.ts:120-126` `wake()`가 기존 타이머를 `clearTimeout`하지 않고 매 `pointermove`(`136행`)마다 새 `setTimeout`을 생성한다. `ui.ts:2581` 돌파 배너 `setTimeout`이 `resetBoot` 시 취소되지 않아, 세이브 불러오기/초기화 직후 이전 진행의 배너·낙관이 새 상태 위에 지연 출력될 수 있다.
- **권장**: `inkscroll.ts` `wake()`에서 단일 타이머 `clearTimeout` 재사용, `ui.ts:2581` 타이머를 `resetBoot()`/`onSeclusion()` 시 취소.

### M-9. 업적/화첩 `innerHTML` 전체 교체로 인한 포커스 상실 및 슬라이더 드래그 중 SVG 재파싱
- **위치**: `src/ui/ui.ts:1681-1711, 1783-1795, 2860-2892, 3576-3587`
- **근거**: 강호 기록의 업적/화첩 탭에서 수령·장착 클릭 시 `.innerHTML` 통째 교체(`3580, 3586행`)로 키보드 포커스가 `document.body`로 소실된다. `updateLadder`는 대리 강화로 스탯이 변할 때마다 6개 행(`<img>` 포함)을 재생성한다. `showSound()`는 슬라이더 `input`마다 4개 버튼의 `.innerHTML` SVG를 재파싱한다.
- **권장**: `showSound()` SVG 정적 배치 후 클래스 토글, 업적/화첩 버튼 동작 후 `data-ach-*` 기준 포커스 복원 또는 부분 갱신.

### M-10. `Ambience` 요청 미취소·`fadeCurves` 반복 할당, `Sound.play` GainNode 미해제, 백그라운드 `Music` 타이머 유지
- **위치**: `src/ambience.ts:52-66` (모듈 함수 `playOnce`), `115-132, 152-173`, `src/sound.ts:805-813`, `src/music.ts:100-133`
- **근거**: `ambience.ts`의 모듈 함수 `playOnce()`가 25~30초 루프마다 `fadeCurves(64)` `Float32Array` 2개를 할당하고 `load()`는 `AbortController` 없이 전환한다. `Sound.play()` 파일 재생 경로에서 `source.onended` 시 `amp.disconnect()`가 누락되어 있다. `Music.hold(true)` 상태에서도 500ms `setInterval`이 계속 동작한다.
- **권장**: `fadeCurves` 상수화, `AbortSignal` 도입, `amp.disconnect()` 추가, `Music.hold(true)` 시 타이머 중지.

### M-11. `--ui-scale`의 풀스크린 오버레이·`@media` 분기점 충돌 및 QHD/모바일 레이아웃·접근성 결함
- **위치**:
  - `src/ui/style.css:108, 191, 632, 651-664, 681-691, 1807-1827, 2753, 3155-3239, 4318-4321, 4971-5005, 5895, 7023, 7765-7769, 7932`
  - `src/ui/title.css:164, 237, 371`, `src/ui/ending.css:155-162, 353, 410`
  - `src/ui/scale.ts:16, 37, 45-50`, `src/ui/ui.ts:395, 454-463, 896-898, 2776`
- **근거**:
  - 수동 배율 `1.75~2`(`scale.ts:37`) 선택 시 `1rem = 28~32px`이 되어 타이틀 `.title-name`(`4.25rem` 최소값 + `nowrap`)·`.title-enter`(`min-width: 17.5rem`)가 좁은 창에서 가로 넘침. `@media (max-width: 48rem)`(`7932행`, 16px 고정 기준)과 `@container app (max-width: 58rem)`(`191/632행`, `--ui-scale` 기준) 전환 시점이 엇갈림.
  - 넓은 창(`> 58rem`, `681-691행` 바깥)에서 가용 높이가 `DESIGN_HEIGHT(875)` 미만일 때 `autoScale` 하한 `1.0` + `.right` `contain: size`로 바깥 `body`와 `.ledger` 내부 2중 스크롤 발생. `.show-keys` 활성 시 `challenge` 버튼(`4.3125rem`) 폭 미보정으로 `'천하제일'`/`'선방 1위'` + 키캡 `D`가 `ellipsis` 잘림, `360~500px`에서 `.forms-pop`(`max(100%, 15rem)`) 돌출 가능, `.ending-window` `scrollbar-gutter: stable` 부재.
  - `@media (prefers-reduced-motion: reduce)`(`4971-4988행`)에 `.calm`(`4991-4994행`)과 달리 경맥 애니메이션 4종 중지가 누락됨. 메인 서랍 `.tabs[data-id="tabs"]`(`ui.ts:454`)·설정 `.set-tabs`(`896행`)에 `role="tablist"`/`tab`/`aria-selected` 부재, `.banner`(`395행`)에 `role="status"`/`aria-live` 부재. `.ach-card.locked`(`opacity: 0.68`, `7766행`)·`.vault.board .relic[data-state='shut'] .relic-name`(`opacity: 0.6`, `4318-4320행`) 대비 저하.
- **권장**: 오버레이 루트 `font-size: 16px` 분리 및 `@media` `px` 통일, `.show-keys .act[data-id='challenge']` 폭·`.forms-pop` `max-width: 100cqi`·`.ending-window` `scrollbar-gutter: stable` 보정, `prefers-reduced-motion` 경맥 4종 추가 및 탭 ARIA/잠금 대비 보강.

### M-12. `format.ts` 코어 내 모듈 전역 가변 상태 및 `localStorage` 7개 파일 직접 접근 분산
- **위치**: `src/core/format.ts:38-48`, `src/storage.ts`, `src/main.ts`, `src/sound.ts`, `src/timing.ts`, `src/ui/{ui,guide,scale}.ts` *(참고: `owner.ts`·`logbook.ts`는 저장소를 주입받음)*
- **근거**: `src/core/*.ts` 전수 감사 결과 DOM·`Date`·`Math.random`·타이머 호출은 0건으로 결정성 규칙을 모범 준수하나, `format.ts`의 `let notation = 'units'` 모듈 전역 상태가 코어에 위치해 테스트 간 상태 누수 위험이 있고, `localStorage` 직접 접근(17종 이상 키)이 7개 파일에 분산되어 있다.
- **권장**: `format.ts` 표기 설정의 옵션 인자화 또는 UI 계층 이동, `localStorage` 키·예외 래퍼를 `src/prefs.ts`로 일원화.

### M-13. 등선 직후 연기 구간(축기 초입 법보까지) 장기 무기능 공백 벽 및 생사경 정체·천하오절 36초 클리어 대비
- **위치**: `src/core/balance.ts:121, 274, 604, 610, 690-697`
- **근거**:
  - 등선 직후 하계 배수 초기화 상태에서 첫 선계 기능(법보, 축기 초입)까지 능동 **7시간 54분**(연기 대성→축기 초입 3시간 41분), 느긋한 **14시간 29분**(단일 벽 **6시간 45분**)이 소요된다.
  - 무협 후반 현경 대성 → 생사경 대성 사이 능동 14시간 24분 / 느긋한 18시간 32분 동안 환골탈태 21회만 반복하는 반면, 천하오절 5명은 양쪽 봇 모두 **36~37초 만에 전원 격파**된다.
- **권장**: 연기 대성→축기 초입 벽 또는 초기 영근 효율 소폭 완화 검토, 생사경 후반과 천하오절 마지막 1~2인 비중 미세 재조정 검토(수치 변경 전 사용자 합의 필수).

---

## 5. 개선 제안 (Suggestion)

### S-1. 소규모 전환·제어 일관성 개선 4건
- `src/core/game.ts:1553-1577` (`rebirth`): `ascend`/`kalpaReset`과 달리 `s.ultCooldown = 0` 초기화 누락.
- `src/core/game.ts:1058-1068, 2610-2615` (`useUltimate`, `fightStep`): 수동 절초로 상대를 즉사시켜도 다음 틱에서 죽은 상대의 반격 피해 1틱이 주인공 체력에서 차감됨(무림대회 연승 시 누적 손실).
- `src/core/game.ts:1750, 1834, 2084` (`setAutoBake`, `setAutoSect`, `setAutoKalpa`): 타 `setAuto*` 8종과 달리 해금 여부 가드 누락.
- `src/main.ts:223-235, 433-435` (`yieldToOther`): 소유권 양도 후 50ms·10s `setInterval`이 no-op 가드로 조기 리턴하며 계속 깨어나므로 인터벌 ID 보관 후 `clearInterval` 정리 권장.

### S-2. `ascend()` 마지막 생 미정산 `lifeQi` 반영 검토 및 `foeRank` 상한 방어
- `src/core/game.ts:1582-1584, 1602, 1625-1627` (`rootFor`, `ascend`): 의도된 규칙이며 UI 예상 영근 표기와 일치하지만, 자릿수 경계(`bone = 9e14`, `lifeQi = 5e38`)에서 직전 환골탈태를 안 하고 바로 등선하면 영근 1 손해가 나므로 `rootFor(s.bone + rebirthGain(s))` 반영 검토.
- `src/core/game.ts:858-861` (`foeRank`): 현재 모든 호출부가 상한을 방어해 화면엔 노출되지 않으나, `foeRank(100) === 108`, `foeRank(208) === 0` 경계값을 함수 내부에서도 안전 처리 권장.

### S-3. `tools/sim/run.ts` 지표 왜곡 보정 및 설계 문서 구 수치 최신화
- **위치**: `tools/sim/run.ts:136, 158, 167-175, 203-260, 395-416`, `docs/design/unlocks.md`, `docs/design/immortal.md`
- **근거**:
  - `stats.spent*`가 등선 시 미초기화되고 `autoUpgrade` 지출이 빠져 느긋한 봇 60h 지출 비율이 `심법 5% / 전투 3% / 돌파 92%`로 왜곡된다.
  - `longest`가 5시간마다 찍히는 `영천수 10병` 로그 때문에 실제 돌파 벽(60h 내 6시간 45분, 300h 내 15시간 40분)보다 낮은 `5시간`으로 왜곡된다.
  - 봇이 `s.autoKalpa` 대신 커스텀 수동 가드(`167-175행`)를 써서 실제 `autoKalpaStep()` 비무 중단 버그(H-4)를 탐지하지 못했고, `158행`도 `!s.duel` 없이 `canEnterTour`를 호출한다.
  - `docs/design/unlocks.md`·`docs/design/immortal.md` 표에 구 버전 수치(37h11m / 243h)가 남아 있다(`balance.md`는 1.49.0 기준 최신화 완료).
- **권장**: 하계·선계 지출 통계 분리, `longestBreakGap` 별도 출력, `autoKalpa` 봇 옵션 추가, 설계 문서 표 동기화.

---

## 6. 밸런스 시뮬레이션 요약 (`BOTS=2 HOURS=60 npm run sim`)

- **실행 명령**: `$env:BOTS=2; $env:HOURS=60; npm run sim` (`murim-sect@1.51.3`, exit 0)
- **느긋한 ÷ 능동 속도 비**: 절정 초입 **1.99배** → 초절정 초입 **1.74배** → 초절정 대성 **1.67배** → 화경 대성 **1.51배** → 현경 대성 **1.40배** → 천하제일 **1.35배** (설계 목표 곡선 `2배 → 1.2~1.5배` 부합)

| 구간 / 해금 지점 | 능동 봇 도달 | 능동 구간 벽 | 느긋한 봇 도달 | 느긋한 구간 벽 | 비고 |
| --- | --- | --- | --- | --- | --- |
| 검법 · 비무 | 1분 17초 | 1분 17초 | 3분 30초 | 3분 30초 | 심법 25 |
| 삼류 숙련 (신법) | 4분 5초 | 2분 48초 | 9분 31초 | 6분 1초 | |
| 삼류 대성 (호체공) | 8분 10초 | 4분 5초 | 19분 1초 | 9분 30초 | |
| 이류 초입 (자동 비무) | 12분 47초 | 4분 37초 | 29분 30초 | 10분 29초 | |
| 이류 숙련 (기연) | 19분 20초 | 6분 33초 | 41분 30초 | 12분 0초 | |
| 일류 초입 (문파 · 대리강화) | 25분 45초 | 6분 25초 | 57분 | 15분 30초 | 이류 대성 포함 |
| 절정 초입 (경맥 타통) | 39분 40초 | 13분 55초 | 1시간 19분 | 22분 | 일류 숙련·대성 포함 |
| 초절정 초입 (환골탈태) | 59분 5초 | 19분 25초 | 1시간 43분 | 24분 | 절정 숙련·대성 포함 |
| 초절정 숙련 (장경각) | 1시간 44분 | 44분 55초 | 3시간 | 1시간 17분 | 환골탈태 8회 |
| 초절정 대성 (폐관실) | 2시간 39분 | 55분 | 4시간 26분 | 1시간 26분 | 환골탈태 17~18회 |
| 화경 초입 (비동 탐험) | 4시간 1분 | 1시간 22분 | 6시간 22분 | 1시간 56분 | |
| 화경 숙련 (절초) | 5시간 35분 | 1시간 34분 | 8시간 50분 | 2시간 28분 | |
| 화경 대성 (무림대회) | 8시간 6분 | 2시간 31분 | 12시간 17분 | 3시간 27분 | 첫 대회 74연승 |
| 현경 초입 (문파 대전) | 10시간 39분 | 2시간 33분 | 16시간 21분 | 4시간 4분 | |
| 현경 숙련 (자동화) | 14시간 41분 | 4시간 2분 | 21시간 47분 | 5시간 26분 | 자동 돌파·탐험 |
| 현경 대성 (자동 출정) | 17시간 47분 | 3시간 6분 | 25시간 | 3시간 13분 | |
| 생사경 초입 (생사현관) | 22시간 47분 | **5시간 0분** | 31시간 55분 | **6시간 55분** | 무협편 최장 단일 벽 |
| 생사경 숙련 (자동 출전) | 27시간 29분 | 4시간 42분 | 37시간 30분 | 5시간 35분 | |
| 생사경 대성 (천하오절) | 32시간 11분 | 4시간 42분 | 43시간 32분 | 6시간 2분 | 환골탈태 75회 / 74회 |
| 천하제일 → **등선** | **32시간 11분** | **37초** | **43시간 33분** | **36초** | 영근 15, 향화 38.1~38.3/s |
| 연기 숙련 | 33시간 43분 | 1시간 32분 | 46시간 27분 | 2시간 54분 | 등선 후 +1h31m / +2h54m |
| 연기 대성 | 36시간 24분 | 2시간 41분 | 51시간 17분 | 4시간 50분 | 등선 후 +4h13m / +7h44m |
| 축기 초입 (법보) | 40시간 5분 | **3시간 41분** | 58시간 2분 | **6시간 45분** | **60h 내 최장 무기능 벽** |
| 축기 대성 | 47시간 10분 | 7시간 5분 | (60h 미도달) | — | 숙련 43h53m (+3h48m) |
| 금단 초입 (연단로) | 52시간 30분 | **5시간 20분** | (60h 미도달) | — | 등선 후 +20h19m |
| 금단 숙련 (60h 종료) | 57시간 50분 | **5시간 20분** | (60h 미도달) | — | 명성대기 2h33m / 1h43m |

*(보조 `HOURS=300` 완주 확인: 능동 **선계의 문 184시간 56분**, 느긋한 **257시간 43분** 완주. 원영→도겁 구간 단일 소단계 벽은 능동 6~8시간 45분 / 느긋한 8~11시간 36분, 도겁 초입→숙련은 능동 11시간 36분 / 느긋한 15시간 40분까지 확대.)*

---

## 7. Vitest 테스트 공백 영역 목록

현재 `src/` 비테스트 모듈 55개 중 43개에 동명 테스트가 있으며(`npm test`: 64파일 595건 통과), 아래 핵심 영역이 공백으로 남아 있다.

| 우선순위 | 대상 모듈 / 영역 | 현재 현황 | 빠져 있는 테스트 공백 |
| :---: | --- | --- | --- |
| **P0** | `src/storage.ts` (IndexedDB 경로) | `storage.test.ts` 5건이 `indexedDB: undefined`로만 실행 | IDB `db()`·`writeDb()`·`dbGet()`·10분 `BACKUP` 갱신·`onversionchange`/`onclose` 복구·`localStorage` vs IDB 부분 장애 격리·`newerSave` 분기 전무 |
| **P0** | `src/core/save.ts` (비정상 입력 · 마이그레이션) | `save.test.ts` 13건 (`weapon` 범위·v2 이전 일부) | 음수/비정수/범위 초과 인덱스, `peak: 1e9` DoS, `ascended`↔`stage` 모순, 잉여 키, `MIGRATIONS` 연속성 명시 검증, 선계 v3 골든 픽스처 |
| **P1** | `src/main.ts` (469줄) | 단위 테스트 없음 | `boot()` 오류 분기(`read`/`version`/`invalid`), 멀티탭 `yieldToOther` + `resumeUnclaimed`, `replaceState` 실패 롤백, 시계 역전, 탭 숨김 중 `keptAway` |
| **P1** | `src/owner.ts` (`watchOwner`) | `owner.test.ts` 5건 (`watchOwner` 미포함) | `storage` 이벤트(`newValue === null`, 타 ID, 동일 ID), 용량 초과 시 멀티탭 동작 |
| **P1** | `src/ui/ui.ts` (4,176줄) | 단위 테스트 전무 | 내보내기/가져오기/파일 읽기 실패/초기화 흐름, `replaceState` 후 캐시 정합성, 2회 확인 버튼 타이머 |
| **P2** | `src/core/balance.ts` ↔ `sprites.json` ↔ `ui/record.ts` 불변식 | `lifedeath`/`peak`/`rebirth`/`immortal`/`tribulation`/`record`/`dress`/`foes.test.ts`에 분산 검증 존재 | 분산된 길이·참조 검증을 단일 데이터 불변식 테스트로 통합하고 `trueSummitStep`↔`IMMORTAL_STAGE_END` 정합성 추가 |
| **P2** | `tools/browser-smoke.mjs` (271줄 E2E) | 타이틀·모바일 첫 강화·모달 포커스·자동저장/복구 | 문자열/파일 내보내기→가져오기 왕복, 멀티탭 2창 차단/재개, `QuotaExceeded` 폴백, 등선 전환 렌더링 |
| **P2** | `src/stage/stage.ts` & 미테스트 UI 모듈 5종 | `stage.ts` 순수 함수 5개(`crowdPose`, `ambienceFor`, `backgroundFor`, `costumeFor`, `foeLook`) 검증 | `Stage.onEvents`/`draw` 예외 내성, `title.ts`·`ending.ts`·`elsewhere.ts`·`modal-focus.ts`·`timing.ts` 단위 테스트 |

---

## 8. 실브라우저(`/browser`) 실기 점검 및 교차 검증 결과

### 8-1. 실브라우저 점검 결과 (`http://localhost:5173/`, Vite 8.4.0)
- **오류 집계**: 콘솔 에러 **0건**, 미처리 예외(pageerror) **0건**, HTTP 4xx/5xx 실패 요청 **0건** (관측 요청 50건 전부 HTTP 200/206).
- **타이틀 화면 (`1440×900`)**: `무림 문파` 타이틀, `입문하기`·`설정`·`만든 이들`, `1.51.3판` 표기, 수묵 배경 모두 정상 렌더링. `입문하기` 클릭 시 오류 없이 본 화면 진입.
- **8개 책갈피 서랍 — 무협편 (`1440×900`)**: `MURIM-` 저장 가져오기로 하계 후반 상태(`stage: 23`, `rank: 99`, `sect: true`, `meridians: 8`, `manuals: 4`, `relics: 4`, `rivals: 2`)를 로드해 확인. 8개 책갈피(`주인공`, `비무`, `문파`, `전각`, `비동`, `대전`, index 6 `아직 알 수 없는 책갈피`[등선 전 잠금 정상], `기록`) 중 활성 7개 전부 순회. 서랍 폭 `400px`(본문 `1000px` 중앙 배치), 가로 넘침·잘림·콘솔 에러 없음.
- **8개 책갈피 서랍 — 선협편 (`1440×900`)**: 선계 상태(`ascended: true`, `stage: 47`, `rank: 200`, `root: 15`, `artifacts: 4`, `branches: 3`, `seals: 3`) 로드 시 `도겁 대성 · 무림 문파` 및 선계 옥지·금니 모서리 스킨 정상 적용. `선부` 포함 8개 책갈피 전부 활성 및 정상 전환, 넘침·잘림·콘솔 에러 없음.
- **설정 모달 (`1440×900`)**: 5개 하위 탭(`화면`, `소리`, `저장`, `도움말`, `만든 이들`) 순회.
  - `화면`: 배율(`125%` → `자동 (100%)`), 연출(`줄인다` 토글), 단축키 표시(`모두 보인다`/`보인다`/`숨긴다`) 전환 및 `aria-pressed` 갱신 정상.
  - `소리`: 음소거 토글 및 효과음/환경음/음악 슬라이더 조작 정상, 오류 없음.
- **내보내기 / 가져오기 (`저장` 탭)**:
  - `파일로 받기`(`무림문파-*.txt`, 1,970B, `MURIM-` + Base64 JSON `version: 3`) 및 `저장 내용 복사` 피드백 정상.
  - 손상 문자열(`not-valid-save-data!!!`) 붙여넣기 시 인라인 오류 문구(`저장 내용을 읽을 수 없다. 처음부터 끝까지 붙여 넣었는지 확인한다`) 정상 표시, 콘솔 에러 없음.
  - 정상 내보내기 문자열 붙여넣기 시 비교 미리보기 카드(`이 진행으로 바꿀까?`) 표시 → `바꾼다` 클릭 시 정상 교체 및 `직전 진행으로 되돌리기` 노출 확인.
- **좁은 화면 (`500×900` 모바일)**: `body` 실측 `484.8px`(세로 스크롤바 ~15px 제외, **가로 오버플로우 0px**), `header`/`main`/서랍이 `468.8px` 세로 적층, 8개 책갈피가 `2×4` 격자(`114.4px` 균등)로 정리됨. `비무`·`선부` 서랍 및 설정 모달(`452.8px`, `간직하기`/`불러오기` 세로 적층) 모두 깨짐·오버플로우 없음.

### 8-2. 코드 교차 검증(`verifier`) 주요 조정 내역
- **오탐 제거(DROP)**:
  - 초안 `C-2`의 "`seclude(Infinity)` 영구 무한 루프" 주장은 실제 실행(13~26ms 종료)으로 반증되어 제거하고, 실제 잔존 문제(상한 부재·`Infinity`/`NaN` 오염)만 `M-1`로 하향 조정.
  - 초안 `S-1`의 "`endingSeen()` 예외 시 `false` 반환 권장" 주장은 `openEnding()`(`main.ts:150-154, 422-427`)에서 `setItem` 실패 시 엔딩 무한 재표시를 막기 위한 의도된 안전값(`true`)임이 확인되어 제거.
  - 초안 `M-1`의 `endingDue` 누수, `M-10`의 `ult` 버튼 잘림 및 `ui.ts:2123 vs 2190` `resetBoot` 누락 주장은 실제 코드 대조로 반증되어 제거.
- **심각도·정확도 교정(FIX)**:
  - 3대 모놀리스 비중 `67.5% → 60.4%`(`10,135/16,788줄`), `nextgoal.ts` 분기 `30 → 35개`, `stage.ts` 테스트된 순수 함수 `3 → 5개`, `FOE_COUNT` 위치 `balance.ts:276`, `viewBox` 위치 `charts.ts:91`, `7일 구간 길이 2,517.5초`, `peak: 1e9` 루프 횟수 `≈ 3.3e8` 등 모든 라인·수치 100% 교정.
  - `balance.ts ↔ sprites.json ↔ record.ts` 테스트 공백은 기존 분산 테스트 확인 후 `P0 → P2`(단일 통합 권고)로 조정.
  - 교차 검증 중 신규 확인된 `tools/sim/run.ts:158`(`canEnterTour` `!s.duel` 미검사) 및 `game.ts:2102` `trueSummitStep` 조기 엔딩 위험을 `H-4`/`C-2`에 추가 반영.

---

## 9. 다음 단계(2단계 QA·리팩터링·확장) 권장 실행 순서

1. **즉시 수정(안정성 패치)**: `C-1`(세이브 스키마 검증·클램핑), `H-1`(`storage.ts` 백엔드 격리·`onclose`), `H-4`(`autoKalpaStep`/`autoTour` `!s.duel` 가드), `H-5`(등선 전 업적·화첩·`forms-master` 보완), `M-1`(`seclude` 상한·`affordable*` 비유한 가드).
2. **테스트 안전망 보강**: `P0` 테스트 2종(`storage.ts` IndexedDB 모의 테스트, `save.ts` 악의적 입력·v3 선계 골든 픽스처) 및 `P1`(`main.ts`/`owner.ts`) 선행 추가.
3. **UI·오디오 마감**: `H-8`(레이아웃 스래싱 제거), `H-9`(AudioContext `resume`·BGM `AbortError` 처리), `H-10`(`Ending` 포커스 트랩·소형 텍스트/모바일 차트 가독성), `M-11`(`prefers-reduced-motion` 경맥 4종·탭 ARIA).
4. **확장 사전 리팩터링**: `C-2` + `H-6` + `H-7` — `SAVE_VERSION = 4` 세계 분리 스키마 + `meridians`/`deathGate` 분리 + `game.ts`/`ui.ts`/`stage.ts` 분할 및 `UNLOCKS`/`REALMS` SSOT 테이블화 후 신규 경지/확장 착수.
