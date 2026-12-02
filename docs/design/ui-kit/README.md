# 목판본·수묵 UI 키트

[A안](../ui-concepts/a-woodblock.webp)의 재질과 사용자가 고른 현재 글꼴을 쓴다. [기준 시트](../../../art/raw/ui/woodblock-kit-master.png)에 단추와 표구의 모서리, 먹을 들인 책등, 새끼실의 굵기를 모았다. 각 묶음의 ‘전’과 ‘후’는 같은 창 크기와 진행에서 찍었다.

| 묶음 | 2048×983 @1.25 | 다른 창 크기 | 검증 |
| --- | --- | --- | --- |
| ① 단추·체크박스 | [전](../../../tools/ui-baseline/v1/2048x983/mortal.png) · [후](01-controls/2048x983.webp) | [2560](01-controls/2560x1440.webp) · [1920](01-controls/1920x969.webp) · [1300](01-controls/1300x930.webp) · [500](01-controls/500x800.webp) | 112개 화면 상태, 요소 사각형 10,341개와 글줄 일치. 측정한 단추 글자 획의 최저 대비 4.51:1. [상태별 대비](01-controls/contrast.json) |
| ② 판·카드·서랍·무대 | [전](01-controls/2048x983.webp) · [후](02-frames/2048x983.webp) | [2560](02-frames/2560x1440.webp) · [1920](02-frames/1920x969.webp) · [1300](02-frames/1300x930.webp) · [500](02-frames/500x800.webp) | 상태 112건·사각형 10,341개·글줄 일치. 좌표 차이 0px. 최저 대비 4.86:1. [표본](02-frames/contrast.json) |
| ③ 책갈피·머리 줄·구분선 | [전](02-frames/2048x983.webp) · [후](03-tabs/2048x983.webp) | [2560](03-tabs/2560x1440.webp) · [1920](03-tabs/1920x969.webp) · [1300](03-tabs/1300x930.webp) · [500](03-tabs/500x800.webp) | 상태 112건·사각형 10,341개·글줄 일치. 좌표 차이 0px. 최저 대비 5.97:1. [표본](03-tabs/contrast.json) |
| ④ 진행 막대·금제 도장 칸 | [전](03-tabs/2048x983.webp) · [후](04-meters/2048x983.webp) | [2560](04-meters/2560x1440.webp) · [1920](04-meters/1920x969.webp) · [1300](04-meters/1300x930.webp) · [500](04-meters/500x800.webp) | 상태 112건·사각형 10,341개·글줄 일치. 좌표 차이 0px. 최저 대비 4.86:1. [표본](04-meters/contrast.json) |
| ⑤ 창·족자·툴팁 | [설정 전](05-overlays/before.webp) · [후](05-overlays/2048x983.webp) | [2560](05-overlays/2560x1440.webp) · [1920](05-overlays/1920x969.webp) · [1300](05-overlays/1300x930.webp) · [500](05-overlays/500x800.webp) | 상태 112건·사각형 10,341개·글줄 일치. 좌표 차이 0px. 최저 대비 6.50:1. [표본](05-overlays/contrast.json) |
| ⑥ 타이틀 | [전](06-title/before.webp) · [후](06-title/2048x983.webp) | [2560](06-title/2560x1440.webp) · [1920](06-title/1920x969.webp) · [1300](06-title/1300x930.webp) · [500](06-title/500x800.webp) | 상태 112건·사각형 10,341개·글줄 일치. 좌표 차이 0px. 최저 대비 5.07:1. [표본](06-title/contrast.json) |

### ① 단추·체크박스

행동 단추에는 눌러 붙인 종이의 테를 둘렀다. 호흡 가속은 쪽빛, 준비된 절초는 인주색으로 구별한다. 강화 단추는 먹판에 동작을, 종이에 가격을 적는다. 체크박스는 실제 입력 칸에 빈 판과 체크가 있는 판을 그린다. 도움말·설정·강화 단위의 선택 칸에도 그림을 적용했다.

묶음마다 굴림 막대가 보이는 Chrome과 헤드리스 기본 옵션에서 [1단계 좌표와 글줄](../../../tools/ui-baseline/README.md)을 대조한다. 대비는 사용자 크기에서 글자만 흑색·백색·투명으로 각각 칠한 스크린샷과 실제 화면을 대조한다. 글자 획이 픽셀의 95% 이상을 덮는 지점에서 상대 휘도비를 잰다. 스크롤 아래와 대상 글자가 없는 상태는 대비 표본에서 제외한다.

| ①의 게임용 WebP | 바이트 | ①의 게임용 WebP | 바이트 |
| --- | ---: | --- | ---: |
| paper | 20,450 | paper-hover | 19,578 |
| paper-pressed | 27,474 | paper-off | 25,926 |
| indigo | 29,374 | cinnabar | 28,680 |
| ink | 27,522 | ink-off | 30,526 |
| check | 5,246 | check-on | 6,386 |
| check-off | 5,738 | check-off-on | 6,726 |
| stamp-indigo | 5,698 | stamp-ink | 5,962 |
| stamp-red | 5,392 | stamp-off | 6,146 |

①의 16장 전체는 256,824바이트다. 기준 시트와 촬영본은 게임이 받는 그림에서 제외한다.

### ② 판·카드·서랍·무대의 게임용 그림

| WebP | 바이트 |
| --- | ---: |
| mount | 28,026 |
| drawer | 30,340 |
| folio | 18,314 |
| cover | 31,414 |
| spine | 2,472 |
| stitch-1 | 658 |
| stitch-2 | 604 |
| stitch-3 | 670 |
| stitch-4 | 642 |
| stitch-5 | 670 |

이 묶음은 113,810바이트다.

### ③ 책갈피·머리 줄·구분선의 게임용 그림

| WebP | 바이트 |
| --- | ---: |
| tab | 18,108 |
| tab-current | 20,998 |
| tab-next | 23,658 |
| tab-sealed | 22,664 |
| header | 18,100 |
| resource | 15,756 |
| red-dot | 8,358 |
| divider | 4,512 |

이 묶음은 132,154바이트다.

### ④ 진행 막대·금제 도장 칸의 게임용 그림

| WebP | 바이트 |
| --- | ---: |
| track | 9,756 |
| fill-blue | 8,542 |
| fill-ink | 8,460 |
| seal-empty | 7,984 |
| seal-done | 9,196 |
| seal-bound | 8,638 |
| seal-next | 7,640 |

이 묶음은 60,216바이트다.

④까지 게임에 추가한 UI 그림은 41장, **563,004바이트**다. 사용자 크기의 새 Chrome 프로필에서 타이틀과 입문 직후(`?notitle`)를 따로 열어 확인했다. 각각 UI 그림 26장, **379,878바이트**를 받았다. 입문부터 현경까지 같은 탭에서 요청한 UI 그림은 30장, 405,590바이트다. 원본과 비교 문서는 배포 자산에 포함하지 않는다.

### ⑤ 창·족자·툴팁의 게임용 그림

창의 네 귀와 족자의 위아래 봉은 9-slice로 고정하고, 긴 종이 가운데는 닥섬유 조각을 이어 채웠다. [강호 기록 전](05-overlays/before-annals.webp) · [후](05-overlays/annals.webp) · [복귀 전](05-overlays/before-return.webp) · [후](05-overlays/return.webp) · [알림 전](05-overlays/before-notice.webp) · [후](05-overlays/notice.webp) · [길잡이 전](05-overlays/before-guide.webp) · [후](05-overlays/guide.webp)

사용자가 허용한 공용 쪽지는 마우스로 가리키거나 키보드로 초점을 주면 나타나며 Esc로 닫힌다. 다섯 창 크기에서 다음 해금 쪽지와 승인 시안의 위치·크기 차이는 0px였다. [도입 전](tooltip-proof/before.webp) · [게임 화면](05-overlays/tooltip.webp) · [실측 좌표](05-overlays/tooltip.json)

| WebP | 바이트 | WebP | 바이트 |
| --- | ---: | --- | ---: |
| settings-frame | 38,676 | annals-frame | 28,836 |
| return-scroll | 18,980 | notice-scroll | 22,842 |
| note-slip | 11,826 | scroll-thumb | 4,860 |
| overlay-paper | 5,484 | **묶음 합계** | **131,504** |

### ⑥ 타이틀의 게임용 그림

입문·이어 하기 단추에 밝은 닥종이와 쪽빛 겹테, 눌린 먹판과 빛바랜 종이를 입혔다. 작은 인주 낙관의 두 글자와 붓글씨 제목은 기존 글꼴로 찍는다. 한자 부제의 양끝에는 기준 시트와 맞춘 마른 붓선을 넣었다. [호버](06-title/title-hover.webp) · [눌림](06-title/title-pressed.webp) · [비활성](06-title/title-disabled.webp)

| WebP | 바이트 | WebP | 바이트 |
| --- | ---: | --- | ---: |
| title-paper | 33,198 | title-blue | 43,726 |
| title-pressed | 35,200 | title-off | 38,002 |
| title-seal | 14,466 | title-rules | 7,872 |
| **묶음 합계** | **172,464** | | |

여섯 묶음의 배포용 UI 그림은 **54장, 866,972바이트**다. 2048×983 @1.25의 새 Chrome 프로필을 각각 열어 재니 타이틀은 33장 463,546바이트, 입문 직후(`?notitle`)는 30장 408,010바이트를 요청했다. 두 화면 모두 첫 화면 목표인 1.5MB 안에 들었다. [화면별 요청 파일과 바이트](06-title/entry-bytes.json)

### 1.41.0 최종 확인

[무협편](../../images/mvp.png) · [선협편](../../images/full.png) · [타이틀](../../images/title.webp)은 최종 빌드를 2048×983 @1.25로 촬영했다. 다섯 창 크기와 두 굴림 막대 설정에서 기준 상태 112건의 요소 사각형 10,341개를 다시 대조했다. 최대 차이는 0px였다.

타이틀에는 새 판 번호가 한 줄로 찍힌다. 사용자 창에서 ‘1.41.0판’의 글자 폭은 ‘1.40.12판’보다 8.14px 짧다. 원래 번호 칸의 너비를 확보해 타이틀·만든 이들·끝맺음 세 곳 모두 다섯 창에서 위치와 크기가 일치했다. 나머지 글과 글줄은 기준과 같았다. [기준과 대조하는 법](../../../tools/ui-baseline/README.md)

### 1.41.1 2차 검수 뒤

[2차 검수](../../design-review.md)에서 적은 것을 고쳤다. 새로 받은 그림은 없다. 쪽빛 채움(`fill-blue`)만 가공할 때 밝기와 채도를 올려 8,542바이트에서 10,470바이트가 되었고, 배포용 UI 그림은 54장 **868,900바이트**다. 위 표의 바이트와 화면은 1.41.0 때의 기록이다.

서랍은 `drawer` 그림으로 테만 두르고 속은 한지 결(`--grain`)을 깐다. 고른 책갈피의 먹 밑줄과 음량 줄의 홈은 `fill-ink`를, 머리 줄·만든 이들·끝맺음의 낙관은 `title-seal`을, 끝맺음의 '수련을 잇는다'는 타이틀 단추의 그림을 함께 쓴다. 이 환경의 Chromium으로 고치기 전과 뒤를 다시 재니 상태 112건의 사각형 10,341개 가운데 타이틀의 판 번호 칸 너비 5건만 달랐다(고정한 너비를 뺀 것이다).
