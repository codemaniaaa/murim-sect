# 비무의 잔상과 지면 충격파

2026-12-13 · 1.93.0 · [문서 지도](README.md) · [비무 영상](images/aftershock.mp4) · [효과음](duel-sounds.md)

영상에는 삼류의 적풍객, 초절정의 홍면, 도겁의 벽해가 차례로 등장한다. [무공](duel-arts.md)이 닿은 순간부터 0.245초 동안 서로 다른 궤적이 남는다. 강타와 결정타에는 지면을 따라 번지는 빛과 돌조각을 더했다.

| 검기 | 장풍 | 기공 |
| --- | --- | --- |
| ![위아래로 휘는 검기](images/aftershock-sword.webp) | ![홍면 앞에 겹쳐진 세 겹의 장풍](images/aftershock-palm.webp) | ![벽해 앞에 모이는 기공](images/aftershock-qi.webp) |
| 올려베기와 내려베기의 방향을 따라 곡선 두 개가 휜다. | 세 겹의 바람이 부채처럼 펼쳐진다. | 두 줄이 서로 감기다가 앞쪽에서 소용돌이친다. |

## 강타와 결정타

![벽해가 패배를 인정하는 순간 뒤편으로 퍼지는 옥빛 충격파](images/aftershock-finish.webp)

- 평타에는 잔상과 옅은 먼지만 남긴다. 강타 때는 발밑에서 파편 아홉 개가 튀고, 승리가 확정된 결정타에는 열다섯 개가 튄다. 돌은 한 번 작게 튄 뒤 멎는다.
- [무대](../src/stage/stage.ts)는 마지막 한 번의 타격만 기억한다. 두 사람이 물러나도 잔상은 처음 맞은 자리에 남는다. 인물과 피해 숫자는 새 효과보다 앞에 그린다. 다음 판에 들어가거나 연출 줄이기를 켜면 잔상을 걷는다.
- [잔상과 파편 계산](../src/stage/aftershock.ts)은 타격 뒤 흐른 시간에 따라 달라진다. 평타는 275밀리초, 강타는 398밀리초, 결정타는 464밀리초에 끝난다. 실제 피해나 보상, 비무첩의 예측은 바뀌지 않는다. 반복전은 기존의 가벼운 연출을 유지한다.

## 작은 화면

폭 640px 이하의 일반 비무에서 업적과 초식 알림은 결과와 대사가 걷힌 뒤에 읽을 수 있다. 앞서 읽던 알림은 남은 시간만큼, 비무 중에 생긴 알림은 처음부터 보여 준다. 자동 반복에서는 알림이 계속 밀리지 않게 바로 보여 준다.

| 390×844 | 320×568에서 200% 확대 | 확대 화면에서 알림 재개 |
| --- | --- | --- |
| ![휴대폰 배치의 기공](images/aftershock-phone.webp) | ![확대한 비무 화면](images/aftershock-zoom.webp) | ![세 건의 업적이 다시 나타난 모습](images/aftershock-toast.webp) |

## 확인한 범위

[단위 검사](../src/stage/aftershock.test.ts)로 20·60·120fps에서 충격파의 반지름과 종료 시점, 파편의 포물선과 착지, 원화를 받기 전의 그리기를 확인한다. [Chrome 검사](../tools/browser-smoke.mjs)에서는 첫 비무 전 그림 요청, 실제 먼지 그리기, 연출 줄이기와 알림 보류를 살핀다.

영상은 Chrome 검사 빌드에서 각 판의 경지와 무공 레벨을 설정해 찍었다. 게임이 계산한 승패와 화면을 60분의 1초씩 진행했다. 게임이 예약한 소리를 같은 시간에 맞춰 `OfflineAudioContext`로 렌더링했다. 1216×496, 초당 60프레임, 18.9초, 48kHz 스테레오다. 실기기의 프레임 유지율과 스피커 지연은 따로 확인해야 한다.

## 흙먼지 원화

내장 ImageGen으로 [투명한 원화](../art/raw/duel-dust.png)를 만들었다. 원본은 1536×1024이고 [게임용 WebP](../public/assets/duel-dust.webp)는 480×320, 29,432바이트다. [붓 가공 스크립트](../tools/art/duel-brush.ts)는 `npx tsx tools/art/duel-brush.ts` 또는 `npm run art`로 실행한다. 그림은 연출을 켠 일반 비무에서만 처음 요청한다. 영상과 화면 기록은 배포 빌드에 포함되지 않는다.

### 생성 프롬프트

```text
Use case: stylized concept, single transparent particle texture for an original Korean martial arts game.
Produce one isolated monochrome BLACK INK dust plume on a genuinely TRANSPARENT background. Wide horizontal landscape canvas, 3:2. A puff of dusty earth swept to the RIGHT by a foot skidding along a dry stone courtyard, seen exactly from the side at ground level. Strict silhouette: starts as a low narrow spike at bottom LEFT, then a long low horizontal train with three beautiful curling organic tufts of airborne dust and dry-brush spray that rise toward the RIGHT, dissipating into a fine mist of airborne dots. The tallest plume is near 72% across. It has no hard edges at its underside. Layered, translucent traditional East Asian sumi-e brushwork, fine granulation and a few opaque black broken strokes showing swift wind across the bottom, expressive, drawn by hand. Delicate wispy negative spaces in the middle. A few tiny flying stone chips. Distinct curving wavelike forms, light and airy. VERY WIDE, LOW, asymmetric. Texture must fit completely in the middle 88 percent width and middle 58 percent height, surrounded on all sides by comfortable completely transparent margin. Vary only alpha, ink is black. No color, no paper, no white, no visible ground line, no scenery, no objects, no people, no weapon, no typography or signature, no border, no grid.
```
