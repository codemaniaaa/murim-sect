# 문파 대전과 열 문파의 전장

2026-12-13 · 1.77.0 · [문서 지도](README.md) · [원화와 생성 프롬프트](design/art-guide.md#쉰다섯째-묶음-열-문파의-전장과-깃발과-행렬)

현경 초입부터 **대전 → 전장 확대**로 들어간다. 깃발은 문파를 살펴보는 단추다. 같은 깃발을 다시 누르면 공략 중인 곳으로 돌아온다. 다른 곳을 살펴보는 중에도 출정 단추에는 실제로 갈 곳의 이름이 적혀 있다.

![혈랑곡을 54% 공략한 전장](images/campaign-siege.webp)

## 출정에서 평정까지

1. [천마교를 미리 본 화면](images/campaign-preview.webp)에서 바로 출정하면 현재 맞수인 혈랑곡으로 향한다.
2. [하계 무대](images/campaign-stage.webp)에서 푸른 학 깃발을 든 기수가 대열을 이끈다. 전장에서는 실제 진행률에 따라 아군이 전진하고 맞수 쪽 인원이 줄어든다. 인물 수는 남은 병력의 비율을 표현한다. 정확한 값과 예상 시간은 아래에 적는다.
3. [복속 사건이 도착하면](images/campaign-victory.webp) 상대 깃발이 기울고 조공과 복속 낙관을 4.2초 동안 보여 준다. 자동 출정은 이때도 계속된다. 다음 출정지와 직전 승전 결과는 따로 표시한다.
4. [천마교까지 복속하면](images/campaign-clear.webp) 열 문파를 평정한 낙관이 남는다. 지도에서 아무 문파나 눌러 본거지를 다시 볼 수 있다. 기존 [조공과 전력 계산](design/sect.md#문파-대전), 공략 순서와 저장 형식은 그대로다.

| 맞수와 본거지 | 문파 깃발 | 맞수와 본거지 | 문파 깃발 |
| --- | --- | --- | --- |
| [흑풍채](../public/assets/campaign-land-1.webp) | [회오리](../public/assets/campaign-flag-1.webp) | [귀검장](../public/assets/campaign-land-6.webp) | [푸른 불꽃](../public/assets/campaign-flag-6.webp) |
| [청사방](../public/assets/campaign-land-2.webp) | [뱀](../public/assets/campaign-flag-2.webp) | [흑살문](../public/assets/campaign-land-7.webp) | [교차 문양](../public/assets/campaign-flag-7.webp) |
| [철기보](../public/assets/campaign-land-3.webp) | [말](../public/assets/campaign-flag-3.webp) | [사혼궁](../public/assets/campaign-land-8.webp) | [혼령](../public/assets/campaign-flag-8.webp) |
| [혈랑곡](../public/assets/campaign-land-4.webp) | [늑대](../public/assets/campaign-flag-4.webp) | [혈교](../public/assets/campaign-land-9.webp) | [붉은 연꽃](../public/assets/campaign-flag-9.webp) |
| [만독문](../public/assets/campaign-land-5.webp) | [전갈](../public/assets/campaign-flag-5.webp) | [천마교](../public/assets/campaign-land-10.webp) | [귀면](../public/assets/campaign-flag-10.webp) |

## 화면과 조작

| 390×844 대전 책갈피 | 320×640 글자 200% | 같은 화면의 명령과 남은 시간 |
| --- | --- | --- |
| ![흑살문 공략](images/campaign-phone.webp) | ![두 열로 놓인 깃발](images/campaign-large-text.webp) | ![공략 시간과 현재 상태](images/campaign-large-order.webp) |

- 확대할 때 같은 지도와 출정 단추를 창 안으로 옮긴다. Tab과 Shift+Tab은 창 안을 순환하고, 닫기와 Esc는 원래 단추로 돌아간다.
- 연출 줄이기에서는 발걸음, 낙관이 찍히는 동작과 불꽃을 멈추고 정수 진행률이 달라질 때만 대열의 위치를 갱신한다.
- [전장 그림과 행렬](../src/stage/campaign.ts), [창과 표시 상태](../src/ui/campaign.ts), [대전 단위 테스트](../src/stage/campaign.test.ts)를 분리했다. 전경을 못 받으면 바탕색이 남고, 금장 깃발을 못 받으면 원래 깃발로 대체한다.

## 확인한 범위

- `npm run typecheck`, `npm test` 90개 파일 1,052건, `npm run build`, `npm run test:browser`와 `npm run test:release`를 통과했다. 검사용 상태로 관전 중 승전, 자동 출정, 선계의 향화 표시, 마지막 복속과 그림 일부 누락을 확인했다.
- `npm run test:browser -- --with-title`에서 모바일 표지를 다섯 번 측정했다. 입문 전 대전 그림은 받지 않았다. 표지의 전체 요청 수는 기존 123~124건에서 113~114건으로 줄었다. 새 게임용 그림 28개의 전체 크기는 2,207,944바이트이며 화면에 필요한 전장부터 불러온다.
- PC와 휴대폰 너비에서 Chrome으로 확인했다. 화면 예시는 검사용 진행 상태다. 실제 모바일 기기에서의 프레임 속도와 발열은 측정하지 않았다.
