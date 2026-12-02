# 무림 문파 플레이어 문구 검수

가장 자주 보인 문제는 **화면 설명과 실제 행동·조건 사이의 차이**다. 예를 들어 설정은 붉은 점을 구매 표시라고 설명하지만, 비무에서는 도전 기회, 기록에서는 읽지 않은 소식도 뜻한다. 길잡이의 ‘전체가 2배’도 속도까지 오른다고 오해하게 한다. 먼저 바로잡을 곳은 첫 길잡이, 환생 전에 잃는 재화 안내, 등선 뒤에도 하계 이름으로 남는 기록이다.

| 대표 문제 | 항목 수 | 대표 사례 |
| --- | ---: | --- |
| 행동·조건·효과 설명 | 28 | 환생 때 사라지는 명성 누락, 폐관 보너스를 합계와 별도 보상처럼 표시 |
| 문장·조사·문체 | 20 | ‘영근 2이’, ‘1.00조을’, 같은 제작 행동의 ‘벼리기’와 ‘벼린다’ |
| 용어·이름·세계관 | 19 | 태청결의 초식에 ‘심법’ 표기, 영력과 영력 생산 혼용 |
| 숫자·단위 | 15 | 초당 0.01을 0.0으로 표시, 같은 보유량에 1000과 1,000 혼용 |

총 **82건** 중 **확실한 오류 28건**, **취향·명료성 제안 54건**이다. 같은 원인과 수정 원칙을 공유하는 여러 화면은 한 건으로 셌다. 화면 길이는 모든 항목에서 별도로 비교했다.

### 용어를 통일할 곳

| 현재 쓰이는 표기들 | 제안 표기 | 적용할 곳 |
| --- | --- | --- |
| 심법·검법·신법·호체공 / 태청결·어검술·둔술·금신결 / 공법 | 선계의 개별 이름은 **태청결·어검술·둔술·금신결**, 넷을 아우를 때는 **공법** | 초식 기록, 생산의 셈, 비무 도움말. 하계에서는 기존 무공명을 쓴다. |
| 영력 / 영력 생산, 내공 / 내공 생산 | 보유량은 **영력·내공**, 생산에 붙는 배수는 **영력 생산·내공 생산** | 금제·영근·호흡 가속·문파 효과 |
| 선방 제일 / 선방 1위 | **선방 1위** | 정상 카드, 초상 띠, 행동 단추. 하계 칭호인 천하제일은 별개다. |
| 법보 5점 / 법보 6점 | **법보**(선부 진열판), **법보(호심경 포함)**(강호 기록) | 다섯 점의 제작 법보와 별도로 벼리는 호신 법보의 집계 |
| 영천수 / 남은 영천수 | 누적은 **길어 온 영천수**, 재고는 **남은 영천수** | 강호 기록, 선계 비고, 연단로 |
| 천겁 자동 / 저절로 / 천겁을 저절로 넘게 | 해금 이름은 **천겁 자동 넘기기**, 천겁 카드 안에서는 **자동** | 다음 해금, 해금 알림, 체크 칸 |
| 분신에게 맡긴다 / 문파를 맡긴다 | **분신에게 문파 맡기기** | 같은 설정을 바꾸는 문파·선부의 체크 칸 |
| 호신 법보 / 호심경 | 종류는 **호신 법보**, 제작 목표는 **호심경** | 대승 해금 안내와 제작 칸 |
| 깊은 폐관 / 폐관 수련 / 폐관실의 덤 | 일반 명칭은 **폐관 수련**, 10분을 넘긴 구간은 **깊은 폐관 수련**, 추가분은 **폐관실 몫** | 설정, 전각, 복귀 족자 |
| 회 / 번, 향화 초당 / 초당 향화, 벼린다 / 벼리기 | **번**, **초당 향화**, 제작 단추는 **벼리기** | 저장과 기록, 문파와 선부, 대장간과 선부 |

**용어집에 독립 표제가 없는 반복어**로는 ‘타통’, ‘자동 출전·자동 출정’, ‘깊은 폐관’, 금제 이름 ‘봉수·봉보·봉단·봉근·봉골’이 있다. ‘타통’은 경맥을 뚫는 일, ‘출전’은 무림대회 참가, ‘출정’은 맞수 문파 공략이다. 첫 안내에서 이 차이를 풀어 주고, 금제 이름은 기존 ‘금제 수련’ 표제 아래 봉하는 대상과 짝지으면 된다. [용어집](glossary.md)

### 표 읽는 법

1.40.12에서 아래 82건을 반영했다. 표의 현재 문구와 소스 줄 번호는 검수 당시 판을 가리킨다. 반영한 빌드에서 505개 시험과 저장·복구 브라우저 검사를 통과했다. 아래 다섯 화면 크기에서 다음 상대, 환생 카드, 초당 향화, 영수 구매와 마지막 해금 줄을 확인했다.

기준은 `text-review` 브랜치의 `cdb5c79`이다. **오류**는 실제 수치·조건과 어긋나거나 조사 결합이 잘못된 경우다. **취향**은 원문도 성립하지만 더 분명하거나 장면에 어울리는 대안이 있는 경우다. 서술·기록은 ‘~다’, 수량·상태는 명사형, 설정 작업은 ‘~하기’가 자연스럽다. 전 장면에서 존댓말과 반말이 섞이는 문제는 발견하지 못했다.

현재 문구는 문제가 생기는 구절이나 화면에서 결합한 한 줄이다. 변하는 수는 예시값을 넣었고 `{값}`은 표시 가격이다. 파일 링크는 원문이나 해당 상태를 결정하는 줄을 가리킨다. 길이 열은 **표에 인용한 구절끼리** 공백·문장부호를 포함해 센 값이다. ‘증가’는 해당 자리의 줄바꿈·말줄임을 확인할 후보라는 뜻이다. 다음 해금 줄의 실측값은 마지막 표에 있다.

## 행동·조건·효과 설명

| 판정 | 파일과 줄 | 현재 문구 | 문제 | 제안 문구 | 길이(자)·자리 |
| --- | --- | --- | --- | --- | --- |
| **오류** | [src/ui/guide.ts:68](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/guide.ts#L68)<br>[src/ui/ui.ts:1917](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L1917) | 내공과 명성이 차면 다음 경지로 넘어간다. 경지가 오르면 전체가 2배가 된다 | 첫 돌파는 삼류 초입에서 삼류 숙련으로 간다. 경지 배수는 생산·공격·체력에 붙고 속도에는 붙지 않는다. 돌파 기록의 ‘전체 배수’도 같은 문제다. | 내공과 명성을 채워 돌파하면 내공 생산과 공격·체력이 2배가 된다 | 42→36 · 길잡이 |
| **오류** | [src/ui/ui.ts:779](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L779) | 책갈피의 붉은 점은 지금 살 수 있는 것이 있다는 표시다. | 도전할 수 있는 비무, 보낼 수 있는 탐험대, 읽지 않은 기록에도 점이 찍힌다(3202~3226행). | 붉은 점은 할 일이나 새 기록이 있다는 뜻이다. | 32→26 · 도움말 |
| **오류** | [src/ui/ui.ts:780](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L780) | 잠긴 책갈피를 눌러도 보인다. | 돌파 줄의 해금 풀이와 잠긴 책갈피의 개방 조건은 다르다. 뒤쪽 자물쇠는 조건도 감춘다(3281~3290행). | 다음에 열릴 책갈피를 누르면 그 조건도 보인다. | 16→26 증가 · 도움말 |
| **오류** | [src/ui/ui.ts:782](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L782) | 진 까닭은 비무 책갈피에 적힌다. | 비무 책갈피는 다음 상대와 지금 겨룰 때의 예측을 보여 준다(2280~2291행). 방금 진 이유는 기록 책갈피에 남는다(2115~2116행). | 진 까닭은 기록 책갈피에서 본다. | 18→18 · 도움말 |
| **오류** | [src/ui/ui.ts:783](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L783) | 환골탈태, 등선, 천겁, 금제, 처음부터처럼 되돌릴 수 없는 일은 단추를 두 번 눌러야 한다. | ‘처음부터’는 직전 진행을 복구할 수 있고 금제도 중도 해제가 가능하다. 공통점은 두 번째 누름으로 확정한다는 점이다. | 환골탈태·등선·천겁·금제·처음부터는 ‘확인’을 한 번 더 눌러야 한다. | 52→39 · 도움말 |
| **오류** | [src/ui/ui.ts:911](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L911) | 되풀이할 때마다 새 기능이 하나씩 열린다. | 수련·비무·돌파를 한 바퀴 거쳐도 매번 기능이 열리지는 않는다. 기능마다 개방 조건이 있다. | 조건을 채우면 새 기능이 열린다. | 23→18 · 도움말 |
| **오류** | [src/ui/ui.ts:974](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L974) | 지금 초절정 숙련 | ‘지금’에 현재 경지 대신 최고 도달 경지(s.peak)를 넣는다. 환골탈태 직후에도 높은 경지가 그대로 보인다. | 최고 초절정 숙련 | 9→9 · 잠긴 책갈피 |
| **오류** | [src/ui/nextgoal.ts:32,98](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/nextgoal.ts#L32) | 천하제일이 열린다 | 생사경 대성에 올라 천하오절이 나온 뒤에도 ‘열린다’고 한다. 실제 남은 조건은 강호 서열 1위 승리다. | 천하제일 · 서열 1위 격파 | 9→15 증가 · 다음 해금 |
| **오류** | [src/ui/hero.ts:71](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/hero.ts#L71) | 강호 서열 100위에 도전하고 있다 | 비무가 열렸는지만 확인한다. 대기하거나 앞선 상대와 다시 겨루는 동안에도 다음 상대와 싸우는 중으로 읽힌다. 선방도 같다. | 다음 상대 · 강호 서열 100위 | 19→18 · 초상 띠 |
| **오류** | [src/ui/ui.ts:442,443,459](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L442)<br>[src/core/game.ts:1423,1486,1913](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/core/game.ts#L1423) | 내공 · 무공 · 경지 · 경맥 · 서열 | 세 환생 카드 모두 사라지는 ‘명성’을 빠뜨렸다. 천겁 카드의 서열은 선방이다. 예시는 환골탈태 카드다. | 내공 · 무공 · 경지 · 경맥 · 서열 · 명성 | 22→27 증가 · 딱지 줄 |
| **오류** | [src/ui/ui.ts:2536,2539](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L2536)<br>[src/core/game.ts:2375](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/core/game.ts#L2375) | 레벨마다 +25% | 선계에서도 폐관실이 보이지만 추가 보상은 0이다(core/game.ts 2373~2376행). 하계에서만 적용되는 효과를 선계에서도 약속한다. | 선계에서는 폐관실 효과 없음 | 9→15 증가 · 전각 설명 |
| **오류** | [src/ui/ui.ts:97,1932](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L97)<br>[src/core/game.ts:347](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/core/game.ts#L347) | 초식 반박귀진 2성을 깨쳤다 | 450레벨부터는 마지막 초식의 성취가 오른다. 무공서 풍선말도 ‘다음 초식을 깨치면’이라고만 한다. 450레벨부터는 ‘다음 성에 이르면 효과가 2배가 된다’로 바꾼다. | 반박귀진이 2성에 이르렀다 | 15→14 · 기록 |
| **오류** | [src/ui/ui.ts:2037](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L2037)<br>[src/core/game.ts:1678](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/core/game.ts#L1678) | 백호가 26레벨을 넘겼다. 영수의 공격이 2배가 됐다 | 여러 레벨을 사면 마지막 레벨과 문턱을 넘었는지만 전달한다. 24→26이면 25레벨에서 보너스를 받으며, 한 번에 문턱 둘을 넘길 수도 있다. | 백호가 26레벨이 됐다. 수련으로 공격이 올랐다 | 29→26 · 기록 |
| 취향 | [src/ui/ui.ts:2408,2410](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L2408)<br>[src/core/game.ts:1000](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/core/game.ts#L1000) | 연승 기록마다 내공 생산 ×1.02 | 같은 연승을 다시 기록해도 배수는 오르지 않는다. 지수는 참가 횟수나 기록 갱신 횟수가 아니라 최고 연승 수다. | 최고 연승 1승당 내공 생산 ×1.02 | 19→21 증가 · 무림대회 |
| 취향 | [src/ui/ui.ts:2615](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L2615) | 연단로의 재료 | 영천수는 화로를 만드는 재료처럼 읽힌다. 같은 카드의 2612행은 무엇을 만드는지 정확히 썼다. | 단약의 재료 | 7→6 · 비고 |
| **오류** | [src/ui/ui.ts:3013,3019,3020](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L3013) | 체력 ×2 · 천겁을 버틴다 | 호심경을 벼려도 현재 체력에 따라 쓰러질 수 있다. 같은 칸의 천겁 예측과 충돌한다. | 체력 ×2 · 천겁에 대비 | 15→14 · 호심경 |
| **오류** | [src/ui/ui.ts:3039,3040](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L3039)<br>[src/core/game.ts:1697,1708](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/core/game.ts#L1697) | 은자가 모이는 대로 가장 싼 제자와 전각부터 들인다 | 제자는 영입하고 전각은 증축한다. 분신이 증축하는 건물도 연무장과 표국 두 곳으로 정해져 있다. | 제자 영입과 연무장·표국 증축 중 값이 싼 일부터 한다 | 28→30 증가 · 분신 |
| **오류** | [src/ui/ui.ts:851,1526](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L851) | 막대에서 손을 떼면 그 크기로 한 번 들려준다. | 손을 뗄 때 미리 듣는 대상은 효과음이다. 환경음과 음악 막대도 같은 설명 위에 있다. | 효과음은 막대에서 손을 떼면 한 번 울린다. | 26→24 · 소리 설정 |
| **오류** | [src/ui/ui.ts:782](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L782)<br>[src/ui/ui.ts:2280,2282](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L2280) | 먼저 쓰러지면 호체공을, 시간 안에 못 쓰러뜨리면 검법과 신법을 올린다. | 등선한 뒤에도 도움말이 하계 무공을 가리킨다. 초반에는 호체공·신법이 잠겨 있을 수도 있다. | 먼저 쓰러지면 체력을, 시간이 모자라면 공격이나 속도를 높인다. | 40→35 · 도움말 |
| **오류** | [src/main.ts:373](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/main.ts#L373)<br>[src/owner.ts:22](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/owner.ts#L22) | 저장 공간이 가득 차서 다른 창을 멈추지 못했다. 두 창이 서로의 진행을 덮으니 다른 창을 닫는다 | 창 소유권을 적는 데 실패하면 이 알림이 뜬다. 실패 원인이 용량 부족인지 확인하는 절차는 없다. | 다른 창의 저장을 멈추지 못했다. 진행이 덮어써질 수 있으니 다른 게임 창을 닫는다 | 54→46 · 알림 |
| **오류** | [src/ui/ui.ts:3509,3510](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L3509)<br>[src/core/game.ts:2628,2633](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/core/game.ts#L2628) | 폐관실의 덤 | 폐관실 보너스를 합계에 이미 더한 뒤 바로 아래에 다시 +값으로 보인다. 두 줄을 더하면 보상을 중복 계산한다. | 그중 폐관실 몫 | 6→8 증가 · 복귀 족자 |
| 취향 | [src/ui/guide.ts:77](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/guide.ts#L77)<br>[src/ui/ui.ts:784,3504](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L784)<br>[src/main.ts:377](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/main.ts#L377) | 돌아오면 그동안 쌓인 것을 알려 준다. | 짧게 떠났을 때도 족자가 뜨는 듯하다. 마지막 저장 후 1분부터 복귀분을 정산하고 족자는 10분을 초과한 경우에만 표시한다. | 10분 넘게 비우면 돌아올 때 수련 결과를 보여 준다. | 21→30 증가 · 길잡이 |
| 취향 | [src/ui/ui.ts:884](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L884) | 지금의 진행은 덮어쓴다. | 불러올 파일과 현재 진행을 나란히 보여 주는 확인창이다. 어느 쪽이 어느 쪽을 대체하는지 문장 안에서 밝히면 실수를 줄일 수 있다. | 불러온 진행으로 지금 진행을 바꾼다. | 13→20 증가 · 저장 확인 |
| 취향 | [src/ui/ui.ts:3430](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L3430)<br>[src/ui/guide.ts:43](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/guide.ts#L43) | 30초 동안 내공 ×2 | 가진 내공을 두 배로 만드는 버튼처럼 읽힌다. 30초 동안 바뀌는 값은 초당 생산량이다. 선계에서는 영력이다. | 30초간 생산 ×2 | 12→10 · 행동 단추 |
| 취향 | [src/ui/ui.ts:2421](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L2421) | 0연승 중 | 첫 판 도중에는 아직 이긴 판이 없다. ‘연승 중’은 한 번 이상 이긴 경우에 어울린다. | 첫 판 진행 중 | 5→8 증가 · 무림대회 |
| 취향 | [src/ui/moment.ts:28](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/moment.ts#L28) | 쌓은 내공은 근골로 남고 | 내공을 그대로 물려받는 듯하다. 실제로는 누적 내공에서 얻을 근골을 계산하고 새 몸의 내공은 0에서 시작한다. | 쌓은 내공에 따라 근골을 얻고 | 13→16 증가 · 큰 순간 |
| 취향 | [src/ui/ui.ts:931](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L931) | 어디에도 출시하지 않은, 혼자 즐기려고 만든 게임이다. | 공개 플레이 주소가 있는 게임에서 ‘어디에도 출시하지 않은’은 공개 여부와 스토어 출시 여부를 혼동하게 한다. 만든 이유만 적어도 충분하다. | 혼자 즐기려고 만든 게임이다. | 30→16 · 만든 이들 |
| **오류** | [src/ui/ui.ts:2916,2922](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L2916)<br>[src/core/game.ts:1976](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/core/game.ts#L1976) | 걸면 천겁을 함께 넘긴다 | 도겁에 닿았어도 번개를 버티지 못하면 금제를 걸 수 없다. 현재 경지만 보고 이 문구가 나와 비활성 단추의 이유를 알 수 없다. | 번개 아홉 줄기를 버텨야 금제를 건다 | 13→20 증가 · 금제 안내 |

## 용어·이름·세계관

| 판정 | 파일과 줄 | 현재 문구 | 문제 | 제안 문구 | 길이(자)·자리 |
| --- | --- | --- | --- | --- | --- |
| **오류** | [src/ui/ui.ts:89,1932,2173,3147](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L89)<br>[src/core/balance.ts:657](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/core/balance.ts#L657) | 심법 10레벨. 초식 인기입체를 깨쳤다. | 선계 공법의 초식을 하계 무공 이름으로 기록한다. 태청결의 초당 생산을 보여 주는 셈에서도 계열 전체를 뜻하는 ‘공법’ 대신 ‘태청결’로 짚는다. 책등의 계열명과 표지의 개별 이름은 구별해 읽을 수 있다. | 태청결 10레벨. 초식 인기입체를 깨쳤다. | 22→23 증가 · 기록 |
| **오류** | [src/ui/ui.ts:2832,2902,2905,2913](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L2832)<br>[src/ui/sectcalc.ts:29](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/sectcalc.ts#L29) | 영력이 2배가 된다 | 금제가 늘리는 값은 보유 영력이 아니라 영력 생산이다. 영근·금제의 ‘영력 ×…’, 문파 셈의 ‘내공 +…%’에서도 적용 대상을 생략한다. | 영력 생산이 2배가 된다 | 10→13 증가 · 금제 안내 |
| 취향 | [src/ui/ui.ts:2704](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L2704)<br>[src/core/game.ts:2208](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/core/game.ts#L2208) | 제자 120 × 위명 1.00 | 120 자리에 제자 수가 아니라 연무장 효과를 포함한 전력값이 들어간다. | 제자 전력 120 × 위명 1.00 | 16→19 증가 · 문파 대전 |
| **오류** | [src/ui/ui.ts:3120,3121,2863,2864,2801](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L3120) | 지금 근골 | 환골탈태 카드가 이 제목 아래에 보여 주는 값은 수량이 아니라 생산 배수다. 등선 카드의 같은 제목은 실제 수량이다. 천겁 카드의 ‘지금 선골’도 배수다. | 근골 배수 | 5→5 · 환생 카드 |
| 취향 | [src/ui/record.ts:29](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/record.ts#L29)<br>[src/ui/ui.ts:3049,3068](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L3049)<br>[src/core/balance.ts:742](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/core/balance.ts#L742) | 법보 5/6점 | 강호 기록은 호심경까지 세고 선부 진열판은 다섯 점만 센다. 두 값 모두 맞지만 같은 ‘법보’라는 표제로는 분모의 차이를 설명하지 못한다. | 법보(호심경 포함) 5/6점 | 7→15 증가 · 기록 집계 |
| 취향 | [src/ui/record.ts:27](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/record.ts#L27)<br>[src/ui/ui.ts:2614,3087](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L2614)<br>[src/core/game.ts:1583](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/core/game.ts#L1583) | 영천수 8병 | 기록은 지금까지 길은 수, 선부와 선계 비고는 단약으로 쓴 병을 뺀 수다. 같은 ‘영천수’에 다른 수가 찍힌다. | 길어 온 영천수 8병 | 6→11 증가 · 기록 집계 |
| 취향 | [src/ui/ui.ts:55,459](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L55)<br>[src/ui/nextgoal.ts:124](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/nextgoal.ts#L124) | 천겁을 저절로 넘게 켜 둘 수 있다 | 해금 줄의 ‘천겁 자동’과 카드의 ‘저절로’가 같은 기능이다. 처음 열릴 때는 꺼져 있다. 해금 이름은 ‘천겁 자동 넘기기’, 체크 칸은 ‘자동’으로 줄일 수 있다. | 이제 천겁을 자동으로 넘길 수 있다 | 19→19 · 해금 알림 |
| 취향 | [src/ui/ui.ts:539,674](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L539) | 분신에게 맡긴다 | 문파와 선부에서 같은 설정을 각각 ‘분신에게 맡긴다’, ‘문파를 맡긴다’라고 쓴다. 행위자와 대상을 한 번에 밝힌다. | 분신에게 문파 맡기기 | 8→11 증가 · 체크 칸 |
| 취향 | [src/ui/ui.ts:40,438,3348](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L40)<br>[src/ui/nextgoal.ts:62](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/nextgoal.ts#L62) | 경맥 타통이 열렸다 | 처음 만나는 ‘타통’은 행동 이름만 나온다. 이후 결과 기록(1963행)과 용어집의 경맥 설명에서는 ‘뚫다’를 쓴다. | 이제 경맥을 뚫을 수 있다 | 10→14 증가 · 해금 알림 |
| 취향 | [src/ui/ui.ts:62,3012](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L62)<br>[src/ui/nextgoal.ts:117](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/nextgoal.ts#L117)<br>[src/core/balance.ts:742](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/core/balance.ts#L742) | 천겁이 보인다. 호신 법보를 벼릴 수 있다 | ‘호신 법보’는 종류다. 대승에서 실제로 열리는 물건을 바로 찾아갈 수 있도록 처음부터 호심경을 짚는다. | 천겁에 대비해 호심경을 벼릴 수 있다 | 23→20 · 해금 알림 |
| 취향 | [src/ui/ui.ts:2370](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L2370)<br>[src/ui/hero.ts:68](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/hero.ts#L68) | 선방 제일 | 선협 정상 카드에서만 쓰는 칭호다. 같은 성취가 도전 단추와 초상 띠에는 ‘선방 1위’로 나온다. | 선방 1위 | 5→5 · 정상 카드 |
| 취향 | [src/ui/ui.ts:2536,3510](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L2536)<br>[src/ui/guide.ts:77](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/guide.ts#L77) | 깊은 폐관의 내공 | ‘폐관 수련’, ‘깊은 폐관’, ‘폐관실의 덤’은 시간 조건과 보너스의 관계를 처음 보는 사람이 연결해야 한다. | 깊은 폐관 수련의 내공 | 9→12 증가 · 폐관실 |
| 취향 | [src/core/balance.ts:775,776,777,778](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/core/balance.ts#L775)<br>[src/ui/ui.ts:1987,2913](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L1987) | 법보 다섯 점이 듣지 않는다 | 약이 ‘듣다’는 자연스럽지만 법보·영근·선골까지 같은 동사를 쓰면 봉인되는 효과가 불분명하다. 단약은 복용량이 사라진다는 뜻으로 읽히지 않게 한다. | 법보 다섯 점의 효력이 멎는다 | 15→16 증가 · 금제 풀이 |
| 취향 | [src/core/balance.ts:490](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/core/balance.ts#L490) | 한옥 방석 | 그림은 옥빛 돌을 깎아 만든 방석이다. 이름만 보면 전통 가옥에 놓는 방석으로도 읽힌다. ‘한옥’의 한자가 따로 제시되지 않아 재질만 살린다. | 옥돌 방석 | 5→5 · 유물 진열판 |
| 취향 | [src/core/balance.ts:494](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/core/balance.ts#L494) | 금사 조끼 | 그림은 금실로 짠 소매 없는 옷이다. 구어적인 ‘조끼’의 인상이 거슬릴 때만 고른다. | 금사 배자 | 5→5 · 유물 진열판 |
| 취향 | [src/ui/ui.ts:2518](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L2518) | 복용 중 | 이미 한 번 먹은 약의 효과가 지속되는 상태다. 여러 번 복용하는 과정처럼 읽힐 수 있다. | 약효 지속 중 | 4→7 증가 · 약방 |
| 취향 | [src/ui/ui.ts:2615](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L2615) | 선계의 영력에는 닿지 않는다 | 재료를 어디서 쓸지보다 추상적인 ‘닿다’가 먼저 보인다. 금단 전까지만 나오는 문구다. | 금단부터 단약 재료로 쓴다 | 15→14 · 비고 |
| 취향 | [src/ui/nextgoal.ts:89](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/nextgoal.ts#L89)<br>[src/ui/ui.ts:51,438](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L51) | 아홉째 경맥이고, 경맥이 저절로 뚫리게 된다 | 용어집에서는 생사현관을 팔맥 다음의 아홉째 ‘자리’로 설명한다. 팔맥에 또 하나의 맥이 있는 듯한 표현이고, 함께 열리는 자동 타통도 구별하기 어렵다. | 팔맥 다음에 뚫는 자리다. 자동 타통도 열린다 | 24→25 증가 · 해금 풀이 |
| 취향 | [src/ui/ui.ts:50,52,518,602](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L50)<br>[src/ui/nextgoal.ts:86,92](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/nextgoal.ts#L86) | 자동 출정이 열렸다 | ‘자동 출전’은 무림대회, ‘자동 출정’은 문파 대전이다. 한 글자 차이다. 무림대회 해금 알림처럼 대전의 첫 알림에도 활동 이름을 붙인다. | 문파 대전 자동 출정이 열렸다 | 10→16 증가 · 해금 알림 |

## 문장·조사·문체

| 판정 | 파일과 줄 | 현재 문구 | 문제 | 제안 문구 | 길이(자)·자리 |
| --- | --- | --- | --- | --- | --- |
| **오류** | [src/ui/ui.ts:1974](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L1974)<br>[src/core/game.ts:1438](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/core/game.ts#L1438) | 근골이 굳어 영근 2이 됐다 | 영근 값 뒤의 ‘이’를 고정했다. 2는 ‘이’로 읽어 받침이 없다. 뒤에 오는 수에 조사가 붙지 않게 한다. | 근골이 굳어 영근이 됐다. 영근 +2 | 15→20 증가 · 기록 |
| **오류** | [src/ui/ui.ts:3376](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L3376)<br>[src/core/format.ts:17](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/core/format.ts#L17) | 기연. 누르면 내공 1.00조을 얻는다. | 단위가 ‘조’로 끝나도 ‘을’을 붙인다. 숫자·지수 표기까지 한 가지 문장으로 처리할 수 있다. | 기연을 누르면 얻는 내공은 1.00조다. | 22→22 · 풍선말 |
| **오류** | [src/ui/ui.ts:1761,1796,1797](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L1761)<br>[src/ui/nextgoal.ts:16](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/nextgoal.ts#L16) | 수련1를 불러왔다 | 조사 함수는 끝 한글의 받침만 본다. 사용자가 확장자 없이 ‘수련1’이라는 이름으로 저장한 파일을 열면 ‘일’ 뒤에도 ‘를’이 온다. 파일명 앞에서 문장을 마치면 된다. | 불러온 파일 · 수련1 | 9→12 증가 · 저장 결과 |
| 취향 | [src/ui/ui.ts:1761](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L1761) | 파일로 받기로 받은 것인지 본다 | 단추 이름의 끝 ‘받기’와 서술어 ‘받은’이 겹쳐 오류 복구 방법을 읽기 어렵다. | ‘파일로 받기’로 저장한 파일인지 확인한다 | 17→23 증가 · 저장 오류 |
| **오류** | [src/ui/ui.ts:873,1737,1773](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L873) | 글자를 아래 칸에 골라 두었다. 직접 복사한다 | ‘글자를 고르다’가 텍스트를 선택했다는 뜻으로 잘 읽히지 않는다. 넓은 화면에서는 복사할 칸도 아래가 아닌 옆 칸이다. | 저장 내용을 선택했다. 직접 복사한다 | 25→20 · 저장 결과 |
| 취향 | [src/ui/ui.ts:456](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L456) | 제자가 많을수록, 복속시킨 문파가 많을수록 많다. | 무엇이 많아지는지 앞 문장으로 돌아가야 한다. 끝의 ‘많다’까지 같은 말이 세 번 나온다. | 제자와 복속 문파가 많을수록 향화가 더 쌓인다. | 27→26 · 영근 풀이 |
| 취향 | [src/ui/ui.ts:2812](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L2812) | 영근은 넘을 때의 근골의 자릿수다 | 무엇을 넘는지 생략했고 ‘의’가 이어진다. | 등선할 때 근골의 자릿수만큼 영근을 얻는다 | 18→23 증가 · 풍선말 |
| 취향 | [src/ui/nextgoal.ts:130](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/nextgoal.ts#L130) | 마지막 벽은 천겁으로 선골을 쌓거나 금제를 넘겨서 넘는다 | 벽과 금제에 ‘넘다’를 거듭 쓴다. 마지막 상대를 이기기 위한 행동으로 마무리한다. | 선골을 쌓거나 금제를 마치면 마지막 싸움에 힘이 된다 | 31→29 · 해금 풀이 |
| 취향 | [src/ui/nextgoal.ts:108](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/nextgoal.ts#L108)<br>[src/ui/ui.ts:2986](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L2986) | 비무에서 함께 때린다 | ‘때린다’보다 영수와 함께 싸운다는 표현이 해당 장면에 어울린다. 선부의 짧은 덧말도 ‘함께 싸운다’로 맞춘다. | 비무에서 함께 싸운다 | 11→11 · 해금 풀이 |
| 취향 | [src/ui/nextgoal.ts:111](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/nextgoal.ts#L111)<br>[src/ui/ui.ts:3039](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L3039) | 하계 문파를 굴리는 중 | ‘문파를 굴리다’는 분신이 문파를 돌본다는 설명에 비해 구어적이다. | 하계 문파를 돌보는 중 | 12→12 · 분신 상태 |
| 취향 | [src/ui/nextgoal.ts:83](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/nextgoal.ts#L83) | 돌파와 비동 탐험이 알아서 돈다 | 돌파와 탐험을 기계 동작처럼 표현했다. 자동화를 켜야 한다는 뜻도 흐리다. | 돌파와 비동 탐험을 자동으로 맡길 수 있다 | 17→23 증가 · 해금 풀이 |
| 취향 | [src/ui/elsewhere.ts:14,15](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/elsewhere.ts#L14) | 같은 진행을 두 창에서 함께 돌리면 저장이 서로를 덮는다. | ‘함께 돌리다’와 ‘저장이 서로를 덮다’가 기술 문장을 그대로 옮긴 듯하다. | 두 창에서 동시에 수련하면 한쪽 진행이 덮어써질 수 있다. | 32→32 · 다른 창 안내 |
| 취향 | [src/ui/title.ts:56](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/title.ts#L56) | 입문한다 | 같은 시작 단추가 저장 유무에 따라 ‘입문한다’와 ‘이어 하기’로 끝맺음을 바꾼다. 기존 ‘이어 하기’와 형태를 맞춘다. | 입문하기 | 4→4 · 타이틀 단추 |
| 취향 | [src/ui/ui.ts:2503,3024,3064](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L2503) | 벼린다 · 향화 | 같은 제작 행동이 대장간에서는 ‘벼리기’, 선부의 법보와 호심경에서는 ‘벼린다’다. 재화 이름과 값은 그대로 읽히게 한다. | 벼리기 · 향화 | 8→8 · 제작 단추 |
| 취향 | [src/ui/ui.ts:486,905](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L486)<br>[src/ui/moment.ts:93](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/moment.ts#L93)<br>[src/ui/ending.ts:94,95](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ending.ts#L94) | 끝맺음 다시 본다 | 반복해서 여는 메뉴는 ‘닫기’·‘불러오기’와 같은 행동 이름으로 읽을 수 있다. 장면 속 서술형 선택인 ‘수련을 잇는다’는 그 장면의 목소리로 어울린다. | 끝맺음 다시 보기 | 9→9 · 주인공 단추 |
| 취향 | [src/ui/nextgoal.ts:77](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/nextgoal.ts#L77) | 쉬지 않고 겨뤄 몇 연승까지 가는지 본다 | ‘몇 연승까지 가는지 본다’는 시험 삼아 해 보는 말에 가깝다. 대회의 목적을 직접 말한다. | 쉬지 않고 겨뤄 연승 기록에 도전한다 | 22→20 · 해금 풀이 |
| 취향 | [src/ui/ending.ts:64](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ending.ts#L64)<br>[src/main.ts:207](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/main.ts#L207)<br>[src/ui/title.ts:57](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/title.ts#L57)<br>[src/ui/ui.ts:2002,2074,3425](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L2002) | 플레이 12시간 만에 | 설정·저장에서 ‘플레이 시간’은 알아보기 쉽지만, 끝맺음과 큰 순간에 ‘플레이 … 만에/째’가 오면 장면의 서술과 어조가 달라진다. 큰 순간에는 ‘입문 후 12시간’처럼 쓸 수 있다. | 입문한 지 12시간 만에 | 11→13 증가 · 끝맺음 |
| 취향 | [src/ui/nextgoal.ts:135](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/nextgoal.ts#L135)<br>[src/ui/ending.ts:55](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ending.ts#L55) | 선협편의 끝 · 문 너머는 아직 없다 | 모든 금제를 마친 뒤에는 무엇을 더 할 수 있는지 알려 주면 ‘없다’보다 분명하다. 끝맺음에서도 수련이 이어진다고 한다. | 선협편의 끝 · 수련은 이어진다 | 20→17 · 다음 해금 |
| 취향 | [src/ui/ui.ts:2574,2642](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L2574) | 해독에 10분. 자리를 비워도 이어진다 | 조사 ‘에’ 뒤에 시간만 남아 문장이 끊긴다. 탐험 시간도 같은 틀이다. | 해독에는 10분이 걸린다. 자리를 비워도 이어진다 | 21→27 증가 · 장경각 |
| 취향 | [src/main.ts:87](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/main.ts#L87) | 저장소를 읽을 수 없다. 저장소가 준비되면 다시 시도한다. | 언제 ‘준비’되는지는 화면에 나타나지 않는다. 오류 바로 아래에 있는 실제 단추로 안내한다. | 저장소를 읽을 수 없다. 잠시 뒤 ‘다시 읽기’를 누른다. | 32→32 · 시작 오류 |

## 숫자·단위

| 판정 | 파일과 줄 | 현재 문구 | 문제 | 제안 문구 | 길이(자)·자리 |
| --- | --- | --- | --- | --- | --- |
| 취향 | [src/ui/ui.ts:3001,3004](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L3001)<br>[src/core/game.ts:1663](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/core/game.ts#L1663) | 기른다 +10 · {값} | 10은 영수의 레벨 증가, {값}은 소비할 영력이다. 이 칸에는 무공서에 있는 재화 도장도 없다. | 10레벨 기르기 · 영력 {값} | 13→17 증가 · 영수 단추 |
| 취향 | [src/ui/ui.ts:2466,2450](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L2466)<br>[src/ui/sectcalc.ts:27](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/sectcalc.ts#L27)<br>[src/ui/record.ts:24](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/record.ts#L24) | 1000명 | 제자 총수와 기록에는 큰 수 표기를 쓰지만 계층별 보유 수와 문파의 셈에는 원시 정수를 넣는다. 1,000부터 쉼표 유무가 갈린다. | 1,000명 | 5→6 증가 · 제자 수 |
| 취향 | [src/ui/ui.ts:2020,3082](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L2020)<br>[src/ui/record.ts:30](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/record.ts#L30) | 단약 1000알 | 선부와 기록에서 같은 단약 수를 각각 1000알, 1,000알로 읽는다. 영천수 병수(2614·3087행)에도 같은 차이가 있다. | 단약 1,000알 | 8→9 증가 · 선부 |
| 취향 | [src/ui/savecard.ts:11](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/savecard.ts#L11)<br>[src/ui/record.ts:22,32](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/record.ts#L22)<br>[src/ui/ui.ts:3527](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L3527) | 환골탈태 3회 | 같은 환골탈태 횟수가 기록에서는 ‘3번’이다. 천겁 횟수도 ‘번’이므로 같은 집계에 맞춘다. | 환골탈태 3번 | 7→7 · 저장 요약 |
| 취향 | [src/ui/ui.ts:2325,2326](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L2325) | 남은 상대 1 · 마지막 상대다 | 서열표 안의 ‘천하오절 5명’과 달리 남은 상대 수에서만 사람을 세는 말이 빠졌다. 1명일 때는 뒷말과도 겹친다. | 마지막 상대 1명 | 17→9 · 서열표 |
| 취향 | [src/ui/record.ts:33](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/record.ts#L33)<br>[src/ui/nextgoal.ts:133](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/nextgoal.ts#L133)<br>[src/ui/ending.ts:55](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ending.ts#L55) | 금제 3/5 | 기록에서는 유물·법보·분파 등에 단위를 붙이지만 금제만 분수로 끝낸다. 남은 금제를 세는 장면은 ‘개’를 쓴다. | 금제 3/5개 | 6→7 증가 · 기록 집계 |
| 취향 | [src/ui/ui.ts:1897,2110,2747,3145](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L1897) | ×2.0 | 도장·기록에서는 ×2 또는 ×2.0, 생산 내역에서는 ×2.00이다. 같은 정수 배수는 짧게 적고, 1.02나 1.05처럼 차이를 나타내는 자리는 살린다. | ×2 | 4→2 · 배수 |
| 취향 | [src/ui/ui.ts:2478,3042](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L2478)<br>[src/ui/sectcalc.ts:28,35](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/sectcalc.ts#L28) | 한 명당 향화 초당 +0.01 | 같은 수입의 시간 단위가 ‘향화 초당’과 ‘초당 향화’ 두 순서로 나온다. ‘바탕 향화’에도 초당 수입임을 밝혀 준다. | 한 명당 초당 향화 +0.01 | 16→16 · 문파 |
| **오류** | [src/ui/ui.ts:2824](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L2824)<br>[src/ui/sectcalc.ts:35](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/sectcalc.ts#L35)<br>[src/core/format.ts:87](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/core/format.ts#L87)<br>[src/core/game.ts:1530](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/core/game.ts#L1530) | 초당 +0.0 | 제자 1명, 복속 문파·분파가 없는 선계의 수입은 초당 0.01이다. 0.1 미만을 소수 첫째 자리에서 버리면 수입이 없는 것으로 보인다. | 초당 +0.01 | 7→8 증가 · 재화 줄 |
| 취향 | [src/ui/ui.ts:2682,2027](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L2682)<br>[src/core/game.ts:1744](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/core/game.ts#L1744) | 세우면 향화 +50% | 분파가 두 곳이 되면 향화 생산 배수가 1.5에서 2로 오른다. 매번 직전 수입에서 50%씩 늘어난다는 해석을 막는다. 아래는 둘째 분파다. | 향화 생산 ×1.5 → ×2 | 11→15 증가 · 하계 분파 |
| 취향 | [src/core/balance.ts:608](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/core/balance.ts#L608)<br>[src/core/game.ts:786](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/core/game.ts#L786)<br>[src/stage/stage.ts:1473](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/stage/stage.ts#L1473) | 십만년 야차 | 오래 묵은 정도를 나이로 읽게 할 때에는 한글로 적은 수와 기간 단위 ‘년’을 띄운다. 고정 칭호로 채택할 여지도 있어 편집 제안으로 둔다. | 십만 년 야차 | 6→7 증가 · 상대 이름패 |
| 취향 | [src/core/format.ts:34](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/core/format.ts#L34)<br>[src/ui/ui.ts:832](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L832) | 조까지만 단위 | 설정의 짧은 단추 ‘조까지만’에 붙는 풍선말이다. 경부터 표기가 어떻게 바뀌는지 예측하기 어렵다. | 조까지 한글 단위, 경부터 지수 | 7→17 증가 · 풍선말 |
| 취향 | [src/ui/ui.ts:3015](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L3015) | 천겁의 번개 아홉 줄기는 피해 1,000 · 지금 체력 900 | 1,000이 한 줄기의 피해인지 아홉 줄기의 합인지 어순만으로는 분명하지 않다. 실제 출력값은 forecast.total이다. | 번개 아홉 줄기의 총피해 1,000 · 현재 체력 900 | 34→31 · 호심경 |
| 취향 | [src/ui/ui.ts:2478](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L2478)<br>[src/ui/sectcalc.ts:29,48](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/sectcalc.ts#L29)<br>[src/core/game.ts:1155](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/core/game.ts#L1155) | 한 명당 내공 생산 +3% | 계층별 효과는 바탕값에 더한다. 제자 영입 때마다 현재 생산량을 3%씩 곱한다고 오해할 수 있다. 수치는 이대 제자 예시다. | 한 명당 문파 배수 +0.03 | 14→16 증가 · 제자 설명 |
| 취향 | [src/ui/ui.ts:3506](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/ui.ts#L3506) | 폐관 수련 12분을 마쳤다. | 지속 시간을 동작과 바로 이어 쓰면 ‘폐관 수련 12분’ 전체가 목적어처럼 들린다. | 12분간 폐관 수련을 했다. | 15→15 · 복귀 기록 |

## 다음 해금 한 줄의 길이

[화면 설계](design/ui.md)와 [길이 상수](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/nextgoal.ts#L37)의 기준은 **한 줄, 본문 최대 21자**다. ‘新’ 도장은 본문 밖의 별도 요소다. 현재 조합에서 ‘자동 돌파와 자동 탐험 · 19단계 뒤’는 정확히 21자다. 다음 표는 도장까지 놓인 실제 돌파 줄에서 본문이 사용할 수 있는 폭과 글이 요구하는 폭을 비교한 결과다.

| 현재 또는 제안 문구 | 글자 수 | 2048×983에서 사용 폭 / 필요 폭 | 500×900에서 사용 폭 / 필요 폭 | 결과 |
| --- | ---: | ---: | ---: | --- |
| 자동 돌파와 자동 탐험 · 19단계 뒤 | 21 | 213 / 213px | 192 / 192px | 현행 한 줄 |
| 검법과 비무 · 심법 24/25레벨 | 19 | 186 / 186px | 169 / 169px | 두 자리 레벨도 한 줄 |
| 천하제일 · 서열 1위 격파 | 15 | 153 / 153px | 139 / 139px | 제안 채택 가능 |
| 천겁 자동 넘기기가 열린다 | 14 | 166 / 166px | 150 / 150px | 바로 다음 단계의 제안 |
| 천겁 자동 넘기기 · 24단계 뒤 | 18 | 182 / 182px | 165 / 165px | 다시 오를 때 두 자리 단계도 한 줄 |
| 선협편의 끝 · 수련은 이어진다 | 17 | 187 / 187px | 170 / 170px | 제안 채택 가능 |

임시 프로필의 Chrome에서 같은 빌드와 글꼴로 2560×1440, 1920×969, 1300×930도 확인했다. 표의 문구는 다섯 크기에서 모두 들어갔다. 후보였던 ‘선협편의 끝 · 문 너머는 아직 미지다’는 21자지만 500px 창에서 본문 폭 200px에 204px이 필요해 제외했다. 글자 수가 같은 문구도 한글·숫자·공백의 구성에 따라 폭이 다르다.

## 검수 범위와 표기 기준

- **화면과 상태** — `src/`의 비시험 소스에서 출력되는 DOM 본문, 버튼·체크 칸, 풍선말·입력 예시, 상태 알림, 캔버스와 CSS로 그리는 글자를 확인했다. 타이틀·길잡이·큰 순간·끝맺음, 책갈피 여덟 개, 해금 전후, 강호 기록·사건 기록, 설정·저장·다른 창·복귀 안내를 포함한다.
- **이름과 설명** — 하계 무공·선계 공법의 초식과 성, 양쪽 경지와 소단계, 강호·선방·무림대회 상대, 제자·전각·병기·비급·경맥, 맞수 문파와 하계 분파, 유물·법보·영수·금제의 데이터와 화면에서 붙는 조사·효과를 함께 봤다. 같은 ‘기록’이라도 머리의 강호 기록은 주요 성취를, 책갈피의 기록은 개별 사건을 보여 준다. 두 ‘문’도 등선의 문과 선계의 문으로 구별한다. [이름·수치 원본](../src/core/balance.ts) · [용어집](glossary.md)
- **숫자와 단위** — 만·억·조부터 무량대수까지의 단위표, 혼합·지수 표기, 쉼표·소수 자리, 배수·백분율, 초당 수입, 초·분·시간, 순위·연승 및 명·권·점·병·알·곳·레벨·성을 확인했다. 수량에 붙인 ‘3명’, ‘30초’, ‘2성’은 간결한 화면 표기로 유지한다. 지수 설정의 `1.23e24`와 도움말의 1.23 × 10²⁴는 같은 수다. [수 표기](../src/core/format.ts) · [기록의 단위](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/ui/record.ts#L20)
- **실측 범위** — 다음 해금 줄은 임시로 문구를 대입해 너비를 쟀다. 다른 화면의 ‘증가’ 표시는 글자 수 비교다. 특히 딱지가 붙는 환생 카드, 제자·영수 구매 단추, 초상 띠와 상대 이름패는 적용 전 실측할 자리다. 캔버스 상대 이름패는 폭이 모자라면 양쪽 이름패를 함께 숨기므로 한 칸 차이도 확인할 필요가 있다. [이름패 표시 조건](https://github.com/codemaniaaa/murim-sect/blob/4f7adfa0a7f27cc2cc52ed01512f5f71bdd4d8ed/src/stage/stage.ts#L2310)

## 2차 검수 (1.40.13)

1차 검수 82건을 반영한 빌드를 열어 화면의 글을 다시 읽고, 줄이 넘어가는 자리를 쟀다. 재현하거나 잰 것만 적는다.

### 줄이 넘어가는 자리

**재는 법.** 밸런스 봇을 돌려 진행 고비마다 저장을 떴다(삼류 초입부터 선계의 문과 금제 다섯까지 39곳). 그 저장을 다섯 화면 크기(2048×983 배율 1.25, 2560×1440, 1920×969, 1300×930, 500×900)에서 열어 책갈피 여덟 개와 강호 기록, 설정 다섯 갈래를 돌았다. 타이틀, 큰 순간 넷, 끝맺음, 복귀 족자, 길잡이, 다른 창 알림, 알림 띠와 기록 줄은 따로 띄워 쟀다. 화면의 글을 글자마다 자리를 재어 줄 수, 낱말 가운데에서 꺾인 줄, 낱말 하나만 남은 끝줄, 말줄임으로 잘린 글, 칸 밖으로 나간 글을 모았다. 캔버스에 그리는 무대의 글은 화면을 찍어 눈으로 봤다.

| 잰 것 | 고치기 전 | 고친 뒤 |
| --- | ---: | --- |
| 낱말 가운데에서 꺾이는 글 | 31종 | 0 |
| 끝줄에 석 자 이하만 남는 글 | 27종 | 9종. 여덟은 비고와 선부 진열판 칸의 값 줄(‘검법의 효과 / ×1.5’)이고 하나는 500 너비의 만든 이들이다 |
| 말줄임으로 잘리는 글 | 선계의 도전 단추 | 0. 머리 줄의 단추 이름은 좁은 창에서 그림만 남기는 설계라 세지 않는다 |
| 칸 밖으로 나가는 글 | 0 | 0 |

| 무엇이 보였나 | 어디 | 고친 것 |
| --- | --- | --- |
| ‘신법으 / 로’, ‘레 / 벨마다’, ‘지 / 금 331명’, ‘붙여 넣는 / 다’, ‘‘확 / 인’’처럼 낱말 가운데가 꺾였다 | 덧말, 비무 예측, 잠긴 책갈피의 조건, 도움말, 금제 카드, 기록 줄 | 문서 전체에 `word-break: keep-all`을 둔다. 줄은 낱말 사이에서만 넘어간다 |
| 끝줄에 낱말 하나만 남았다(‘삼류 대성에 오르면 / 열린다’) | 한두 줄짜리 덧말 | 덧말은 두 줄의 길이를 고르게 나눈다(`text-wrap: balance`). 긴 글은 `pretty`를 쓴다 |
| 가운뎃점이 줄 머리에 오거나, 값이 앞말과 갈렸다(‘향화 생산 / ×1.5’) | 가운뎃점으로 이은 덧말 | 가운뎃점·화살표·배수는 앞말에 붙여 적는다(`tidy`). 토막 가운데에서 갈리면 어색한 덧말 아홉 곳은 가운뎃점 뒤에서만 넘긴다(`dots`) |
| ‘56위 십만 년 귀…’로 잘렸다 | 선계의 도전 단추. 모든 화면 크기 | 글 칸을 6.25rem에서 6.5rem으로 넓혔다. 1차 검수에서 나이를 띄어 적으면서 2px 넘쳤다 |
| ‘선방 56위 십만 년 귀선’ 줄만 성향(‘한 방이 세다’)이 아랫줄로 떨어져 줄 높이가 달랐다 | 선방 서열표. 500 너비를 뺀 네 크기 | 칸 사이를 0.625rem에서 0.5rem으로, 이름과 성향 사이를 0.125rem으로 줄였다. 2px이 모자랐다 |
| ‘병력 6.29억 · 복속시키면 은자 수입 ×2 · 내공 생산 / ×1.5’ | 대전의 다음 맞수 | ‘복속시키면’ 뒤에서 넘겨 ‘병력 6.29억 · 복속시키면 / 은자 수입 ×2 · 내공 생산 ×1.5’가 된다 |

비고와 선부의 진열판 칸은 너비가 좁아 효과가 늘 두 줄이다. 값을 앞말에 붙이면 ‘은자 / 수입 ×2’가 되어 더 어색해서 그대로 뒀다.

### 문구

| 판단 | 위치 | 전 | 뒤 | 까닭 |
| --- | --- | --- | --- | --- |
| **오류** | 선부의 천겁 카드 | …쓰러진다. 금신결을 올리거나 호심경을 벼린다 | 호심경을 벼린 뒤에는 ‘금신결을 올린다’ | 호심경은 한 번만 벼린다. 벼린 뒤에도 벼리라고 적었다 |
| **오류** | 대전의 조공 줄과 다음 맞수, 복속 알림과 기록 | (등선한 뒤) 은자 수입 ×512 · 내공 생산 ×38.443 | 은자 수입 ×512 · 향화 생산 ×10 | 선계에서는 조공이 영력에 닿지 않고 향화를 늘린다. 다음 맞수는 ‘향화 생산 ×10 → ×11’로 적는다 |
| **오류** | 생사현관 해금 알림 | 자동 타통도 열린다 | 자동 타통도 열렸다 | 이미 열린 것을 알리는 글이다 |
| **오류** | 천겁 해금 알림, 다음 해금 풀이, 천겁 카드 | 천겁을 넘을 수 있다 | 천겁을 넘길 수 있다 | 1차 검수가 ‘넘기다’로 맞췄는데 세 곳이 남았다 |
| **오류** | 마지막 경지의 돌파 줄 | 무협의 마지막 경지다 | 하계의 마지막 경지다 | 짝이 ‘선계의 마지막 경지다’이다. 용어집의 짝은 하계와 선계다 |
| **오류** | 설정의 소리 | 다른 탭으로 가면 배경 소리는 멎는다 | …환경음과 음악은 멎는다 | 같은 창의 이름이 ‘환경음’과 ‘음악’이다 |
| **오류** | 대장간, 장경각, 비고의 진열판과 다음 층, 병기·비급·유물의 알림과 기록 | (등선한 뒤) 병기의 공격 ×8 / 검법의 효과 ×1.5 / 내공 생산 ×2 | 선계에서는 병기 효과 없음 / 선계에서는 비급 효과 없음 / 선계에서는 효과 없음 | 선계의 몸에는 하계의 병기와 비급, 유물이 닿지 않는다. 폐관실의 글과 같은 말로 맞춘다. 은자 수입을 올리는 야명주만 그대로 적는다 |
| 취향 | 다음 해금의 천겁 풀이 | 선계의 몸을 처음으로 돌리고 선골을 얻는다 | 선골을 얻고 연기 초입에서 다시 오른다 | 큰 순간의 글과 같은 말로 적는다 |
| 취향 | 다음 해금 줄 | 선계의 문 · 선방 1위를 꺾으면 / 남은 금제 · 2개 남았다 | 선계의 문 · 선방 1위 격파 / 남은 금제 · 2개 | ‘천하제일 · 서열 1위 격파’와 꼴을 맞추고 ‘남은’을 두 번 적지 않는다 |
| 취향 | 문파의 셈 | 삼대 제자 120명 · 은자 120 · 내공 생산 +120% / 끝줄 ‘내공 생산 ×25.49’ | …문파 배수 +1.2 / 끝줄 ‘문파 배수 ×25.49 · 내공 생산에 곱한다’ | 제자 카드가 ‘한 명당 문파 배수 +0.01’로 적는다. 같은 이름과 단위라야 카드의 값에 제자 수를 곱한 것임이 보인다 |
| 취향 | 호심경 덧말 | 현재 체력 | 지금 체력 | 같은 카드의 ‘지금 체력으로는’과 맞춘다 |
| 취향 | 병기 기록 | 공격 배수가 8배가 됐다 | 병기의 공격 ×8 | 대장간 카드가 적는 이름과 맞춘다 |
| 취향 | 도움말 ‘누르는 것’ | 잠시 생산량이 두 배가 된다 | 30초간 생산이 2배가 된다 | 길잡이와 단추가 적는 수치와 맞춘다 |
| 취향 | 설정 | 머리 줄의 스피커로도 / 설정의 화면에서 / 떠 둔 진행이 없다 | 화면 위쪽의 스피커 단추로도 / 설정의 ‘화면’에서 / 되돌릴 직전 진행이 없다 | ‘머리 줄’과 ‘떠 둔’은 화면에 없는 말이다. 갈래 이름에는 따옴표를 친다 |
| 취향 | 저장 덧말 두 곳 | …저장 공간을 확인한다. | …저장 공간을 확인한다 | 덧말의 끝에는 마침표를 찍지 않는다 |
| 취향 | 단추 다섯 | 영근을 기른다 / 금제를 건다 / 금제를 푼다 / 분파를 세운다 / 단약을 굽는다 | 영근 기르기 / 금제 걸기 / 금제 풀기 / 분파 세우기 / 단약 굽기 | 1차 검수의 ‘벼리기’와 같은 꼴로 맞춘다 |

### 확인하고 그대로 둔 것

- 만든 이들의 ‘효과음 열다섯 가지, 환경음 넷, 음악 네 곡’은 실제 파일의 수와 같다.
- 도움말의 1분, 10분, 10초는 코드의 값과 같다.
- 등선한 뒤의 대장간 ‘벼리기’와 폐관실 ‘증축’은 은자가 있으면 눌렸다. 사용자가 청해 선계에서는 막았다(규칙을 바꾼 것이라 [결정 기록](decisions.md)에 적었다). 장경각의 ‘해독’은 등선한 뒤에도 눌린다. 청하지 않은 것이라 두었다.

