# main 코드 리뷰

## 심각도 높은 항목 요약

| 항목 | 어떤 진행을 잃거나 열지 못하는가 | 우선 고칠 곳 |
| --- | --- | --- |
| 4.1 저장 읽기 실패 | IndexedDB의 주 저장본과 예비본에 2,300초 진행이 있어도 처음 두 읽기가 실패하면 다음 저장이 둘 다 0초로 덮었다. | ‘저장 없음’과 ‘읽기 실패’를 구분한다. [src/storage.ts:115](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/storage.ts#L115) |
| 4.2 복구본 없는 초기화·가져오기 | localStorage만 가능한 환경에서는 교체 전 진행을 되돌릴 수 없는데도 화면은 복구를 약속한다. | 직전 진행 보관에 성공한 뒤 교체한다. [src/main.ts:239](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/main.ts#L239) |
| 1.1 빈 저장을 정상으로 채택 | 최신 후보의 상태가 비어 있어도 시간과 내공 0으로 복구되어 온전한 IndexedDB 사본보다 먼저 선택됐다. | 원본의 필수 필드를 기본값 병합 전에 검사한다. [src/core/save.ts:87](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/core/save.ts#L87) |
| 1.2 유효하지 않은 병기 번호 | 값의 범위를 확인하지 않아 손상된 진행이 선택되고, 첫 화면의 능력치 계산에서 시작이 중단된다. | 역직렬화 단계에서 콘텐츠 표의 인덱스를 검증한다. [src/core/game.ts:660](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/core/game.ts#L660) |

2026-12-02에 로컬 `main`의 `336bea8d385def0b6455026b6b3565fadde1aa3d`(게임 1.40.10)을 검토했다. 리뷰 브랜치 `code-review`의 HEAD와 로컬 `origin/main`도 같은 커밋이었다. 소스 링크는 이 커밋의 줄을 가리킨다. 확인한 지적은 **높음 4건, 중간 12건, 낮음 5건**이다.

먼저 `CLAUDE.md`와 `docs/tech/architecture.md`를 읽었다. 요청한 `AGENTS.md`는 `main`의 추적 파일과 작업공간에서 찾을 수 없었다. 브라우저 재현에는 임시 프로필과 로컬 빌드를 사용했다. 저장 오류 조건은 실제 저장 모듈에 메모리 저장소를 연결해 확인했다.

## 후속 수정과 검증 (1.40.11)

확인한 21건을 높음 4건, 중간 12건, 낮음 5건 순으로 반영했다. 아래 1~6절의 재현값과 줄 번호는 수정 전 `main`을 가리킨다.

| 대상 | 수정 후 확인한 동작 |
| --- | --- |
| 1.1~1.2, 4.1~4.4 저장과 시작 | 내공·시간이 없는 후보와 다른 게임의 저장을 제외하고 손상된 병기 번호를 복구한다. Chrome에서 최신 후보가 손상돼도 2,300초 진행을 IndexedDB에서 읽었다. 초기화 후 직전 진행을 되살렸고, 새로고침 뒤에도 10분 예비본의 시각이 유지됐다. 읽기가 실패한 상태와 미지원 판에서는 게임을 시작하기 전에 멈춘다. localStorage 단독 환경의 쓰기 실패와 교체 도중 소유권 변경은 단위 테스트로 확인했다. |
| 1.3~1.5, 6.1~6.2 규칙과 표시 | 미완료 비무의 체력과 진행 시간을 이월한다. 0.1초 뒤 명성과 다음 구간의 승리 보상, 10초간의 일반 강화 구매를 실시간과 대조했다. 복귀 휴식은 코어가 정한다. 마일스톤 배수를 한 곳에 두고, 분파·복속 문파가 각각 세 곳일 때 제자 한 명의 실제 향화 증가량과 카드 표시가 모두 초당 0.10이 된다. |
| 2.1~2.3, 3.1~3.2, 6.3 화면과 무대 | 설정을 열면 배경이 키보드 입력에서 제외되고 닫으면 포커스가 돌아온다. 강호 기록의 시계가 바뀌어도 선택한 카드 버튼이 유지된다. 닫힌 책갈피의 상세 갱신을 건너뛰고 비무 예측을 재사용한다. 현재 복장의 자세와 현재 상대를 각각 읽고, 빈 생산량 요소를 제거했다. |
| 4.5, 5.1~5.3 소리·도구·CI | 환경음은 같은 장면에서 실패 뒤 다시 요청하고 장면을 떠나면 재시도를 취소한다. 음원 변환 실패와 목록 교체 실패 때 기존 파일이 유지되는지 검사했다. FFmpeg 8.0으로 임시 폴더에 효과음 17개·환경음 4개·음악 4개를 가공해 목록과 대조했다. `BOTS=2 HOURS=0.01`에서 두 봇만 출력하고 미도달 목표는 ‘비교 불가’로 표시했다. PR 검사에 실제 Chrome 실행을 추가했다. |

깨끗한 `npm ci` 뒤 `npm run typecheck`, `npm test`(46개 파일, 502개 테스트), `npm run build`, `npm run test:browser`가 통과했다. Chrome 158의 2048×983·배율 1.25에서 주인공 책갈피를 연 비무 장면 10프레임을 다시 쟀다. `Element.querySelector`는 **1,511회 → 60회**, Canvas `measureText`는 **40회 → 20회**였다. 프레임 시간과 GPU 메모리 사용량은 아래 ‘확인 필요’에 남겼다.

## 수정 전 검사 결과

| 검사 | 결과 |
| --- | --- |
| `npm run typecheck` | 통과. `tsc --noEmit` 종료 코드 0 |
| `npm test` | 통과. Vitest 5.1.2, 44개 파일, 487개 테스트, 실패 0개, 1.42초 |
| 배포용 빌드 | `npm run build -- --outDir <임시 폴더>` 통과. Windows, Node 26.13.1, npm 11.20.0 |
| 결정성과 저장 왕복 | 절정 숙련 상태와 그 상태의 3판 저장을 다시 읽은 사본에 각각 1,200초(12,000틱)를 적용했다. 기연 씨앗이 진행됐고, 최종 상태와 사건 200개의 순서·내용이 모두 일치했다. 규칙 모듈에서 DOM·벽시계·외부 난수 호출도 찾지 못했다. [src/core/game.ts:1334](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/core/game.ts#L1334) |
| 2판 저장 이전 | 기존 고정 2판 저장의 경지·무공·씨앗 보존, 누락 필드 기본값, 60초 진행 후 3판 재저장 테스트가 통과했다. [src/core/save.test.ts:96](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/core/save.test.ts#L96) · [src/core/save.test.ts:114](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/core/save.test.ts#L114) |
| 브라우저와 자산 | Chrome 158, 2048×983 CSS 픽셀, 기기 배율 1.25에서 확인했다. 정상 저장 시 localStorage와 IndexedDB의 주 저장본에 모두 3판이 기록됐다. 스프라이트 목록과 효과음 17개·환경음 4개·음악 4개의 참조 파일을 모두 찾았다. |

## 1. `src/core/` — 결정성, 저장 형식, 밸런스

### 1.1 [높음] 빈 상태를 정상 저장으로 받아들여 온전한 사본을 건너뛴다

메모리 저장소 재현. 최신 localStorage에 `state: {}`인 3판 저장을, IndexedDB에 플레이 2,300초·내공 931인 정상 저장을 두었다. `load()`는 `from: local`, 시간 0, 내공 0을 반환했다. `deserialize()`가 새 상태를 먼저 덮어씌워 필수 필드 누락을 가린다. 명시적으로 다른 `app`을 적은 저장도 통과했다. 다음 자동 저장은 이 결과를 양쪽에 쓴다.

**수정 방법**  기본값을 합치기 전에 원본의 `qi`, `time`과 상태 객체를 검사하고, 명시된 `app`이 다르면 다음 후보를 읽는다. `app`이 없는 2판과 현재 테스트가 보장하는 부분 3판 저장에는 기존 호환 경로를 둔다. [src/core/save.ts:76](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/core/save.ts#L76) · [src/core/save.ts:87](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/core/save.ts#L87) · [src/core/save.ts:93](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/core/save.ts#L93) · [src/storage.ts:109](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/storage.ts#L109) · [src/core/sect.test.ts:175](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/core/sect.test.ts#L175)

### 1.2 [높음] 범위를 벗어난 병기 번호가 저장 선택을 통과해 시작 화면을 막는다

코드 확인. 복구 함수는 `weapon`이 유한한 숫자인지만 확인한다. 하계 능력치 계산은 `WEAPONS[weapon].mult`를 바로 읽는다. 해당 항목이 없으면 첫 `ui.update()`의 무공 카드 갱신에서 예외가 난다. 저장 선택은 그 전에 끝나므로 읽을 수 있는 예비본도 이 단계에서는 시도하지 않는다.

**수정 방법**  역직렬화할 때 병기 번호가 표 안의 정수인지 검증한다. 복구 가능한 값은 유효한 기본값으로 바꾸고 복구할 수 없는 후보는 제외한다. 저장 선택부터 첫 화면 생성까지 연결한 테스트로 확인한다. [src/core/save.ts:58](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/core/save.ts#L58) · [src/core/game.ts:660](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/core/game.ts#L660) · [src/ui/ui.ts:2127](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/ui/ui.ts#L2127) · [src/main.ts:328](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/main.ts#L328)

### 1.3 [중간] 깊은 폐관에서 남은 시간보다 긴 비무도 승리로 정산한다

코어 재현. 기존 폐관 테스트의 절정 숙련 상태(서열 진행 36, 무공 90/80/80/80, 병기 2)에서 자동 비무를 켜고 0.1초를 비교했다. `advance`는 비무를 시작해 진행 36에 머물렀다. 테스트에서 쓰는 구간 경로 `seclude(s, 0.1, undefined, 0)`는 진행 37과 승리 명성 492,057을 지급했다. `left > 0`만 확인한 후 승리를 기록하고 경과 시간을 뺀다. 실제 폐관에서도 앞 600초 뒤의 나머지가 이 경로를 탄다.

**수정 방법**  승부가 결정될 시간까지 구간이 남았는지 먼저 확인한다. 진행 중인 비무와 승리 뒤의 휴식 시간을 다음 구간으로 이월한다. [src/core/game.ts:2441](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/core/game.ts#L2441) · [src/core/game.ts:2452](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/core/game.ts#L2452) · [src/core/game.ts:2574](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/core/game.ts#L2574) · [src/core/seclusion.test.ts:22](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/core/seclusion.test.ts#L22)

### 1.4 [중간] 폐관 대리 강화가 아무 사건도 없는 구매를 실패로 센다

코어 재현. 문파 해금, 무공 네 개 각 101레벨, 내공 `1e30`, 대리 강화 켜짐에서 10초를 비교했다. 실시간 틱은 합계 90레벨, 구간 계산은 10레벨을 샀다. 구간이 끝날 때에도 다음 구매가 내공의 1% 기준 안이었다. 일반 레벨 구매는 상태를 바꿔도 사건 배열이 비고, `idleGrowth()`는 이를 종료 조건으로 쓴다.

**수정 방법**  구매 수와 화면에 보낼 사건을 따로 반환한다. 실제 구매 수와 돌파 여부로 반복을 제어하고, 한 구간의 강화 횟수는 자동 강화 간격과 그 구간에 남은 시간에 맞춘다. [src/core/game.ts:391](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/core/game.ts#L391) · [src/core/game.ts:1185](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/core/game.ts#L1185) · [src/core/game.ts:2421](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/core/game.ts#L2421) · [src/core/balance.ts:333](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/core/balance.ts#L333)

### 1.5 [낮음] 무공 마일스톤의 효과 배수가 밸런스 표 밖에 흩어져 있다

코드 확인. 마일스톤 레벨 목록은 밸런스 표에 있지만 실제 효과의 밑수 `2`는 `skillEffect()`에 있다. UI의 도움말과 영수의 다음 마일스톤에도 `2배`, `×2`가 따로 적혀 있다. 배수를 조정할 때 실제 효과와 안내를 함께 찾아 바꿔야 한다.

**수정 방법**  배수를 `balance.ts`의 상수로 정의하고 코어 계산과 UI 문구가 같은 값을 사용하게 한다. [src/core/balance.ts:44](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/core/balance.ts#L44) · [src/core/game.ts:361](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/core/game.ts#L361) · [src/ui/ui.ts:103](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/ui/ui.ts#L103) · [src/ui/ui.ts:2932](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/ui/ui.ts#L2932)

## 2. `src/ui/` — 구조, 상태 갱신, 이벤트, 접근성

### 2.1 [중간] 설정 창을 연 채 키보드가 뒤쪽 게임 버튼으로 이동한다

Chrome 재현. 새 게임에서 설정을 열면 `settings-sheet`에 포커스가 간다. 그 자리에서 `Shift+Tab` 한 번으로 설정 창이 열린 상태에서 배경의 ‘길잡이 → 다음’ 버튼에 포커스가 갔다. 창에 `aria-modal="true"`가 있지만 배경은 계속 조작할 수 있다.

**수정 방법**  설정 창이 열려 있는 동안 최상위 창 안에서 포커스가 순환하게 한다. 네이티브 `dialog.showModal()`을 쓰거나 배경에 `inert`를 적용하되, 타이틀에서 설정을 여는 경우에도 닫을 때 원래 요소로 포커스를 돌려준다. [src/ui/ui.ts:816](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/ui/ui.ts#L816) · [src/ui/ui.ts:1614](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/ui/ui.ts#L1614) · [src/ui/ui.ts:1637](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/ui/ui.ts#L1637) · [src/ui/elsewhere.ts:19](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/ui/elsewhere.ts#L19)

### 2.2 [중간] 강호 기록의 시간이 바뀌면 키보드가 고른 카드가 사라진다

Chrome 재현. 열린 강호 기록에서 다시 볼 수 있는 환골탈태 카드에 포커스를 주고 플레이 시간을 2초 진행시켰다. 다음 갱신 때 기존 버튼의 `isConnected`가 `false`, 포커스가 `BODY`가 됐다. 플레이 시간이 포함된 비교 키 하나가 바뀌면 내용이 같은 카드 띠까지 `innerHTML`로 교체한다.

**수정 방법**  시계와 카드 띠를 독립적으로 갱신한다. 카드 버튼은 한 번 생성하고 해금·선택 상태만 바꿔서 사용자가 고른 요소를 유지한다. [src/ui/ui.ts:2899](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/ui/ui.ts#L2899) · [src/ui/ui.ts:2907](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/ui/ui.ts#L2907) · [src/ui/record.ts:21](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/ui/record.ts#L21)

### 2.3 [중간] 보이지 않는 책갈피까지 프레임마다 다시 계산한다

Chrome 계측. 2048×983, 기기 배율 1.25에서 주인공 책갈피를 열고 비무 중 연속 10프레임에 `Element.querySelector`가 1,511회 호출됐다. 이 수치는 화면 전체 호출 수다. `update()`는 매 프레임 `updateDuel()`을 부르고, 이 함수는 비무 책갈피가 닫혀도 다음 상대와의 승부를 틱 단위로 예측한다. `$`도 호출할 때마다 요소를 검색한다.

**수정 방법**  고정 요소를 UI 생성 시 보관한다. 항상 보이는 재화·행동 버튼과 열린 책갈피를 따로 갱신하고, 책갈피 점에 필요한 비무 예측은 능력치·서열·절초 준비 상태가 바뀔 때 다시 계산한다. [src/main.ts:389](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/main.ts#L389) · [src/ui/ui.ts:1146](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/ui/ui.ts#L1146) · [src/ui/ui.ts:2231](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/ui/ui.ts#L2231) · [src/ui/ui.ts:3376](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/ui/ui.ts#L3376) · [src/core/game.ts:847](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/core/game.ts#L847)

## 3. `src/stage/` — Canvas 렌더링과 메모리

### 3.1 [중간] 후반 복장 한 장이 빠져도 초반 인물 그림 전체를 쓰지 못한다

코드와 자산 목록 확인. `Stage`는 타이틀 진입 전에 복장 7벌 × 자세 4종을 모두 요청하고 성공한 이미지를 맵에 보관한다. 28개 파일은 합계 1,974,314바이트이며, 원본 폭·높이로 4바이트 RGBA를 계산하면 약 21.1 MiB다. `artReady`는 28장과 기본 상대 3종이 모두 준비돼야 참이다. 미사용 복장 한 요청이 실패해도 현재 주인공과 상대는 세션 동안 도형으로 그려진다.

**수정 방법**  현재 복장과 현재 상대의 준비 상태를 각각 확인한다. 다음 복장은 해금 전후에 받고 실패한 자산만 재시도한다. 표시 가능한 인물은 즉시 그린다. [src/main.ts:288](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/main.ts#L288) · [src/stage/stage.ts:709](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/stage/stage.ts#L709) · [src/stage/stage.ts:815](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/stage/stage.ts#L815) · [src/stage/stage.ts:1175](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/stage/stage.ts#L1175) · [src/stage/stage.ts:1375](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/stage/stage.ts#L1375)

### 3.2 [낮음] 비무 이름패 두 개의 폭을 프레임당 네 번 잰다

Chrome 계측. 두 이름패가 보이는 비무 10프레임에서 Canvas `measureText()`가 40회 호출됐다. `drawDuelBand()`가 두 이름의 배치를 확인한 뒤 `drawPlate()`가 같은 문자열을 다시 잰다.

**수정 방법**  배치에서 구한 두 너비를 그리기 함수에 전달한다. 프레임 간에도 재사용한다면 이름이나 웹폰트 준비 상태가 달라질 때 너비를 갱신한다. [src/stage/stage.ts:2315](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/stage/stage.ts#L2315) · [src/stage/stage.ts:2420](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/stage/stage.ts#L2420) · [src/stage/stage.ts:2441](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/stage/stage.ts#L2441)

## 4. `src/*.ts` — 저장, 시작 흐름, 소리

### 4.1 [높음] 기존 저장 읽기에 실패하면 첫 자동 저장이 원본과 예비본을 함께 덮는다

메모리 저장소 재현. localStorage를 쓸 수 없고 IndexedDB 주 저장본과 예비본에 각각 2,300초 진행이 있는 상태에서 시작 시의 두 읽기만 실패시켰다. `load()` 결과는 `null`이었다. 쓰기가 다시 가능해진 뒤 시작 코드대로 새 상태를 저장하자 두 사본 모두 0초가 됐다. 현재 판보다 높은 버전만 있는 localStorage로도 읽기 결과가 `null`이고 다음 저장이 3판으로 덮이는 것을 확인했다.

**수정 방법**  저장이 없는 경우, 읽기 오류, 지원하지 않는 버전을 구분해 시작 코드에 전한다. 저장이 실제로 비었을 때 새 게임을 자동 시작하고, 읽기 오류에는 재시도와 원본 보존을 우선한다. 새 상태를 첫 예비본으로 쓰기 전에 보존할 사본을 확인한다. [src/storage.ts:62](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/storage.ts#L62) · [src/core/save.ts:79](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/core/save.ts#L79) · [src/storage.ts:115](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/storage.ts#L115) · [src/main.ts:85](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/main.ts#L85) · [src/main.ts:411](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/main.ts#L411) · [src/storage.ts:129](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/storage.ts#L129)

### 4.2 [높음] 되돌리기 사본을 만들지 못해도 초기화와 가져오기를 완료한다

메모리 저장소 재현. localStorage만 가능한 환경에서 200초 진행을 저장한 뒤 `keepBefore()`와 새 상태 저장을 순서대로 호출했다. 주 저장본은 0초가 됐고 `loadBefore()`는 `null`이었다. `keepBefore()`는 IndexedDB 쓰기의 실패 값을 버리며, `replaceState()`는 완료도 기다리지 않는다. 확인 화면은 교체 뒤 한 번 되돌릴 수 있다고 안내한다.

**수정 방법**  직전 사본의 저장 성공 여부를 반환하고 교체 전에 기다린다. IndexedDB를 쓸 수 없으면 별도 localStorage 키 등에 복구본을 만든다. 복구본을 남길 수 없으면 기존 진행을 유지하고 화면에 이유를 전달한다. [src/storage.ts:138](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/storage.ts#L138) · [src/main.ts:236](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/main.ts#L236) · [src/main.ts:245](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/main.ts#L245) · [src/ui/ui.ts:890](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/ui/ui.ts#L890) · [src/ui/ui.ts:900](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/ui/ui.ts#L900)

### 4.3 [중간] 탭 소유권을 확인하기 전에 직전 진행 사본을 덮을 수 있다

코드 확인. 일반 저장은 `owns()`를 다시 검사한다. 반면 진행 교체는 다른 탭이 소유권을 가져갔어도 `storage` 이벤트를 아직 받지 않은 상태(`yielded === false`)에서 `keepBefore()`부터 호출한다. 뒤이은 `saveState()`가 소유권 불일치를 발견해 주 저장본 쓰기를 막아도 직전 사본 쓰기는 이미 요청됐다.

**수정 방법**  교체 시작 시 소유권을 검사하고, 비동기 복구본 쓰기 뒤에도 다시 확인한다. 소유권을 잃은 교체 요청이 주 저장본이나 직전 사본을 갱신하지 않도록 두 쓰기를 조정한다. [src/main.ts:223](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/main.ts#L223) · [src/main.ts:238](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/main.ts#L238) · [src/main.ts:245](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/main.ts#L245) · [src/owner.ts:63](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/owner.ts#L63)

### 4.4 [중간] 새로고침 직후마다 10분 예비본의 보존 간격이 초기화된다

코드 확인. `lastBackup`은 모듈이 열릴 때마다 0이다. 같은 브라우저에서 1분 간격으로 다시 열어도 각 세션의 첫 저장이 예비본을 교체한다. 쓰기가 실패해도 성공을 확인하기 전에 `lastBackup`을 올려 다음 10분간 재시도를 건너뛴다.

**수정 방법**  기존 예비본의 `savedAt` 또는 저장소에 기록한 마지막 성공 시각으로 간격을 판단하고, 예비본 트랜잭션이 완료된 뒤에 시각을 갱신한다. [src/storage.ts:18](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/storage.ts#L18) · [src/storage.ts:118](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/storage.ts#L118) · [src/storage.ts:130](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/storage.ts#L130)

### 4.5 [낮음] 환경음 요청이 한 번 실패하면 같은 장면에서 재생을 회복하지 못한다

코드 확인. HTTP 실패나 디코딩 오류 뒤에 `want`는 같은 이름, `bed.buffer`는 `null`로 남는다. 네트워크가 회복돼도 같은 이름의 `set()`은 즉시 반환한다. 그동안 타이머는 계속 깨어서 빈 버퍼를 확인한다. 장면을 바꾸거나 음향을 껐다 켜야 새 요청이 생긴다.

**수정 방법**  오류 시 해당 재생 타이머를 정리하고 다시 받을 수 있는 상태로 바꾼다. 장면이 유지될 때는 간격을 늘려 제한적으로 재시도한다. [src/ambience.ts:99](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/ambience.ts#L99) · [src/ambience.ts:114](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/ambience.ts#L114) · [src/ambience.ts:120](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/ambience.ts#L120) · [src/ambience.ts:138](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/ambience.ts#L138) · [src/sound.ts:620](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/sound.ts#L620)

## 5. `tools/`, 테스트, 빌드·CI

### 5.1 [중간] 소리 가공이 실패하면 기존 배포 자산과 목록이 어긋난다

코드 확인. 효과음·환경음·음악 스크립트 모두 기존 출력 폴더를 먼저 지운다. 후속 ffmpeg 실행이 실패하면 파일은 비거나 일부만 남고, 끝에서 갱신하는 JSON에는 이전 목록이 남는다. 기존 효과음·환경음·음악 단위 테스트는 목록에 있는 이름의 파일 존재를 검사한다. 변환 도중의 실패와 이전 출력 복원은 검사하지 않았다.

**수정 방법**  원본과 도구를 확인한 뒤 임시 폴더에서 전부 변환한다. 성공한 묶음과 목록만 교체하고, 기존 자산 검사에 변환 및 교체 실패의 회귀 테스트를 더한다. [tools/sfx/process.ts:101](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/tools/sfx/process.ts#L101) · [tools/sfx/process.ts:131](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/tools/sfx/process.ts#L131) · [tools/sfx/ambience.ts:40](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/tools/sfx/ambience.ts#L40) · [tools/sfx/music.ts:53](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/tools/sfx/music.ts#L53) · [.github/workflows/ci.yml:19](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/.github/workflows/ci.yml#L19)

### 5.2 [중간] CI가 실제 시작·저장·키보드 경로를 실행하지 않는다

코드와 실행 확인. PR 검사에는 `vitest run`과 정적 빌드가 있다. 정상 2판 이전과 저장 왕복 테스트는 있지만 `boot()`, `storage.ts`, 설정 DOM을 연결하는 테스트가 없다. 이번에 487개가 통과한 같은 커밋에서 설정 포커스 이탈과 저장 사본 선택 오류를 각각 재현했다.

**수정 방법**  저장소 테스트에 최신 후보 거절, 일시 읽기 실패, 복구본 쓰기 실패를 추가한다. 빌드 결과를 여는 브라우저 테스트 한 건에서 시작·자동 저장·재접속과 설정의 키보드 이동을 검증해 PR 검사에 포함한다. [.github/workflows/ci.yml:19](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/.github/workflows/ci.yml#L19) · [package.json:8](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/package.json#L8) · [src/core/save.test.ts:96](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/core/save.test.ts#L96) · [src/main.ts:70](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/main.ts#L70)

### 5.3 [낮음] 시뮬레이터가 실행하지 않은 봇과 도달하지 못한 목표를 비교 결과로 출력한다

명령 재현. `BOTS=2`, `HOURS=0.01`로 `npm run sim`을 실행하면 두 봇만 돌고도 심법 봇 등 나머지 결과가 ‘닿지 못함’으로 나온다. 목표 시간의 `Infinity / Infinity`는 `NaN배`로, 검법 봇 비교는 ‘아니오’로 출력됐다. 이 설정에서는 검법 봇을 실행하지 않았다.

**수정 방법**  실행한 봇만 결과에 넣고, 두 도달 시각이 모두 유한할 때만 비율이나 순위를 출력한다. 시간 한도 전에 끝난 비교에는 ‘비교 불가’를 표시한다. [tools/sim/run.ts:424](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/tools/sim/run.ts#L424) · [tools/sim/run.ts:431](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/tools/sim/run.ts#L431) · [tools/sim/run.ts:448](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/tools/sim/run.ts#L448) · [tools/sim/run.ts:463](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/tools/sim/run.ts#L463)

## 6. 영역을 가로지르는 문제 — 규칙 경계, 중복 계산, 죽은 코드

### 6.1 [중간] 폐관 뒤 자동 비무의 휴식 시간이 화면의 반환값에 달려 있다

코어 실행과 코드 확인. 새 상태에 `G.seclude(s, 601)`을 호출하면 `rest`는 0이다. 브라우저는 같은 보고서를 받은 `ui.onSeclusion()`이 참이면 `rest`를 2.4초로 바꾼 뒤 저장한다. 결과적으로 복귀 화면 표시 여부가 다음 자동 비무 시점을 바꾸며, 코어만 사용하는 테스트와 봇에는 이 규칙이 적용되지 않는다.

**수정 방법**  복귀 후 휴식이 게임 규칙이면 `G.seclude()`에서 임계값과 휴식 시간을 적용하고 UI는 보고서를 그린다. 걷는 장면에만 필요한 시간이라면 무대 타이머에 둔다. [src/core/game.ts:2572](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/core/game.ts#L2572) · [src/core/balance.ts:462](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/core/balance.ts#L462) · [src/main.ts:318](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/main.ts#L318) · [src/ui/ui.ts:3437](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/ui/ui.ts#L3437)

### 6.2 [중간] 선계 제자 영입 카드가 분파 배수를 빠뜨려 향화 증가량을 적게 표시한다

코어 수치와 UI 식을 대조했다. 복속 문파 3곳·분파 3곳이면 카드에는 제자 한 명당 초당 `+0.04`로 표시된다. 같은 상태에서 제자 한 명을 늘려 `incenseRate()`의 전후 차이를 재면 `+0.10`이다. 카드가 복속 배수만 복사했고 실제 생산에는 분파 배수 2.5가 더 곱해진다.

**수정 방법**  분파를 포함한 ‘제자 한 명당 향화’를 코어 순수 함수로 제공하고 총수입과 영입 카드가 공유한다. 문파 셈에서 배수 적용 전 수치를 보여 줄 때는 바탕 수입이라고 표시한다. [src/ui/ui.ts:2433](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/ui/ui.ts#L2433) · [src/ui/sectcalc.ts:24](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/ui/sectcalc.ts#L24) · [src/core/game.ts:1532](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/core/game.ts#L1532) · [src/core/game.ts:1739](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/core/game.ts#L1739)

### 6.3 [낮음] 주인공 생산량 표시를 옮긴 뒤 빈 요소와 갱신 코드가 남았다

코드 확인. `hero-rate`는 내용이 없는 `span`으로 생성되고 유일한 갱신은 빈 문자열 쓰기다. 실제 생산량은 초상 띠와 계산표에 그린다. 이제는 표시할 값이 없는데도 패널 갱신 시 요소를 찾고 전용 CSS를 유지한다.

**수정 방법**  빈 요소와 조회, 전용 CSS를 함께 제거한다. [src/ui/ui.ts:496](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/ui/ui.ts#L496) · [src/ui/ui.ts:3097](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/ui/ui.ts#L3097) · [src/ui/ui.ts:3116](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/ui/ui.ts#L3116) · [src/ui/style.css:538](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/ui/style.css#L538)

## 확인 필요

- **프레임 시간과 실제 메모리 점유.** 2.3과 3.2의 수치는 브라우저 호출 횟수다. 3.1의 21.1 MiB는 픽셀 크기로 계산한 값이다. 사용자 기기의 프레임 지연이나 GPU·프로세스 메모리 증가량을 정량화하려면 같은 저장·같은 장면에서 프레임 시간과 메모리를 측정해야 한다. [src/main.ts:389](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/main.ts#L389) · [src/stage/stage.ts:709](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/src/stage/stage.ts#L709)
- **미리보기 실패 시 운영판 배포 정책.** 워크플로 조건상 운영 빌드가 통과해도 선택된 미리보기 빌드가 실패하면 Pages 배포를 건너뛴다. 두 판을 반드시 함께 배포할지는 문서에서 확인하지 못했다. 운영판을 독립적으로 배포해야 한다면 마지막으로 성공한 미리보기를 재사용하거나 배포 조건을 분리할 수 있다. 원격 Actions 실행과 실제 배포는 이번 검토 범위에서 실행하지 않았다. [.github/workflows/deploy.yml:94](https://github.com/codemaniaaa/murim-sect/blob/336bea8d385def0b6455026b6b3565fadde1aa3d/.github/workflows/deploy.yml#L94)
