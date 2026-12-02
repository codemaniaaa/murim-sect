# 무림 문파 메인 화면의 네 방향

**첨부한 두 시안의 인상을 게임에 옮기는 데에는 D안 ‘진선 비무첩’을 추천한다.** 원본에서 가장 눈에 띄는 것은 금박의 양보다 밝은 구름 위에 선 두 인물, 그 사이의 전투 시계, 바로 옆에서 읽는 성장 정보다. D는 이 세 위치를 살리고, 공법서 네 권까지 한 화면에 넣는다. 초반의 구매 한 번을 가장 또렷하게 보여 주는 방향은 A안 ‘강호 수련첩’이다.

[![D안. 금장 틀의 선계 비무와 오른쪽 성장 서랍](../design-lab/shots/d-2048x983.png)](../design-lab/shots/d-2048x983.png)

[D안 HTML 열기](../design-lab/d.html) · [모바일 첫 화면](../design-lab/shots/d-390x844.png) · [모바일 서랍을 연 화면](../design-lab/shots/d-drawer-390x844.png)

| | A · 강호 수련첩 | B · 월하금전 | C · 산중 수련터 |
| --- | --- | --- | --- |
| 데스크톱 | [![A 데스크톱](../design-lab/shots/a-2048x983.png)](../design-lab/shots/a-2048x983.png) | [![B 데스크톱](../design-lab/shots/b-2048x983.png)](../design-lab/shots/b-2048x983.png) | [![C 데스크톱](../design-lab/shots/c-2048x983.png)](../design-lab/shots/c-2048x983.png) |
| 모바일 | [![A 모바일](../design-lab/shots/a-390x844.png)](../design-lab/shots/a-390x844.png) | [![B 모바일](../design-lab/shots/b-390x844.png)](../design-lab/shots/b-390x844.png) | [![C 모바일](../design-lab/shots/c-390x844.png)](../design-lab/shots/c-390x844.png) |
| HTML | [수련첩 열기](../design-lab/a.html) | [금전 열기](../design-lab/b.html) | [수련터 열기](../design-lab/c.html) |

저장소를 내려받아 HTML을 브라우저로 직접 열 수 있다. A~C는 같은 초반 진행이다. 이 세 안의 데스크톱 캡처는 ‘심법 강화’에, 모바일 캡처는 ‘서랍’에 키보드 포커스를 둔 모습이다. D는 참고 이미지의 진선 대성 후반 비무를 재현한 정지 장면이다. 수치와 전투 시계는 캡처 비교용 표시값이다.

## 현재 화면과 비교 장면

2026-12-02에 감사 브랜치 `a9890ca`의 1.40.10판을 빌드했다. 비교 장면은 삼류 초입, 심법 24레벨, 내공 8,640, 명성 0, 수련 6분이다. 이번 한 번의 강화에 내공 430이 들고, 소주천을 깨치면 생산이 초당 48에서 100으로 올라가며 검법과 비무가 열린다. 돌파는 내공 12,000과 명성 42가 필요하다. 당장 가능한 행동과 아직 기다려야 하는 행동을 동시에 볼 수 있는 시점이다.

| 현재 2048×983 | 현재 390×844 |
| --- | --- |
| [<img src="../design-lab/shots/current-2048x983.png" width="690" alt="기존 데스크톱 화면. 왼쪽 아래의 심법 한 칸 옆에 잠긴 무공서 세 자리가 있다.">](../design-lab/shots/current-2048x983.png) | [<img src="../design-lab/shots/current-390x844.png" width="180" alt="기존 모바일 화면. 첫 화면이 무공서 중간에서 끝난다.">](../design-lab/shots/current-390x844.png) |

현재 데스크톱의 산수는 넓고 주인공 실루엣이 잘 읽힌다. 그 아래에서는 살 수 있는 심법 한 권과 잠긴 세 권이 같은 폭을 차지한다. 오른쪽은 여덟 책갈피와 초당 생산의 셈을 먼저 보여 주고, 실제 430을 지불하는 단추는 반대편 왼쪽 끝에 있다. 모바일에서는 이 두 덩어리가 위아래로 이어져 첫 화면에 서랍이 들어오지 않는다.

### 실제 출시 게임 세 작품

표의 그림을 누르면 제작사가 스토어에 올린 원본을 볼 수 있다. 비교한 장면은 순서대로 Farmlands의 Cow 전투, A Human Corpse 카드를 선택한 테이블, 자금 7,937G인 마을이다. 버튼 누름 시간이나 애니메이션 길이는 이 정지 화면에서 추정하지 않았다.

| Melvor Idle · 웹 방치형 RPG | Cultist Simulator · 모바일판이 있는 카드 게임 | Ninja Village · 모바일 마을 경영 게임 |
| --- | --- | --- |
| [![플레이어와 Cow의 상태를 병렬로 보여 주는 전투 화면](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1267910/ss_5a8f7d294879a43f9e388ed59b3cef0138c9011e.1920x1080.jpg)](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1267910/ss_5a8f7d294879a43f9e388ed59b3cef0138c9011e.1920x1080.jpg) | [![카드 설명과 행동 결과 창이 열린 테이블](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/718670/ss_5206dd7f298f61caac7ef81018ae05c32060b242.1920x1080.jpg)](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/718670/ss_5206dd7f298f61caac7ef81018ae05c32060b242.1920x1080.jpg) | [![위에 날짜와 자금, 아래에 Map과 Menu가 있는 마을](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1918520/ss_951a3a1cf44fe443b7ee5a034425bac5a8adfa26.1920x1080.jpg)](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1918520/ss_951a3a1cf44fe443b7ee5a034425bac5a8adfa26.1920x1080.jpg) |
| [Games by Malcs · 공식 상점](https://store.steampowered.com/app/1267910/Melvor_Idle/) | [Weather Factory · 공식 프레스 키트](https://weatherfactory.biz/cultist-simulator-streamer-press-kit/) | [Kairosoft · 공식 상점](https://store.steampowered.com/app/1918520/Ninja_Village/) |

| 보는 항목 | Melvor Idle | Cultist Simulator | Ninja Village | 무림 문파에 가져온 판단 |
| --- | --- | --- | --- | --- |
| 정보 위계 | 왼쪽에는 기능 목록, 가운데에는 내 체력·음식·장비, 오른쪽에는 상대와 전리품 조작이 모인다. | 고른 카드의 밝은 설명지가 우상단에 뜨고, 진행 중인 행동 상자는 테이블 앞으로 나온다. | 날짜와 자금은 꼭대기에 붙고 그 사이 화면은 마을이 차지한다. | A는 구매와 비용을 한 책장에, B는 선택한 무공을 금빛 단추 위에, C는 수련 상태를 마을 옆 작업대에 놓는다. |
| 패널 재질 | 같은 계열의 무광 청회색 면을 명도로 나눠 수치가 많은 칸도 경계를 읽을 수 있다. | 청록 탁자, 짙은 행동 상자, 밝은 카드 설명지가 서로 다른 깊이를 만든다. | 풀밭·흙길·지붕은 픽셀로 묘사하고 메뉴는 단단한 갈색 테로 감싼다. | 기존 한지 틀의 반복을 A는 종이와 책등, B는 옻칠과 금박, C는 입체 무대와 무광 패널로 나눈다. |
| 버튼과 피드백 | 상대 바로 아래에 전리품 보기와 전투 이탈이 서로 다른 색으로 붙는다. | 결과가 든 행동 창에 Collect All이 있고 카드에는 초 단위 시간이 붙는다. | Map과 Menu가 양쪽 아래 모서리에서 장면과 분리된다. | 비용 430을 행동 단추 안에 두고, 결과 48→100을 바로 위에 둔다. 서랍은 장면 높이에 상관없이 같은 곳에서 연다. |
| 타이포 | 작은 산세리프라도 수치 열의 끝과 체력 막대 시작점이 맞는다. | 밝은 설명지에 큰 세리프 카드명과 작은 본문을 쓴다. | 상단 자금은 굵고 명도가 높은 숫자, 하단 메뉴는 짧은 이름이다. | A·B의 송명은 경지와 무공 이름에 쓴다. 비용·속도·조건은 별도 줄로 두고, C는 고딕의 굵기 차로 장소와 조작을 나눈다. |
| 아이콘 | 기술마다 다른 작은 물건 모양을 반복하고 적의 실루엣은 중앙에 크게 둔다. | 카드마다 색면과 도형이 짝을 이루고, 같은 도형이 설명지 아래에도 나온다. | 지붕과 지형의 윤곽으로 시설을 알아보고 화면 조작에는 글자를 쓴다. | 심법에는 실제 제본된 무공서 그림, 해금에는 잠금 표식과 조건, 서랍에는 손잡이 윤곽과 한글 이름을 함께 쓴다. |
| 연출 | 생명과 공격 간격이 나란한 막대로 표현돼 전투가 어느 시점인지 보인다. | 행동 칸의 원호와 시간표, 결과로 나타난 카드가 진행과 완료를 구별한다. | 마을 한복판의 작게 그린 주민과 길가 시설 덕분에 관리 대상이 장소 안에 보인다. | 무대는 운기조식 상태를 표시하고, 진행률·강화 전후 수치·해금 문장은 정지 상태에서도 읽힌다. |
| 화면 밀도 | 정보량은 많지만 캐릭터와 상대의 비교 단위가 일정하다. | 카드가 많아도 자세한 풀이는 선택된 한 장에 집중된다. | 건물 수가 늘어도 상하 조작부가 차지하는 띠는 작다. | 기존 초반 화면의 잠긴 무공 세 자리 대신 다음 해금 하나를 보인다. 세부 셈과 기록은 서랍에서 읽는다. |

## 방향별 재질과 제작량

수량은 브라우저에서 따로 배치해야 하는 **최종 그림 파일 수**로 셌다. 한 원본에 자세 넷을 모아 받아도 결과는 네 장이다. 현재 자산에는 배경 9장, 주인공 7복장×4자세, 초상 7장, 상대 23장, 전각 7장, 제자 4자세가 있다. 아래 수량은 각 안을 선택했을 때의 제작 견적이다. [현재 그림](../public/assets) · [그림 제작 기준](design/art-guide.md)

### A · 강호 수련첩

**왼쪽에는 수련하는 산수를 표구하고, 오른쪽에는 지금 펼친 무공서 한 권을 놓는다.**

| 요소 | 시안의 선택 |
| --- | --- |
| 팔레트 | 한지 `#F8F1DF`, 먹 `#292C29`, 쪽빛 `#35566A`, 인주 `#943C30`. 인주는 강화, 쪽빛은 내공과 포커스 계열에 쓴다. |
| 글꼴 | 송명으로 경지·책명을 조판한다. 본문은 맑은 고딕·Apple SD Gothic Neo, 재화 큰 숫자는 Georgia를 쓴다. |
| 패널·버튼 | 중앙의 접지, 좁은 천 책등, 종이 단면의 겹선으로 두 페이지를 묶는다. 인주 단추 안 가는 속선이 비용까지 감싸고 호흡 가속은 먹선으로 두른다. |
| 참고 | Melvor Idle의 역할별 구획, Cultist Simulator의 선택 카드와 설명지에서 가져왔다. |
| 이번에 만든 그림 | [초가 목판 산수 1장](../design-lab/assets/woodcut.webp). 기존 [삼류 배경](../public/assets/bg-1.jpg)을 참조 이미지로 첨부했다. 좌측 안개를 제목의 자리로 비우고 소나무·초가를 오른쪽으로 옮겨 작은 화면에서도 제목과 인물의 윤곽이 겹치지 않게 했다. |
| 실적용 견적 | **기본 1장**이다. 첫 배경을 이 판화로 쓰고 나머지 여덟 배경에는 각 장면의 빈 하늘을 골라 제목을 놓는다. 좌선·대치·공격·피격, 초상, 무공서, 장식 마스크를 재사용한다. 안개 여백을 확보하기 어려운 후반 배경을 두 장까지 다시 그릴 경우 총 **1~3장**이다. |

### B · 월하금전

**검은 옻칠 산수에 금박 달을 띄우고, 그 아래 장식장의 명패에서 무공을 고른다.**

| 요소 | 시안의 선택 |
| --- | --- |
| 팔레트 | 흑칠 `#120F11`, 자단 `#362826`, 고금색 `#D4AC62`, 상아 `#F2E2C1`. 넓은 금박 면은 달과 구매 단추가 차지한다. |
| 글꼴 | 송명의 큰 경지명 아래 상태를 작게 둔다. 맑은 고딕·Apple SD Gothic Neo로 작동과 조건을, Georgia로 잔량을 적는다. |
| 패널·버튼 | 상단은 가로 병풍 한 폭이다. 하단은 초상 명패, 무공, 돌파의 세 칸이다. 무공 강화는 황동을 면으로 채우고, 보조 행동은 얇은 금선으로 두른다. |
| 참고 | Cultist Simulator의 어두운 테이블과 전면의 물성 있는 카드, Melvor Idle의 독립된 행동·상태 패널을 참고했다. |
| 이번에 만든 그림 | [금박 월송도 1장](../design-lab/assets/lacquer.webp). 어두운 산수에 실제로 빛을 받는 금박 잎맥과 달 표면이 필요했다. 기존 좌선 인물, 초상, 무공서는 따뜻한 색으로 조정해 그림을 견줬다. |
| 실적용 견적 | 메인부터 끝 장면까지 **22장**이다. 경지 배경 9폭, 금빛 조명에 맞춘 초상 7장, 타이틀·끝맺음 2장, 큰 순간 4장이다. 현재 시안의 첫 병풍을 채택하면 남은 제작량은 21장이다. 인물은 채색 삽화로 올리는 구성이다. 인물까지 금선 공예로 통일하면 주인공 28자세와 상대 23장이 더 들어 총 **73장**이 된다. |

B의 금박 달은 작은 화면에서도 경지의 분위기를 전한다. 반면 기존 좌선 인물의 옷 주름은 소나무의 금선과 붓질이 다르다. 본 제작 단가를 가르는 선택은 배경의 금박을 어디까지 인물에 적용하느냐다.

### C · 산중 수련터

**손바닥 위의 초가 마당에서 작은 문도가 수련하고, 옆 작업대에서 성장 값을 읽는다.**

| 요소 | 시안의 선택 |
| --- | --- |
| 팔레트 | 연옥 `#E3EEE3`, 상아 `#FFF9E9`, 솔잎 `#28684E`, 볏짚 `#F8E6BC`, 짙은 청록 `#213F36`. 황토색 면은 다음 해금에 쓴다. |
| 글꼴 | 맑은 고딕·Apple SD Gothic Neo의 굵은 제목과 보통 본문, Segoe UI 계열 숫자를 쓴다. 가로쓰기와 짧은 조작명을 유지한다. |
| 패널·버튼 | 흙과 채색 목재로 만든 섬을 무대에 놓는다. 둥근 크림색 작업판, 아래쪽 짧은 그림자, 초록색 누름 단추가 손으로 다루는 장난감 인상을 잇는다. |
| 참고 | Ninja Village의 마을 중심 구도와 아래쪽 이동 단추를 참고했다. 시설·인물의 실루엣이 성장의 흔적이 되는 구성을 빌렸다. |
| 이번에 만든 그림 | [초가 수련터 디오라마 1장](../design-lab/assets/courtyard.webp). 지붕, 바위 단면, 물길, 좌선 인물까지 한 장에 담아 작은 마을의 축척을 검토했다. 실제 초상과 무공서는 인물표와 작업대에 남겼다. |
| 실적용 견적 | 초반 전투까지 우선 **9장**이다. 빈 마당 1, 주인공 4자세, 첫 상대 3종, 초상 1이다. 전 경지를 입체 무대로 통일하면 배경 9, 주인공 28, 상대 23, 전각 7, 제자 4, 산문 12, 깃발 10, 영수 2, 원영·법보·연단로 8, 초상 7, 표지·끝맺음·큰 순간 6으로 **약 116장**이다. 초반 9장이 이 수에 포함된다. 서랍 속 물건은 기존 도감 삽화를 쓴다는 가정이다. |

C에서는 390px에서도 지붕과 물길의 형태가 남는다. 좌선 인물은 작다. 강화 숫자와 상태는 작업대에서 잘 읽히지만, 비무의 피격·검기까지 이 축척으로 읽힐지는 별도 전투 구도가 필요하다. 생성한 섬은 방향 확인용이며, 실제 무대에서는 빈 바닥과 움직이는 인물·전각을 분리해 제작해야 한다.

### D · 진선 비무첩

**먹빛 산수 위에 선계 비무를 금장으로 표구하고, 오른쪽 장부에 초상·영근·천겁·금제를 차례로 담는다.**

| 요소 | 시안의 선택 |
| --- | --- |
| 첫째 참고 이미지 | 홍인 낙관, 흰 도포의 주인공과 백호, 자색 기운, 공중의 법보와 연단로, 철퇴를 든 태고 야차, 오른쪽 붉은 술 장식을 살렸다. 초상과 영근 아래에 번개 그림을 넣어 ‘천겁’이 독립된 행동임을 드러냈다. |
| 둘째 참고 이미지 | 문파 명패와 여섯 재화를 상단에서 구획하고 전투 계기 양끝에 초상을 놓았다. 창 아래에는 자동화 조작, 세로 책등과 색이 다른 표지 네 권을 배치했다. 서랍 책갈피 여덟 개는 넷씩 두 줄이다. |
| 팔레트·글꼴 | 먹빛 숯종이 `#282522`, 상아지 `#F5EAD3`, 닳은 금 `#B99049`, 인주 `#983B28`, 쪽빛 `#254C7B`다. 제목과 명패는 송명, 본문은 바탕 계열, 큰 전투 숫자와 자원량은 Georgia와 송명으로 조판한다. |
| 재질·피드백 | 굵은 구름 금구는 무대 귀퉁이에, 얇은 금선은 무공서·재화·서랍 가장자리에 쓴다. 호흡은 남색, 절초 준비는 인주, 천겁은 검은 붓자국으로 구분한다. 마지막 경지의 돌파는 잠겨 있고 ‘선협편의 끝’을 누르면 달성 조건을 읽을 수 있다. |
| 게임 원화 재사용 | 원본과 구도가 같은 선계 누각 `bg-9`, 열린 선계의 문, 진선 복장의 주인공과 초상, 태고 야차, 백호, 법보, 연단로, 영근과 천겁 삽화를 썼다. 전투의 테·원판·이름패도 기존 `hud-*` 네 장이다. 인물·체력·시간·피해량은 각각 독립된 요소다. |
| 상업 게임과의 접점 | 앞서 본 Melvor Idle처럼 전투 중에도 상대 상태와 성장 수치를 함께 읽을 수 있다. Cultist Simulator처럼 어두운 바닥과 밝은 읽기 면으로 문서의 앞뒤를 구분했다. 금구·비무 구도·팔레트는 사용자가 준 두 이미지에서 가져왔다. |
| 새 그림과 이유 | 두 참고 이미지를 모두 내장 imagegen에 전달해 [금장 한지 판재](../design-lab/assets/d-gilt-leaf.webp)와 [먹빛 산수 바탕](../design-lab/assets/d-ink-mountains.webp)을 만들었다. 판재에서 가운데 종이를 비운 [금장 테](../design-lab/assets/d-gilt-edge.webp)를 추출했다. 모서리와 직선 구간을 나눠 늘리므로 무대·책·버튼에 같은 조각을 쓸 수 있다. |
| 실적용 제작량 | 기본은 **원본 2장, 최종 파일 3개**로 시안에 모두 들어 있다. 서랍의 붉은 술을 전용 그림으로 만들면 1개, 호흡·절초용 채색 명패를 각각 그리면 2개, 공법서 네 표지를 별도로 그리면 4개가 더 든다. 모두 제작해도 최종 파일은 **10개**다. 기존 주인공·상대 원화와 경지 배경 9장을 재사용한다. |

2048×983에서는 무대가 1,425×482 CSS px이며 네 공법서와 오른쪽 금제까지 한 화면에 보인다. 390×844에서는 재화를 세 칸씩 두 줄로 접고, 공법서는 두 권씩 놓는다. ‘문파 서랍’은 첫 화면 y=791의 121×47px 단추다. 한 번 탭하면 데스크톱과 같은 서랍이 열리고, 초상·영근·천겁에 이어 금제까지 안에서 스크롤해 읽는다. 설정은 44×44px, 첫 공법 강화는 167×44px다. 터치로 서랍의 비무·주인공 책갈피와 해금 상세를 열었고 설정에서 Tab·Shift+Tab 순환과 Escape 후 포커스 복귀를 확인했다.

| 390×844 비무 무대 | 같은 화면에서 문파 서랍을 연 상태 |
| --- | --- |
| [<img src="../design-lab/shots/d-390x844.png" width="260" alt="첫 화면 하단에 문파 서랍을 둔 후반 비무">](../design-lab/shots/d-390x844.png) | [<img src="../design-lab/shots/d-drawer-390x844.png" width="260" alt="서랍 안의 여덟 책갈피와 주인공 정보">](../design-lab/shots/d-drawer-390x844.png) |

## 초반 세 안에서 감사 결함을 다시 확인한 결과

아래 값은 390×844 첫 화면에서 잰 CSS 픽셀이다. y는 뷰포트 위쪽으로부터 단추 윗변까지의 거리다. 기존 서랍은 문서 아래에서 시작하고 시안의 서랍은 화면 아래에 고정된다. 기존값 908은 이번 초반 상태의 값이다. 감사에서 보고한 1,169는 선계 진행의 값이다. [기존 감사](ui-audit.md)

| 항목 | 기존 | A | B | C |
| --- | ---: | ---: | ---: | ---: |
| 서랍 진입 y | 908 | 787 | 790 | 790 |
| 서랍까지 필요한 세로 스크롤 | 필요 | 0 | 0 | 0 |
| 서랍 터치 면적 | 책갈피가 화면 밖 | 130×48 | 130×48 | 124×48 |
| 설정 터치 면적 | 감사 선계 26×26 | 85×44 | 87×44 | 87×44 |
| 강화 단위 ‘최대’ 터치 면적 | 감사 선계 47×29 | 302×44 | 302×44 | 302×44 |
| 심법 강화 y | 무공서 안 | 535 | 539 | 594 |
| 해금 설명을 여는 줄 y | 마우스 올림 | 643 | 632 | 670 |

- **포커스.** 세 안에서 설정을 열면 닫기 단추에 포커스가 간다. Shift+Tab은 마지막 ‘연출 줄이기’로, Tab은 다시 닫기로 갔다. Escape로 닫은 뒤 설정 단추로 복귀했다. 모달을 연 동안 배경은 기본 `dialog.showModal()`의 비활성 영역이다.
- **터치.** 터치 이벤트로 첫 화면의 서랍과 해금 줄을 각각 열었다. 서랍 안에서도 ‘비무 · 잠김’을 누르면 현재 24/25와 조건이 보인다. 단추 윤곽 외에 ‘잠김’, ‘돌파 대기’, 선택 상태를 적어 색을 보지 않아도 구별한다.
- **연출.** 세 시안은 정지 구도다. 운영체제의 동작 줄이기와 설정의 선택에 관계없이 상태 점, 숫자, 전후 값이 남는다. 실제 게임의 경맥 애니메이션이나 비무 프레임 시간은 이 시안의 측정 대상 밖이다.

현재 화면은 임시 Chrome 프로필에서 빌드 결과의 `?notitle`을 열어 찍었다. 길잡이는 완료로 두고 개발자용 상태에서 심법·내공·시간을 맞췄다. 캡처 동안 벽시계를 고정해 두 창의 생산량이 같게 했다. 데스크톱은 DPR 1.25, 모바일은 DPR 3과 터치 에뮬레이션을 적용했다. PNG는 각각 2048×983, 390×844로 맞췄다. 각 시안은 로컬 파일로 열어 두 크기의 그림 로드, 첫 화면 조작 면적, 설정 포커스를 확인했다. 2560×1440, 1920×969, 1300×930, 500×844에서도 문서의 가로 넘침을 확인했다. 실물 휴대폰 조작성과 플레이어의 행동 발견 시간은 별도 검증이 필요하다.

## 추천의 범위

심법 24레벨로 맞춘 A~C 중에서 A는 강화 단추가 B와 비슷한 높이에 있고, C보다 59px 위에 있다. 책을 펼친 면이 다음 경지와 다음 구매의 관계를 설명하면서도 이미 제작한 수묵 원화와 자연스럽게 이어진다는 점이 선택 근거다. B는 경지에 오르는 순간의 무게를 가장 크게 전하고, C는 문파가 자라는 장소를 가장 쉽게 기억하게 한다. 장기 방치 중에도 반복해서 읽을 정보와 후반까지 일관되게 제작할 분량을 함께 고려해 A를 우선한다. 채택 전에는 무공 네 권이 모두 열린 비무 장면에서 책장 폭과 무대의 체력 표시를 함께 비교하는 편이 좋다.

## 그림 생성 기록

내장 imagegen으로 A~C는 배경 한 장씩, D는 판재와 외곽 바탕을 생성했다. 아래는 실제 입력한 프롬프트다. 최종 WebP는 [시안 전용 그림 폴더](../design-lab/assets)에 있다. 송명은 저장소에서 이미 사용하는 패키지의 [배포 글꼴과 라이선스](../design-lab/fonts/OFL.txt)를 시안에 함께 넣었다.

<details><summary>D안 생성 프롬프트 두 개 · 공통 참조는 첨부한 두 시안</summary>

```text
Use case: product-mockup. Game UI production texture, square 1024x1024 nine-slice panel. The two attached images are style references, focus on the antique gold cloud-fittings of the arena frame in both and the luminous ivory panels on the right. Deliver ONE empty square panel full bleed, face on and perfectly axis-aligned. Light warm ivory handmade paper #eee3cd in the center with very fine fibers, gold leaf flecks barely visible, uniform lightness. Antique brushed gilt-bronze frame flush to the four canvas edges: hairline straight double rails, band of dark patina, bright outer lip, four beautifully chased symmetrical L-shaped Chinese ruyi-cloud corner caps with authentic tight spirals. Keep corner decoration confined entirely within each 14%-square corner. Between corners each edge is straight, THIN (2% total thickness), all 4 edges design-identical for CSS nine-slice. Compelling crisply engraved low-relief worn gold, traditional illustrated Korean fantasy RPG style and realistic specular gold highlights like the references. NO outside margin, NO exterior background, NO black drop shadow outside, NO skew. No lettering, icon, central design, ink stains, characters or landscape. This is one reusable frame/ivory material texture only; do not render game UI or any content from the reference screenshots.
```

```text
Use case: illustration-story. Game-screen outer wallpaper only. Both references show a quiet grey-black printed landscape behind the parchment panels, and a few blossoms/leaves visible at the very outside. Produce just that underlying background as a wide 2.1:1 landscape asset. Full bleed charcoal-black handmade paper with fine subtle warm paper texture. A dark ink-wash panorama of layered Korean mountains and distant pine groves along the bottom half, tone on tone in soft charcoal grey, ash brown and warm black. A thin real old plum branch with just a few antique coral blossoms grazing the top left corner. A very small cluster of vermilion maple leaves in lower left corner. Keep center and right quiet, ink-wash silhouette of mountain ridges visible as the eye traces down. Luxurious weathered martial arts folio, restrained delicate printmaking as in supplied references, matte and two-dimensional. No game panel, frame, UI, human figures, text, seals or watermark.
```

</details>

<details><summary>A안 생성 프롬프트</summary>

```text
Use case: illustration-story. Asset: wide panoramic training landscape for the opening chapter of a Korean martial arts game, an exquisite horizontal hand-printed woodblock plate. Input image 1 is the actual game's style reference. Keep its quiet Korean ink wash on warm unbleached hanji, thatched hermitage and pine, mist, and level clearing. Compose anew: a sculptural old pine and modest thatched hut on the RIGHT half, pale distant peaks to the left with ample light breathing room for Korean typography added in HTML. Make the pine bark, hand-carved rock hatching and delicate engraved needles the strongest dark values. Restrained faded indigo in a few receding mountain layers, warm ivory mist between ranges. Graphic, assured, spacious. Lower third is a flat earthen training clearing, particularly at 66% from left. Landscape, 2.6:1 or wider. No text, seals, letters, border, humans, UI, weaponry, typography or watermark.
```

</details>

<details><summary>B안 생성 프롬프트</summary>

```text
Use case: stylized-concept. Asset: widescreen background mural for a premium Korean wuxia idle RPG. A master artisan's real black urushi lacquer inlaid with finely chased antique gold foil depicting an enormous winding Korean pine on the right, a small thatched mountain hermitage below it, distant jagged ridges, a flat round gold moon in the upper middle-right reflected in a sea of black near the base. Cropped panoramic artwork, straight-on macro museum photography of one flat crafted panel, NOT a frame, NOT a screen mockup. Sparse gilded fine contour lines, rich deep near-black lacquer and dark oxblood crags; realistic worn metal leaf with light grazing its grain, striking contrast, quiet expensive and cinematic. Keep left third almost empty midnight lacquer atmosphere; reserve clear landing at two-thirds width for a seated martial artist to be added separately. Main visual mass center-right. Landscape aspect 2.6:1 or wider. No person, lettering, label, watermark, UI, border, hinge, sword or emblem.
```

</details>

<details><summary>C안 생성 프롬프트</summary>

```text
Use case: stylized-concept. Asset: hero scene for a cozy Korean idle martial-arts village game. One finely handcrafted, colorful isometric tabletop miniature of a tiny rural Korean mountain training yard, a single modest straw-roof hanok and persimmon tree with amber leaves, a curved jade pine, flowers, rustic fence, stepping stones, layered rocky island, tiny stream and delicate waterfall spilling from underside of right edge. Place a very small dark-haired Korean martial artist in cream robes meditating in the open courtyard. Tilt-shift orthographic high three-quarter view, premium game diorama maquette, painted wood and clay, small details sculpted rather than outlined, crisp planes of sunlight, soft contact shadows, playful but dignified, simple cheerful silhouettes. Entire island visible with generous margins centered in frame, warm creamy pale mint seamless studio backdrop, airy mint fog, no horizon, soft afternoon illumination from top left. Wide landscape 2:1. No lettering, border, logo, badges, people except seated trainee, UI or icons.
```

</details>
