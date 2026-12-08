# 그림 원본

ChatGPT로 만든 그림의 원본을 받은 그대로 이 폴더에 올린다. 파일 이름과 규격은 [그림 제작 안내](../../docs/design/art-guide.md)에 있다.

상대의 그림은 `foe-*.png`(처음의 세 장)와 `foes-*-sheet.png`(한 장에 여럿)다. 한 장에 셋씩 받은 것은 왼쪽부터 버티는 쪽, 날랜 쪽, 한 방이 무거운 쪽이다.

가공한 결과는 `public/assets/`에 들어간다. 이 폴더의 파일은 고치지 않는다.

이 가운데 `title.png`, `ending.png`, `scene-*.png`(큰 순간의 그림 네 장), `paper.png`, `strokes-sheet.png`, `book-spine.webp`, `brand-logo.webp`, `menu-icons-sheet.webp`, `paper-fleck.png`, `book-binding.png`, `fx-cloud-sheet.png`, `stroke-rise.png`는 `tools/art/textures.ts`가 가공한다. 한지의 결과 제목 밑의 붓 자국, 굵은 붓 자국으로 엮은 막대의 긴 획은 `src/ui/textures/`에도 들어가고, 무공서의 책등과 제목의 손글씨, 머리 줄 메뉴의 물건 그림은 거기에만 들어간다.

`stat-tags-sheet.webp`(주인공 카드에 매다는 능력치 패)는 1.51.0에 썼다가 1.51.1에서 내렸다. 지금은 가공하지 않고 원본만 둔다.

`paper-fleck.png`(금박), `book-binding.png`(제본 실), `fx-cloud-sheet.png`(구름 셋), `stroke-rise.png`(치솟는 획)는 흰 바탕의 먹 그림이다. 2026-12-08에 받아 1.53.0에 넣었다. 금박과 제본 실은 `src/ui/textures/`에, 구름과 획은 `public/assets/`에 들어간다.
