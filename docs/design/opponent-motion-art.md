# 상대 무인의 동작 원화

2026-12-13 · 1.91.0 · [동작 비교와 영상](../opponent-motion.md) · [그림 제작 안내](art-guide.md)

내장 ImageGen에 기존 상대의 전신화를 참고 그림으로 주었다. 새 원화는 PNG 14장이다. 강호와 선방에서 쓰는 52종의 상대에게 세 자세씩 주고, 맞수 여섯 명에게는 기존 공격과 패배 자세에 어울리는 피격 그림을 더했다. 일반 야차와 태고 야차는 같은 대기 그림을 쓰지만 동작은 서로 다르다.

## 가공과 검수

`npx tsx tools/art/process.ts --opponents-only`로 다시 가공한다. [가공 스크립트](../../tools/art/process.ts)는 2픽셀 단위로 연결된 부분을 모으고, 위에서부터 세 칸씩 묶어 왼쪽부터 자른다. 4·5·6번 원화의 빈자리에는 안개가 남아서 투명도 하한을 각각 175·205·102로 잡았다. 상한 244까지 선형으로 환산해 윤곽을 살렸다. 발끝 쪽 12%의 불투명도를 기준으로 중심을 구한다. 게임 파일 162장은 [그림 목록](../../src/stage/sprites.json)의 `opponentActions`와 `rivalHits`에서 찾을 수 있다.

원화에 이웃한 인물이 붙으면 `Leave a wide fully transparent gutter on each side of every figure, especially between the extended hand and the next character.`를 보탠다. 손끝과 옷자락, 뿔, 요호의 꼬리가 빠지지 않았는지 [전체 비교 화면](../opponent-motion.md#전체-동작-비교)에서 확인한다. 인물은 오른쪽을 보고 있고 비무 무대에서 좌우를 뒤집는다.

## 원화와 게임 파일

같은 그림이 여러 서열에서 쓰이면 처음 만나는 한 곳을 적었다. 마지막 여섯 줄의 공격과 패배 그림은 [기존 맞수 원화](../boss-arenas.md)로 만들었다.

| 원화 | 상대 | 대기 | 공격 | 피격 | 패배 |
| --- | --- | --- | --- | --- | --- |
| [1번](../../art/raw/opponent-1.png) | 서열 100위 산적 | [참고 그림](../../public/assets/foe-tough.webp) | [공격](../../public/assets/opponent-tough-attack.webp) | [피격](../../public/assets/opponent-tough-hit.webp) | [패배](../../public/assets/opponent-tough-bow.webp) |
| [1번](../../art/raw/opponent-1.png) | 서열 99위 낭인 | [참고 그림](../../public/assets/foe-2-fast.webp) | [공격](../../public/assets/opponent-2-fast-attack.webp) | [피격](../../public/assets/opponent-2-fast-hit.webp) | [패배](../../public/assets/opponent-2-fast-bow.webp) |
| [1번](../../art/raw/opponent-1.png) | 서열 98위 도객 | [참고 그림](../../public/assets/foe-heavy.webp) | [공격](../../public/assets/opponent-heavy-attack.webp) | [피격](../../public/assets/opponent-heavy-hit.webp) | [패배](../../public/assets/opponent-heavy-bow.webp) |
| [1번](../../art/raw/opponent-1.png) | 서열 90위 낭인 · 적풍객 | [참고 그림](../../public/assets/foe-challenger-19.webp) | [공격](../../public/assets/opponent-challenger-19-attack.webp) | [피격](../../public/assets/opponent-challenger-19-hit.webp) | [패배](../../public/assets/opponent-challenger-19-bow.webp) |
| [2번](../../art/raw/opponent-2.png) | 서열 64위 표사 | [참고 그림](../../public/assets/foe-2-tough.webp) | [공격](../../public/assets/opponent-2-tough-attack.webp) | [피격](../../public/assets/opponent-2-tough-hit.webp) | [패배](../../public/assets/opponent-2-tough-bow.webp) |
| [2번](../../art/raw/opponent-2.png) | 서열 63위 살수 | [참고 그림](../../public/assets/foe-fast.webp) | [공격](../../public/assets/opponent-fast-attack.webp) | [피격](../../public/assets/opponent-fast-hit.webp) | [패배](../../public/assets/opponent-fast-bow.webp) |
| [2번](../../art/raw/opponent-2.png) | 서열 62위 창수 | [참고 그림](../../public/assets/foe-2-heavy.webp) | [공격](../../public/assets/opponent-2-heavy-attack.webp) | [피격](../../public/assets/opponent-2-heavy-hit.webp) | [패배](../../public/assets/opponent-2-heavy-bow.webp) |
| [2번](../../art/raw/opponent-2.png) | 서열 42위 살수 · 홍면 | [참고 그림](../../public/assets/foe-challenger-23.webp) | [공격](../../public/assets/opponent-challenger-23-attack.webp) | [피격](../../public/assets/opponent-challenger-23-hit.webp) | [패배](../../public/assets/opponent-challenger-23-bow.webp) |
| [3번](../../art/raw/opponent-3.png) | 서열 28위 권사 | [참고 그림](../../public/assets/foe-3-tough.webp) | [공격](../../public/assets/opponent-3-tough-attack.webp) | [피격](../../public/assets/opponent-3-tough-hit.webp) | [패배](../../public/assets/opponent-3-tough-bow.webp) |
| [3번](../../art/raw/opponent-3.png) | 서열 27위 검객 | [참고 그림](../../public/assets/foe-3-fast.webp) | [공격](../../public/assets/opponent-3-fast-attack.webp) | [피격](../../public/assets/opponent-3-fast-hit.webp) | [패배](../../public/assets/opponent-3-fast-bow.webp) |
| [3번](../../art/raw/opponent-3.png) | 서열 26위 협객 | [참고 그림](../../public/assets/foe-3-heavy.webp) | [공격](../../public/assets/opponent-3-heavy-attack.webp) | [피격](../../public/assets/opponent-3-heavy-hit.webp) | [패배](../../public/assets/opponent-3-heavy-bow.webp) |
| [3번](../../art/raw/opponent-3.png) | 서열 6위 검객 · 금봉 | [참고 그림](../../public/assets/foe-challenger-26.webp) | [공격](../../public/assets/opponent-challenger-26-attack.webp) | [피격](../../public/assets/opponent-challenger-26-hit.webp) | [패배](../../public/assets/opponent-challenger-26-bow.webp) |
| [4번](../../art/raw/opponent-4.png) | 선방 103위 야차 | [참고 그림](../../public/assets/foe-immortal-tough.webp) | [공격](../../public/assets/opponent-immortal-tough-attack.webp) | [피격](../../public/assets/opponent-immortal-tough-hit.webp) | [패배](../../public/assets/opponent-immortal-tough-bow.webp) |
| [4번](../../art/raw/opponent-4.png) | 선방 105위 요호 | [참고 그림](../../public/assets/foe-immortal-fast.webp) | [공격](../../public/assets/opponent-immortal-fast-attack.webp) | [피격](../../public/assets/opponent-immortal-fast-hit.webp) | [패배](../../public/assets/opponent-immortal-fast-bow.webp) |
| [4번](../../art/raw/opponent-4.png) | 선방 104위 귀선 | [참고 그림](../../public/assets/foe-immortal-heavy.webp) | [공격](../../public/assets/opponent-immortal-heavy-attack.webp) | [피격](../../public/assets/opponent-immortal-heavy-hit.webp) | [패배](../../public/assets/opponent-immortal-heavy-bow.webp) |
| [4번](../../art/raw/opponent-4.png) | 선방 97위 야차 · 적각 | [참고 그림](../../public/assets/foe-challenger-27.webp) | [공격](../../public/assets/opponent-challenger-27-attack.webp) | [피격](../../public/assets/opponent-challenger-27-hit.webp) | [패배](../../public/assets/opponent-challenger-27-bow.webp) |
| [5번](../../art/raw/opponent-5.png) | 선방 67위 만 년 야차 | [참고 그림](../../public/assets/foe-immortal-2-tough.webp) | [공격](../../public/assets/opponent-immortal-2-tough-attack.webp) | [피격](../../public/assets/opponent-immortal-2-tough-hit.webp) | [패배](../../public/assets/opponent-immortal-2-tough-bow.webp) |
| [5번](../../art/raw/opponent-5.png) | 선방 69위 만 년 요호 | [참고 그림](../../public/assets/foe-immortal-2-fast.webp) | [공격](../../public/assets/opponent-immortal-2-fast-attack.webp) | [피격](../../public/assets/opponent-immortal-2-fast-hit.webp) | [패배](../../public/assets/opponent-immortal-2-fast-bow.webp) |
| [5번](../../art/raw/opponent-5.png) | 선방 68위 만 년 귀선 | [참고 그림](../../public/assets/foe-immortal-2-heavy.webp) | [공격](../../public/assets/opponent-immortal-2-heavy-attack.webp) | [피격](../../public/assets/opponent-immortal-2-heavy-hit.webp) | [패배](../../public/assets/opponent-immortal-2-heavy-bow.webp) |
| [5번](../../art/raw/opponent-5.png) | 선방 49위 십만 년 야차 · 염라 | [참고 그림](../../public/assets/foe-challenger-31.webp) | [공격](../../public/assets/opponent-challenger-31-attack.webp) | [피격](../../public/assets/opponent-challenger-31-hit.webp) | [패배](../../public/assets/opponent-challenger-31-bow.webp) |
| [6번](../../art/raw/opponent-6.png) | 선방 31위 천만 년 야차 | [참고 그림](../../public/assets/foe-immortal-3-tough.webp) | [공격](../../public/assets/opponent-immortal-3-tough-attack.webp) | [피격](../../public/assets/opponent-immortal-3-tough-hit.webp) | [패배](../../public/assets/opponent-immortal-3-tough-bow.webp) |
| [6번](../../art/raw/opponent-6.png) | 선방 33위 천만 년 요호 | [참고 그림](../../public/assets/foe-immortal-3-fast.webp) | [공격](../../public/assets/opponent-immortal-3-fast-attack.webp) | [피격](../../public/assets/opponent-immortal-3-fast-hit.webp) | [패배](../../public/assets/opponent-immortal-3-fast-bow.webp) |
| [6번](../../art/raw/opponent-6.png) | 선방 32위 천만 년 귀선 | [참고 그림](../../public/assets/foe-immortal-3-heavy.webp) | [공격](../../public/assets/opponent-immortal-3-heavy-attack.webp) | [피격](../../public/assets/opponent-immortal-3-heavy-hit.webp) | [패배](../../public/assets/opponent-immortal-3-heavy-bow.webp) |
| [6번](../../art/raw/opponent-6.png) | 선방 13위 억 년 야차 · 벽해 | [참고 그림](../../public/assets/foe-challenger-34.webp) | [공격](../../public/assets/opponent-challenger-34-attack.webp) | [피격](../../public/assets/opponent-challenger-34-hit.webp) | [패배](../../public/assets/opponent-challenger-34-bow.webp) |
| [7번](../../art/raw/opponent-7.png) | 서열 97위 산적 | [참고 그림](../../public/assets/foe-challenger-1.webp) | [공격](../../public/assets/opponent-challenger-1-attack.webp) | [피격](../../public/assets/opponent-challenger-1-hit.webp) | [패배](../../public/assets/opponent-challenger-1-bow.webp) |
| [7번](../../art/raw/opponent-7.png) | 서열 96위 낭인 | [참고 그림](../../public/assets/foe-challenger-2.webp) | [공격](../../public/assets/opponent-challenger-2-attack.webp) | [피격](../../public/assets/opponent-challenger-2-hit.webp) | [패배](../../public/assets/opponent-challenger-2-bow.webp) |
| [7번](../../art/raw/opponent-7.png) | 서열 95위 도객 | [참고 그림](../../public/assets/foe-challenger-3.webp) | [공격](../../public/assets/opponent-challenger-3-attack.webp) | [피격](../../public/assets/opponent-challenger-3-hit.webp) | [패배](../../public/assets/opponent-challenger-3-bow.webp) |
| [7번](../../art/raw/opponent-7.png) | 선방 106위 야차 | [참고 그림](../../public/assets/foe-challenger-4.webp) | [공격](../../public/assets/opponent-challenger-4-attack.webp) | [피격](../../public/assets/opponent-challenger-4-hit.webp) | [패배](../../public/assets/opponent-challenger-4-bow.webp) |
| [8번](../../art/raw/opponent-8.png) | 선방 108위 요호 | [참고 그림](../../public/assets/foe-challenger-5.webp) | [공격](../../public/assets/opponent-challenger-5-attack.webp) | [피격](../../public/assets/opponent-challenger-5-hit.webp) | [패배](../../public/assets/opponent-challenger-5-bow.webp) |
| [8번](../../art/raw/opponent-8.png) | 선방 107위 귀선 | [참고 그림](../../public/assets/foe-challenger-6.webp) | [공격](../../public/assets/opponent-challenger-6-attack.webp) | [피격](../../public/assets/opponent-challenger-6-hit.webp) | [패배](../../public/assets/opponent-challenger-6-bow.webp) |
| [8번](../../art/raw/opponent-8.png) | 서열 61위 표사 | [참고 그림](../../public/assets/foe-challenger-7.webp) | [공격](../../public/assets/opponent-challenger-7-attack.webp) | [피격](../../public/assets/opponent-challenger-7-hit.webp) | [패배](../../public/assets/opponent-challenger-7-bow.webp) |
| [8번](../../art/raw/opponent-8.png) | 서열 60위 살수 | [참고 그림](../../public/assets/foe-challenger-8.webp) | [공격](../../public/assets/opponent-challenger-8-attack.webp) | [피격](../../public/assets/opponent-challenger-8-hit.webp) | [패배](../../public/assets/opponent-challenger-8-bow.webp) |
| [9번](../../art/raw/opponent-9.png) | 서열 65위 창수 | [참고 그림](../../public/assets/foe-challenger-9.webp) | [공격](../../public/assets/opponent-challenger-9-attack.webp) | [피격](../../public/assets/opponent-challenger-9-hit.webp) | [패배](../../public/assets/opponent-challenger-9-bow.webp) |
| [9번](../../art/raw/opponent-9.png) | 선방 70위 만 년 야차 | [참고 그림](../../public/assets/foe-challenger-10.webp) | [공격](../../public/assets/opponent-challenger-10-attack.webp) | [피격](../../public/assets/opponent-challenger-10-hit.webp) | [패배](../../public/assets/opponent-challenger-10-bow.webp) |
| [9번](../../art/raw/opponent-9.png) | 선방 72위 만 년 요호 | [참고 그림](../../public/assets/foe-challenger-11.webp) | [공격](../../public/assets/opponent-challenger-11-attack.webp) | [피격](../../public/assets/opponent-challenger-11-hit.webp) | [패배](../../public/assets/opponent-challenger-11-bow.webp) |
| [9번](../../art/raw/opponent-9.png) | 선방 71위 만 년 귀선 | [참고 그림](../../public/assets/foe-challenger-12.webp) | [공격](../../public/assets/opponent-challenger-12-attack.webp) | [피격](../../public/assets/opponent-challenger-12-hit.webp) | [패배](../../public/assets/opponent-challenger-12-bow.webp) |
| [10번](../../art/raw/opponent-10.png) | 서열 25위 권사 | [참고 그림](../../public/assets/foe-challenger-13.webp) | [공격](../../public/assets/opponent-challenger-13-attack.webp) | [피격](../../public/assets/opponent-challenger-13-hit.webp) | [패배](../../public/assets/opponent-challenger-13-bow.webp) |
| [10번](../../art/raw/opponent-10.png) | 서열 24위 검객 | [참고 그림](../../public/assets/foe-challenger-14.webp) | [공격](../../public/assets/opponent-challenger-14-attack.webp) | [피격](../../public/assets/opponent-challenger-14-hit.webp) | [패배](../../public/assets/opponent-challenger-14-bow.webp) |
| [10번](../../art/raw/opponent-10.png) | 서열 29위 협객 | [참고 그림](../../public/assets/foe-challenger-15.webp) | [공격](../../public/assets/opponent-challenger-15-attack.webp) | [피격](../../public/assets/opponent-challenger-15-hit.webp) | [패배](../../public/assets/opponent-challenger-15-bow.webp) |
| [10번](../../art/raw/opponent-10.png) | 선방 34위 천만 년 야차 | [참고 그림](../../public/assets/foe-challenger-16.webp) | [공격](../../public/assets/opponent-challenger-16-attack.webp) | [피격](../../public/assets/opponent-challenger-16-hit.webp) | [패배](../../public/assets/opponent-challenger-16-bow.webp) |
| [11번](../../art/raw/opponent-11.png) | 선방 36위 천만 년 요호 | [참고 그림](../../public/assets/foe-challenger-17.webp) | [공격](../../public/assets/opponent-challenger-17-attack.webp) | [피격](../../public/assets/opponent-challenger-17-hit.webp) | [패배](../../public/assets/opponent-challenger-17-bow.webp) |
| [11번](../../art/raw/opponent-11.png) | 선방 35위 천만 년 귀선 | [참고 그림](../../public/assets/foe-challenger-18.webp) | [공격](../../public/assets/opponent-challenger-18-attack.webp) | [피격](../../public/assets/opponent-challenger-18-hit.webp) | [패배](../../public/assets/opponent-challenger-18-bow.webp) |
| [11번](../../art/raw/opponent-11.png) | 서열 78위 낭인 · 청립 | [참고 그림](../../public/assets/foe-challenger-20.webp) | [공격](../../public/assets/opponent-challenger-20-attack.webp) | [피격](../../public/assets/opponent-challenger-20-hit.webp) | [패배](../../public/assets/opponent-challenger-20-bow.webp) |
| [11번](../../art/raw/opponent-11.png) | 서열 66위 낭인 · 취송자 | [참고 그림](../../public/assets/foe-challenger-21.webp) | [공격](../../public/assets/opponent-challenger-21-attack.webp) | [피격](../../public/assets/opponent-challenger-21-hit.webp) | [패배](../../public/assets/opponent-challenger-21-bow.webp) |
| [12번](../../art/raw/opponent-12.png) | 서열 54위 살수 · 월영 | [참고 그림](../../public/assets/foe-challenger-22.webp) | [공격](../../public/assets/opponent-challenger-22-attack.webp) | [피격](../../public/assets/opponent-challenger-22-hit.webp) | [패배](../../public/assets/opponent-challenger-22-bow.webp) |
| [12번](../../art/raw/opponent-12.png) | 서열 30위 살수 · 설화 | [참고 그림](../../public/assets/foe-challenger-24.webp) | [공격](../../public/assets/opponent-challenger-24-attack.webp) | [피격](../../public/assets/opponent-challenger-24-hit.webp) | [패배](../../public/assets/opponent-challenger-24-bow.webp) |
| [12번](../../art/raw/opponent-12.png) | 서열 18위 검객 · 창해검 | [참고 그림](../../public/assets/foe-challenger-25.webp) | [공격](../../public/assets/opponent-challenger-25-attack.webp) | [피격](../../public/assets/opponent-challenger-25-hit.webp) | [패배](../../public/assets/opponent-challenger-25-bow.webp) |
| [12번](../../art/raw/opponent-12.png) | 선방 85위 백 년 야차 · 빙람 | [참고 그림](../../public/assets/foe-challenger-28.webp) | [공격](../../public/assets/opponent-challenger-28-attack.webp) | [피격](../../public/assets/opponent-challenger-28-hit.webp) | [패배](../../public/assets/opponent-challenger-28-bow.webp) |
| [13번](../../art/raw/opponent-13.png) | 선방 73위 천 년 야차 · 금린 | [참고 그림](../../public/assets/foe-challenger-29.webp) | [공격](../../public/assets/opponent-challenger-29-attack.webp) | [피격](../../public/assets/opponent-challenger-29-hit.webp) | [패배](../../public/assets/opponent-challenger-29-bow.webp) |
| [13번](../../art/raw/opponent-13.png) | 선방 61위 만 년 야차 · 녹우 | [참고 그림](../../public/assets/foe-challenger-30.webp) | [공격](../../public/assets/opponent-challenger-30-attack.webp) | [피격](../../public/assets/opponent-challenger-30-hit.webp) | [패배](../../public/assets/opponent-challenger-30-bow.webp) |
| [13번](../../art/raw/opponent-13.png) | 선방 37위 백만 년 야차 · 백염 | [참고 그림](../../public/assets/foe-challenger-32.webp) | [공격](../../public/assets/opponent-challenger-32-attack.webp) | [피격](../../public/assets/opponent-challenger-32-hit.webp) | [패배](../../public/assets/opponent-challenger-32-bow.webp) |
| [13번](../../art/raw/opponent-13.png) | 선방 25위 천만 년 야차 · 자뢰 | [참고 그림](../../public/assets/foe-challenger-33.webp) | [공격](../../public/assets/opponent-challenger-33-attack.webp) | [피격](../../public/assets/opponent-challenger-33-hit.webp) | [패배](../../public/assets/opponent-challenger-33-bow.webp) |
| [14번](../../art/raw/opponent-14.png) | 서열 5위 도왕 | [참고 그림](../../public/assets/foe-final-0.webp) | [공격](../../public/assets/rival-action-king-attack.webp) | [피격](../../public/assets/opponent-king-hit.webp) | [패배](../../public/assets/rival-action-king-bow.webp) |
| [14번](../../art/raw/opponent-14.png) | 서열 4위 창성 | [참고 그림](../../public/assets/foe-final-1.webp) | [공격](../../public/assets/rival-action-star-attack.webp) | [피격](../../public/assets/opponent-star-hit.webp) | [패배](../../public/assets/rival-action-star-bow.webp) |
| [14번](../../art/raw/opponent-14.png) | 서열 3위 권황 | [참고 그림](../../public/assets/foe-final-2.webp) | [공격](../../public/assets/rival-action-emperor-attack.webp) | [피격](../../public/assets/opponent-emperor-hit.webp) | [패배](../../public/assets/rival-action-emperor-bow.webp) |
| [14번](../../art/raw/opponent-14.png) | 서열 2위 마존 | [참고 그림](../../public/assets/foe-final-3.webp) | [공격](../../public/assets/rival-action-lord-attack.webp) | [피격](../../public/assets/opponent-lord-hit.webp) | [패배](../../public/assets/rival-action-lord-bow.webp) |
| [14번](../../art/raw/opponent-14.png) | 서열 1위 검신 | [참고 그림](../../public/assets/foe-final-4.webp) | [공격](../../public/assets/rival-action-sage-attack.webp) | [피격](../../public/assets/opponent-sage-hit.webp) | [패배](../../public/assets/rival-action-sage-bow.webp) |
| [14번](../../art/raw/opponent-14.png) | 선방 1위 태고 야차 | [참고 그림](../../public/assets/foe-immortal-3-tough.webp) | [공격](../../public/assets/rival-action-yaksha-attack.webp) | [피격](../../public/assets/opponent-yaksha-hit.webp) | [패배](../../public/assets/rival-action-yaksha-bow.webp) |

## 생성 프롬프트

참고 그림은 위 표의 묶음별 순서대로 투명한 224×280 칸에 215×269 이내로 맞추어 놓았다. 1~13번은 가로 한 줄에 네 명, 14번은 세 명씩 두 줄이다. 아래 각 항목은 해당 원화의 전체 프롬프트다.

<details>
<summary>1번 원화</summary>

```text
Use case: stylized-concept
Asset: transparent PNG production sprite atlas for an original wuxia fantasy game. Portrait 3:4 composition.
Reference image is a horizontal lineup of FOUR different adult characters, from left to right. Match their exact faces, costumes, colors, hair, accessories and props. Repaint in new action poses in the same exquisite fine ink lines and detailed painterly manhwa shading, strong clean silhouettes, plausible adult anatomy and grounded feet. Each character stays facing RIGHT, in side or three quarter profile like the reference.
Draw a strict regular grid of exactly TWELVE isolated full-body drawings, 4 rows stacked vertically, 3 columns across. All cells of equal size. Each ROW belongs to ONE different character from the lineup, copied in THREE DISTINCT poses left to right.
ROW 1 = reference character 1 only: burly brown clad bandit with tied hair and bulky wooden prop.
ROW 2 = reference character 2 only: slender olive green ragged wanderer with wide straw hat.
ROW 3 = reference character 3 only: longhaired maroon one shoulder robe fighter.
ROW 4 = reference character 4 only: dark brown warrior with red scarf and high ponytail, open palm.
Repeat these actions across every row:
LEFT column: dynamic ATTACK, steps far toward the RIGHT, weight over bent front knee, arm reaching right in a powerful forward motion, fabric sweeping left.
MIDDLE column: HIT reaction, upright recoil visibly arching BACKWARD to the LEFT, head thrown back, planted feet staggered, arms pulled up defensively. No damage, no blood.
RIGHT column: graceful DEFEAT, down LOW on one knee, torso bending toward the RIGHT, head bowed, hand at the ground. Quiet exhausted concession, whole body visible, much shorter than the standing pose.
Keep visible TRANSPARENT GUTTERS around every single person. Each character is centered fully within their own cell, all their props, tails, shoes and hair within it. Leave an outer transparent margin including the rightmost toes. No touching, no overlaps, no cropping or extraneous pieces. True transparent empty alpha background. NO ground, cast shadow, auras, effects, trails, grid lines, text, labels, borders, logos or watermarks.
```

</details>

<details>
<summary>2번 원화</summary>

```text
Use case: stylized-concept
Asset: transparent PNG production sprite atlas for an original wuxia fantasy game. Portrait 3:4 composition.
Reference image is a horizontal lineup of FOUR different adult characters, from left to right. Match their exact faces, costumes, colors, hair, accessories and props. Repaint in new action poses in the same exquisite fine ink lines and detailed painterly manhwa shading, strong clean silhouettes, plausible adult anatomy and grounded feet. Each character stays facing RIGHT, in side or three quarter profile like the reference.
Draw a strict regular grid of exactly TWELVE isolated full-body drawings, 4 rows stacked vertically, 3 columns across. All cells of equal size. Each ROW belongs to ONE different character from the lineup, copied in THREE DISTINCT poses left to right.
ROW 1 = reference character 1 only: yellow tunic bearded man with round woven shield.
ROW 2 = reference character 2 only: masked stealth fighter in charcoal grey and long flowing scarves.
ROW 3 = reference character 3 only: rust red tunic man with forehead band.
ROW 4 = reference character 4 only: red demon mask, crimson and black ornate martial costume.
Repeat these actions across every row:
LEFT column: dynamic ATTACK, steps far toward the RIGHT, weight over bent front knee, arm reaching right in a powerful forward motion, fabric sweeping left.
MIDDLE column: HIT reaction, upright recoil visibly arching BACKWARD to the LEFT, head thrown back, planted feet staggered, arms pulled up defensively. No damage, no blood.
RIGHT column: graceful DEFEAT, down LOW on one knee, torso bending toward the RIGHT, head bowed, hand at the ground. Quiet exhausted concession, whole body visible, much shorter than the standing pose.
Keep visible TRANSPARENT GUTTERS around every single person. Each character is centered fully within their own cell, all their props, tails, shoes and hair within it. Leave an outer transparent margin including the rightmost toes. No touching, no overlaps, no cropping or extraneous pieces. True transparent empty alpha background. NO ground, cast shadow, auras, effects, trails, grid lines, text, labels, borders, logos or watermarks. Keep each figure compact at only 75 percent of the space in its cell. Leave generous clear empty padding on all sides. Increase separation of columns, especially the first two. Minimize extended props. The first figure MUST NOT touch the second.
```

</details>

<details>
<summary>3번 원화</summary>

```text
Use case: stylized-concept
Asset: transparent PNG production sprite atlas for an original wuxia fantasy game. Portrait 3:4 composition.
Reference image is a horizontal lineup of FOUR different adult characters, from left to right. Match their exact faces, costumes, colors, hair, accessories and props. Repaint in new action poses in the same exquisite fine ink lines and detailed painterly manhwa shading, strong clean silhouettes, plausible adult anatomy and grounded feet. Each character stays facing RIGHT, in side or three quarter profile like the reference.
Draw a strict regular grid of exactly TWELVE isolated full-body drawings, 4 rows stacked vertically, 3 columns across. All cells of equal size. Each ROW belongs to ONE different character from the lineup, copied in THREE DISTINCT poses left to right.
ROW 1 = reference character 1 only: massive bald monk with bronze arm rings and mustard sash.
ROW 2 = reference character 2 only: agile young swordsman with purple robes.
ROW 3 = reference character 3 only: tall composed swordsman with dark green over white robes.
ROW 4 = reference character 4 only: regal woman in green and gold court dress with crimson cape.
Repeat these actions across every row:
LEFT column: dynamic ATTACK, steps far toward the RIGHT, weight over bent front knee, arm reaching right in a powerful forward motion, fabric sweeping left.
MIDDLE column: HIT reaction, upright recoil visibly arching BACKWARD to the LEFT, head thrown back, planted feet staggered, arms pulled up defensively. No damage, no blood.
RIGHT column: graceful DEFEAT, down LOW on one knee, torso bending toward the RIGHT, head bowed, hand at the ground. Quiet exhausted concession, whole body visible, much shorter than the standing pose.
Keep visible TRANSPARENT GUTTERS around every single person. Each character is centered fully within their own cell, all their props, tails, shoes and hair within it. Leave an outer transparent margin including the rightmost toes. No touching, no overlaps, no cropping or extraneous pieces. True transparent empty alpha background. NO ground, cast shadow, auras, effects, trails, grid lines, text, labels, borders, logos or watermarks. Keep each figure compact at only 75 percent of the space in its cell. Leave generous clear empty padding on all sides. Increase separation of columns, especially the first two. Minimize extended props. The first figure MUST NOT touch the second.
```

</details>

<details>
<summary>4번 원화</summary>

```text
Use case: stylized-concept
Asset: transparent PNG production sprite atlas for an original wuxia fantasy game. Portrait 3:4 composition.
Reference image is a horizontal lineup of FOUR different adult characters, from left to right. Match their exact faces, costumes, colors, hair, accessories and props. Repaint in new action poses in the same exquisite fine ink lines and detailed painterly manhwa shading, strong clean silhouettes, plausible adult anatomy and grounded feet. Each character stays facing RIGHT, in side or three quarter profile like the reference.
Draw a strict regular grid of exactly TWELVE isolated full-body drawings, 4 rows stacked vertically, 3 columns across. All cells of equal size. Each ROW belongs to ONE different character from the lineup, copied in THREE DISTINCT poses left to right.
ROW 1 = reference character 1 only: grey horned ogre with bronze armor, ragged tan waistcloth.
ROW 2 = reference character 2 only: fox woman in tan clothing with three peach fox tails.
ROW 3 = reference character 3 only: elder silver hair, monochrome dark grey long robes and crescent staff.
ROW 4 = reference character 4 only: muscular red skinned black haired horned ogre in gold armor and prayer beads.
Repeat these actions across every row:
LEFT column: dynamic ATTACK, steps far toward the RIGHT, weight over bent front knee, arm reaching right in a powerful forward motion, fabric sweeping left.
MIDDLE column: HIT reaction, upright recoil visibly arching BACKWARD to the LEFT, head thrown back, planted feet staggered, arms pulled up defensively. No damage, no blood.
RIGHT column: graceful DEFEAT, down LOW on one knee, torso bending toward the RIGHT, head bowed, hand at the ground. Quiet exhausted concession, whole body visible, much shorter than the standing pose.
Keep visible TRANSPARENT GUTTERS around every single person. Each character is centered fully within their own cell, all their props, tails, shoes and hair within it. Leave an outer transparent margin including the rightmost toes. No touching, no overlaps, no cropping or extraneous pieces. True transparent empty alpha background. NO ground, cast shadow, auras, effects, trails, grid lines, text, labels, borders, logos or watermarks. Keep each figure compact at only 75 percent of the space in its cell. Leave generous clear empty padding on all sides. Increase separation of columns, especially the first two. Minimize extended props. The first figure MUST NOT touch the second.
```

</details>

<details>
<summary>5번 원화</summary>

```text
Use case: stylized-concept
Asset: transparent PNG production sprite atlas for an original wuxia fantasy game. Portrait 3:4 composition.
Reference image is a horizontal lineup of FOUR different adult characters, from left to right. Match their exact faces, costumes, colors, hair, accessories and props. Repaint in new action poses in the same exquisite fine ink lines and detailed painterly manhwa shading, strong clean silhouettes, plausible adult anatomy and grounded feet. Each character stays facing RIGHT, in side or three quarter profile like the reference.
Draw a strict regular grid of exactly TWELVE isolated full-body drawings, 4 rows stacked vertically, 3 columns across. All cells of equal size. Each ROW belongs to ONE different character from the lineup, copied in THREE DISTINCT poses left to right.
ROW 1 = reference character 1 only: blue grey horned ogre with heavy bronze armor.
ROW 2 = reference character 2 only: fox woman in lavender clothing with many peach fox tails.
ROW 3 = reference character 3 only: white hair, dusky purple long robes, tall black hat and crescent staff.
ROW 4 = reference character 4 only: black skinned horned ogre with brilliant fiery red mane and flowing red ribbons.
Repeat these actions across every row:
LEFT column: dynamic ATTACK, steps far toward the RIGHT, weight over bent front knee, arm reaching right in a powerful forward motion, fabric sweeping left.
MIDDLE column: HIT reaction, upright recoil visibly arching BACKWARD to the LEFT, head thrown back, planted feet staggered, arms pulled up defensively. No damage, no blood.
RIGHT column: graceful DEFEAT, down LOW on one knee, torso bending toward the RIGHT, head bowed, hand at the ground. Quiet exhausted concession, whole body visible, much shorter than the standing pose.
Keep visible TRANSPARENT GUTTERS around every single person. Each character is centered fully within their own cell, all their props, tails, shoes and hair within it. Leave an outer transparent margin including the rightmost toes. No touching, no overlaps, no cropping or extraneous pieces. True transparent empty alpha background. NO ground, cast shadow, auras, effects, trails, grid lines, text, labels, borders, logos or watermarks. Keep each figure compact at only 75 percent of the space in its cell. Leave generous clear empty padding on all sides. Increase separation of columns, especially the first two. Minimize extended props. The first figure MUST NOT touch the second.
```

</details>

<details>
<summary>6번 원화</summary>

```text
Use case: stylized-concept
Asset: transparent PNG production sprite atlas for an original wuxia fantasy game. Portrait 3:4 composition.
Reference image is a horizontal lineup of FOUR different adult characters, from left to right. Match their exact faces, costumes, colors, hair, accessories and props. Repaint in new action poses in the same exquisite fine ink lines and detailed painterly manhwa shading, strong clean silhouettes, plausible adult anatomy and grounded feet. Each character stays facing RIGHT, in side or three quarter profile like the reference.
Draw a strict regular grid of exactly TWELVE isolated full-body drawings, 4 rows stacked vertically, 3 columns across. All cells of equal size. Each ROW belongs to ONE different character from the lineup, copied in THREE DISTINCT poses left to right.
ROW 1 = reference character 1 only: ancient grey horned ogre with grey beard and ruined rusty red cape.
ROW 2 = reference character 2 only: white fox spirit woman in ivory with many white tails.
ROW 3 = reference character 3 only: elegant silver haired man in black and gold robe with large gilded crescent staff.
ROW 4 = reference character 4 only: giant blue skin horned ogre in cobalt and gold, white mane and beard.
Repeat these actions across every row:
LEFT column: dynamic ATTACK, steps far toward the RIGHT, weight over bent front knee, arm reaching right in a powerful forward motion, fabric sweeping left.
MIDDLE column: HIT reaction, upright recoil visibly arching BACKWARD to the LEFT, head thrown back, planted feet staggered, arms pulled up defensively. No damage, no blood.
RIGHT column: graceful DEFEAT, down LOW on one knee, torso bending toward the RIGHT, head bowed, hand at the ground. Quiet exhausted concession, whole body visible, much shorter than the standing pose.
Keep visible TRANSPARENT GUTTERS around every single person. Each character is centered fully within their own cell, all their props, tails, shoes and hair within it. Leave an outer transparent margin including the rightmost toes. No touching, no overlaps, no cropping or extraneous pieces. True transparent empty alpha background. NO ground, cast shadow, auras, effects, trails, grid lines, text, labels, borders, logos or watermarks. Keep each figure compact at only 75 percent of the space in its cell. Leave generous clear empty padding on all sides. Increase separation of columns, especially the first two. Minimize extended props. The first figure MUST NOT touch the second.
```

</details>

<details>
<summary>7번 원화</summary>

```text
Use case: stylized-concept
Asset: transparent PNG production sprite atlas for an original wuxia fantasy game. Portrait 3:4 composition.
Reference image is a horizontal lineup of FOUR different adult characters, from left to right. Match their exact faces, costumes, colors, hair, accessories and props. Repaint in new action poses in the same exquisite fine ink lines and detailed painterly manhwa shading, strong clean silhouettes, plausible adult anatomy and grounded feet. Each character stays facing RIGHT, in side or three quarter profile like the reference.
Draw a strict regular grid of exactly TWELVE isolated full-body drawings, 4 rows stacked vertically, 3 columns across. All cells of equal size. Each ROW belongs to ONE different character from the lineup, copied in THREE DISTINCT poses left to right.
ROW 1 = reference character 1 only: bearded bare fist brawler in yellow, red and brown furs with big wooden beads.
ROW 2 = reference character 2 only: woman martial artist in blue and white, long dark ponytail, open palm.
ROW 3 = reference character 3 only: bearded green clad traveler in broad straw hat with straw cape.
ROW 4 = reference character 4 only: dark red horned muscular ogre with lavender skirt and long dark hair.
Repeat these actions across every row:
LEFT column: dynamic ATTACK, steps far toward the RIGHT, weight over bent front knee, arm reaching right in a powerful forward motion, fabric sweeping left.
MIDDLE column: HIT reaction, upright recoil visibly arching BACKWARD to the LEFT, head thrown back, planted feet staggered, arms pulled up defensively. No damage, no blood.
RIGHT column: graceful DEFEAT, down LOW on one knee, torso bending toward the RIGHT, head bowed, hand at the ground. Quiet exhausted concession, whole body visible, much shorter than the standing pose.
Keep visible TRANSPARENT GUTTERS around every single person. Each character is centered fully within their own cell, all their props, tails, shoes and hair within it. Leave an outer transparent margin including the rightmost toes. No touching, no overlaps, no cropping or extraneous pieces. True transparent empty alpha background. NO ground, cast shadow, auras, effects, trails, grid lines, text, labels, borders, logos or watermarks. Keep each figure compact at only 75 percent of the space in its cell. Leave generous clear empty padding on all sides. Increase separation of columns, especially the first two. Minimize extended props. The first figure MUST NOT touch the second.
```

</details>

<details>
<summary>8번 원화</summary>

```text
Use case: stylized-concept
Asset: transparent PNG production sprite atlas for an original wuxia fantasy game. Portrait 3:4 composition.
Reference image is a horizontal lineup of FOUR different adult characters, from left to right. Match their exact faces, costumes, colors, hair, accessories and props. Repaint in new action poses in the same exquisite fine ink lines and detailed painterly manhwa shading, strong clean silhouettes, plausible adult anatomy and grounded feet. Each character stays facing RIGHT, in side or three quarter profile like the reference.
Draw a strict regular grid of exactly TWELVE isolated full-body drawings, 4 rows stacked vertically, 3 columns across. All cells of equal size. Each ROW belongs to ONE different character from the lineup, copied in THREE DISTINCT poses left to right.
ROW 1 = reference character 1 only: red fox lady in rose and burgundy, multiple orange tails.
ROW 2 = reference character 2 only: scholar in indigo and teal robes with ornate dark staff.
ROW 3 = reference character 3 only: bearded commander in bronze and navy, gold cape and bronze shield.
ROW 4 = reference character 4 only: masked fighter in burgundy and black with wild high ponytail.
Repeat these actions across every row:
LEFT column: dynamic ATTACK, steps far toward the RIGHT, weight over bent front knee, arm reaching right in a powerful forward motion, fabric sweeping left.
MIDDLE column: HIT reaction, upright recoil visibly arching BACKWARD to the LEFT, head thrown back, planted feet staggered, arms pulled up defensively. No damage, no blood.
RIGHT column: graceful DEFEAT, down LOW on one knee, torso bending toward the RIGHT, head bowed, hand at the ground. Quiet exhausted concession, whole body visible, much shorter than the standing pose.
Keep visible TRANSPARENT GUTTERS around every single person. Each character is centered fully within their own cell, all their props, tails, shoes and hair within it. Leave an outer transparent margin including the rightmost toes. No touching, no overlaps, no cropping or extraneous pieces. True transparent empty alpha background. NO ground, cast shadow, auras, effects, trails, grid lines, text, labels, borders, logos or watermarks. Keep each figure compact at only 75 percent of the space in its cell. Leave generous clear empty padding on all sides. Increase separation of columns, especially the first two. Minimize extended props. The first figure MUST NOT touch the second.
```

</details>

<details>
<summary>9번 원화</summary>

```text
Use case: stylized-concept
Asset: transparent PNG production sprite atlas for an original wuxia fantasy game. Portrait 3:4 composition.
Reference image is a horizontal lineup of FOUR different adult characters, from left to right. Match their exact faces, costumes, colors, hair, accessories and props. Repaint in new action poses in the same exquisite fine ink lines and detailed painterly manhwa shading, strong clean silhouettes, plausible adult anatomy and grounded feet. Each character stays facing RIGHT, in side or three quarter profile like the reference.
Draw a strict regular grid of exactly TWELVE isolated full-body drawings, 4 rows stacked vertically, 3 columns across. All cells of equal size. Each ROW belongs to ONE different character from the lineup, copied in THREE DISTINCT poses left to right.
ROW 1 = reference character 1 only: tall red robed guard with red sash and silver armor.
ROW 2 = reference character 2 only: green ogre with silvery wild hair, turquoise beads and red belt.
ROW 3 = reference character 3 only: dark haired fox woman with multiple indigo tails in navy blue.
ROW 4 = reference character 4 only: white haired magician in ornate purple and gold and crescent staff.
Repeat these actions across every row:
LEFT column: dynamic ATTACK, steps far toward the RIGHT, weight over bent front knee, arm reaching right in a powerful forward motion, fabric sweeping left.
MIDDLE column: HIT reaction, upright recoil visibly arching BACKWARD to the LEFT, head thrown back, planted feet staggered, arms pulled up defensively. No damage, no blood.
RIGHT column: graceful DEFEAT, down LOW on one knee, torso bending toward the RIGHT, head bowed, hand at the ground. Quiet exhausted concession, whole body visible, much shorter than the standing pose.
Keep visible TRANSPARENT GUTTERS around every single person. Each character is centered fully within their own cell, all their props, tails, shoes and hair within it. Leave an outer transparent margin including the rightmost toes. No touching, no overlaps, no cropping or extraneous pieces. True transparent empty alpha background. NO ground, cast shadow, auras, effects, trails, grid lines, text, labels, borders, logos or watermarks. Keep each figure compact at only 75 percent of the space in its cell. Leave generous clear empty padding on all sides. Increase separation of columns, especially the first two. Minimize extended props. The first figure MUST NOT touch the second.
```

</details>

<details>
<summary>10번 원화</summary>

```text
Use case: stylized-concept
Asset: transparent PNG production sprite atlas for an original wuxia fantasy game. Portrait 3:4 composition.
Reference image is a horizontal lineup of FOUR different adult characters, from left to right. Match their exact faces, costumes, colors, hair, accessories and props. Repaint in new action poses in the same exquisite fine ink lines and detailed painterly manhwa shading, strong clean silhouettes, plausible adult anatomy and grounded feet. Each character stays facing RIGHT, in side or three quarter profile like the reference.
Draw a strict regular grid of exactly TWELVE isolated full-body drawings, 4 rows stacked vertically, 3 columns across. All cells of equal size. Each ROW belongs to ONE different character from the lineup, copied in THREE DISTINCT poses left to right.
ROW 1 = reference character 1 only: elder bald muscular monk in golden yellow with beads.
ROW 2 = reference character 2 only: athletic woman martial artist in emerald green robes and gold feathers.
ROW 3 = reference character 3 only: bearded noble in embroidered burgundy with gold fan.
ROW 4 = reference character 4 only: blue gray skinned ogre with dark red mane, dark purple skirt and gold armor.
Repeat these actions across every row:
LEFT column: dynamic ATTACK, steps far toward the RIGHT, weight over bent front knee, arm reaching right in a powerful forward motion, fabric sweeping left.
MIDDLE column: HIT reaction, upright recoil visibly arching BACKWARD to the LEFT, head thrown back, planted feet staggered, arms pulled up defensively. No damage, no blood.
RIGHT column: graceful DEFEAT, down LOW on one knee, torso bending toward the RIGHT, head bowed, hand at the ground. Quiet exhausted concession, whole body visible, much shorter than the standing pose.
Keep visible TRANSPARENT GUTTERS around every single person. Each character is centered fully within their own cell, all their props, tails, shoes and hair within it. Leave an outer transparent margin including the rightmost toes. No touching, no overlaps, no cropping or extraneous pieces. True transparent empty alpha background. NO ground, cast shadow, auras, effects, trails, grid lines, text, labels, borders, logos or watermarks. Keep each figure compact at only 75 percent of the space in its cell. Leave generous clear empty padding on all sides. Increase separation of columns, especially the first two. Minimize extended props. The first figure MUST NOT touch the second.
```

</details>

<details>
<summary>11번 원화</summary>

```text
Use case: stylized-concept
Asset: transparent PNG production sprite atlas for an original wuxia fantasy game. Portrait 3:4 composition.
Reference image is a horizontal lineup of FOUR different adult characters, from left to right. Match their exact faces, costumes, colors, hair, accessories and props. Repaint in new action poses in the same exquisite fine ink lines and detailed painterly manhwa shading, strong clean silhouettes, plausible adult anatomy and grounded feet. Each character stays facing RIGHT, in side or three quarter profile like the reference.
Draw a strict regular grid of exactly TWELVE isolated full-body drawings, 4 rows stacked vertically, 3 columns across. All cells of equal size. Each ROW belongs to ONE different character from the lineup, copied in THREE DISTINCT poses left to right.
ROW 1 = reference character 1 only: white fox lady in red robes with many cream tails.
ROW 2 = reference character 2 only: elderly white bearded sage, green, white and gold robes and sun staff.
ROW 3 = reference character 3 only: young wanderer in blue and white with wide straw hat.
ROW 4 = reference character 4 only: elder in ragged olive and brown with grey hair and long grey beard, gourd on belt.
Repeat these actions across every row:
LEFT column: dynamic ATTACK, steps far toward the RIGHT, weight over bent front knee, arm reaching right in a powerful forward motion, fabric sweeping left.
MIDDLE column: HIT reaction, upright recoil visibly arching BACKWARD to the LEFT, head thrown back, planted feet staggered, arms pulled up defensively. No damage, no blood.
RIGHT column: graceful DEFEAT, down LOW on one knee, torso bending toward the RIGHT, head bowed, hand at the ground. Quiet exhausted concession, whole body visible, much shorter than the standing pose.
Keep visible TRANSPARENT GUTTERS around every single person. Each character is centered fully within their own cell, all their props, tails, shoes and hair within it. Leave an outer transparent margin including the rightmost toes. No touching, no overlaps, no cropping or extraneous pieces. True transparent empty alpha background. NO ground, cast shadow, auras, effects, trails, grid lines, text, labels, borders, logos or watermarks. Keep each figure compact at only 75 percent of the space in its cell. Leave generous clear empty padding on all sides. Increase separation of columns, especially the first two. Minimize extended props. The first figure MUST NOT touch the second.
```

</details>

<details>
<summary>12번 원화</summary>

```text
Use case: stylized-concept
Asset: transparent PNG production sprite atlas for an original wuxia fantasy game. Portrait 3:4 composition.
Reference image is a horizontal lineup of FOUR different adult characters, from left to right. Match their exact faces, costumes, colors, hair, accessories and props. Repaint in new action poses in the same exquisite fine ink lines and detailed painterly manhwa shading, strong clean silhouettes, plausible adult anatomy and grounded feet. Each character stays facing RIGHT, in side or three quarter profile like the reference.
Draw a strict regular grid of exactly TWELVE isolated full-body drawings, 4 rows stacked vertically, 3 columns across. All cells of equal size. Each ROW belongs to ONE different character from the lineup, copied in THREE DISTINCT poses left to right.
ROW 1 = reference character 1 only: masked fighter in deep indigo dark hood and cloak.
ROW 2 = reference character 2 only: white-haired masked woman in gold-trimmed cream and plum robes.
ROW 3 = reference character 3 only: young swordsman in embroidered royal blue with dark long hair.
ROW 4 = reference character 4 only: blue horned giant with bright white fur trimmed blue and silver armor, white beard.
Repeat these actions across every row:
LEFT column: dynamic ATTACK, steps far toward the RIGHT, weight over bent front knee, arm reaching right in a powerful forward motion, fabric sweeping left.
MIDDLE column: HIT reaction, upright recoil visibly arching BACKWARD to the LEFT, head thrown back, planted feet staggered, arms pulled up defensively. No damage, no blood.
RIGHT column: graceful DEFEAT, down LOW on one knee, torso bending toward the RIGHT, head bowed, hand at the ground. Quiet exhausted concession, whole body visible, much shorter than the standing pose.
Keep visible TRANSPARENT GUTTERS around every single person. Each character is centered fully within their own cell, all their props, tails, shoes and hair within it. Leave an outer transparent margin including the rightmost toes. No touching, no overlaps, no cropping or extraneous pieces. True transparent empty alpha background. NO ground, cast shadow, auras, effects, trails, grid lines, text, labels, borders, logos or watermarks. Keep each figure compact at only 75 percent of the space in its cell. Leave generous clear empty padding on all sides. Increase separation of columns, especially the first two. Minimize extended props. The first figure MUST NOT touch the second.
```

</details>

<details>
<summary>13번 원화</summary>

```text
Use case: stylized-concept
Asset: transparent PNG production sprite atlas for an original wuxia fantasy game. Portrait 3:4 composition.
Reference image is a horizontal lineup of FOUR different adult characters, from left to right. Match their exact faces, costumes, colors, hair, accessories and props. Repaint in new action poses in the same exquisite fine ink lines and detailed painterly manhwa shading, strong clean silhouettes, plausible adult anatomy and grounded feet. Each character stays facing RIGHT, in side or three quarter profile like the reference.
Draw a strict regular grid of exactly TWELVE isolated full-body drawings, 4 rows stacked vertically, 3 columns across. All cells of equal size. Each ROW belongs to ONE different character from the lineup, copied in THREE DISTINCT poses left to right.
ROW 1 = reference character 1 only: bright gold ogre in GOLD armor and flowing black hair.
ROW 2 = reference character 2 only: green ogre in SILVER armor with emerald crystals and green mane.
ROW 3 = reference character 3 only: white ogre with ivory and RED details, beard, red horns and red sash.
ROW 4 = reference character 4 only: purple skinned ogre with gold horns and royal PURPLE and gold armor.
Repeat these actions across every row:
LEFT column: dynamic ATTACK, steps far toward the RIGHT, weight over bent front knee, arm reaching right in a powerful forward motion, fabric sweeping left.
MIDDLE column: HIT reaction, upright recoil visibly arching BACKWARD to the LEFT, head thrown back, planted feet staggered, arms pulled up defensively. No damage, no blood.
RIGHT column: graceful DEFEAT, down LOW on one knee, torso bending toward the RIGHT, head bowed, hand at the ground. Quiet exhausted concession, whole body visible, much shorter than the standing pose.
Keep visible TRANSPARENT GUTTERS around every single person. Each character is centered fully within their own cell, all their props, tails, shoes and hair within it. Leave an outer transparent margin including the rightmost toes. No touching, no overlaps, no cropping or extraneous pieces. True transparent empty alpha background. NO ground, cast shadow, auras, effects, trails, grid lines, text, labels, borders, logos or watermarks. Keep each figure compact at only 75 percent of the space in its cell. Leave generous clear empty padding on all sides. Increase separation of columns, especially the first two. Minimize extended props. The first figure MUST NOT touch the second.
```

</details>

<details>
<summary>14번 원화</summary>

```text
Use case: stylized-concept
Asset: transparent PNG production sprite atlas of six characters recoiling for original wuxia game. Landscape 3:2.
Reference image shows SIX different adult characters. Match their exact faces, costumes, colors, hair, accessories, props, order and position. Change all six characters to the SAME ACTION: a dynamic standing HIT reaction, visibly recoiling backwards to the LEFT, head tilted up toward upper RIGHT, arms lifted defensively and staggered feet planted. No blood or damage. All face RIGHT in profile. Flowing fabric. Same exquisite fine ink lines and painterly manhwa shading, plausible adult proportions, detailed and clear.
Grid of 3 columns across and 2 rows. Top row: dark brown fur collared lord, green robed commander, elderly martial artist in ochre. Bottom row: dark red long haired lord, pale blue and white elderly sage, grey horned bearded armored ogre.
Each character is centered fully within their own cell, all their props, shoes and hair within it. Leave an outer transparent margin. Wide transparent gutters, no touching, no overlaps, no cropping or extraneous pieces. True transparent empty alpha background. NO ground, cast shadow, effects, trails, grid lines, text, labels, borders, logos or watermarks.
```

</details>
