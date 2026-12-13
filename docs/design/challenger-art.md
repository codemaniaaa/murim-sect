# 도전자와 경지 고수 원화

2026-12-13 · 1.88.0 · [게임 화면과 배치표](../challengers.md) · [그림 제작 안내](art-guide.md#도전자와-경지-고수)

내장 ImageGen으로 다섯 장을 그리고 선계 고수 한 장의 배경을 한 번 더 분리했다. 앞의 다섯 요청에서 참고한 그림은 [표사](../../public/assets/foe-2-tough.webp), [검객](../../public/assets/foe-3-fast.webp), [야차](../../public/assets/foe-immortal-2-tough.webp), [요호](../../public/assets/foe-immortal-fast.webp), [귀선](../../public/assets/foe-immortal-3-heavy.webp) 순이다. 여섯 번째 요청에는 선계 고수 첫 원화만 넣었다. 아래는 실제로 사용한 프롬프트다.

`npx tsx tools/art/challengers.ts`로 투명 원화의 인물을 나누고 얼굴 중심과 발 위치를 [그림 목록](../../src/stage/challengers.json)에 기록한다. 각 원화는 왼쪽 위부터 오른쪽으로 읽는다. 1~18은 윗줄에 강호 무인, 아랫줄에 선방 상대를 담았다. 19~26과 27~34는 각각 경지 순서로 배치했다.

### 초반 도전자

[원화](../../art/raw/challengers-1.png)에서 만든 게임용 파일은 [1](../../public/assets/foe-challenger-1.webp) · [2](../../public/assets/foe-challenger-2.webp) · [3](../../public/assets/foe-challenger-3.webp) · [4](../../public/assets/foe-challenger-4.webp) · [5](../../public/assets/foe-challenger-5.webp) · [6](../../public/assets/foe-challenger-6.webp)이다.

```text
Use case: stylized-concept
Asset type: Original Korean murim fantasy RPG character sprite atlas. A SQUARE transparent art sheet of exactly SIX separate isolated full-body figures, in a strict THREE COLUMNS by TWO ROWS grid. Each figure is a separate sprite to be cut out for a 2D side-view game.
Reference images 1 and 2 are examples of the ink outline, transparent cutout and proportions for martial artists. References 3, 4 and 5 show the three supernatural species in the same world. Use only as style and species guides, design NEW characters with distinct faces, colors and costumes.
Traditional delicate Korean ink linework and vivid mineral watercolors, precise ink contours in dark warm umber, richly shaded cloth and metal, high clarity and crisp silhouettes like painted animation cels. Elegant anatomically realistic adults, weight grounded, dynamic full body poses. All turn in three-quarter PROFILE FACING toward the RIGHT edge of the canvas, eyes looking to screen RIGHT, including the far right column. Neutral eye level. Each individual fighter has their entire head, hair, clothing, props, boots and both feet inside its own grid cell. Keep all props compact. Absolutely no overlapping or touching between cells. Empty transparent margins and gutters both vertically and horizontally. Centers at 16.7%, 50%, 83.3% x and 25%, 75% y. Feet aligned along y=46% and y=96%. Height per standing character 40 to 43 percent of entire image height. No visible grid, captions, scenery, paper background, frame, lettering, numbers, shadows, smoke, floor or effects. Pure transparent alpha outside figures.
TOP ROW, left to right, three wandering Korean fighters of the lower mountain passes:
1. A stout middle-aged bandit chief, bushy black beard, crimson cloth headband, ochre and red patchwork fur vest, brown pants, wooden bead necklace, punching stance fists clenched.
2. A lithe young adult female lone wanderer with a long black braid, pale blue robe and navy wide trousers, white scarf and blue hair ribbon flowing backwards in a low quick martial stance, one palm forward.
3. A tall grizzled saber traveler with a broad sloping woven brown rain hat, dark evergreen layered robes over cream, olive straw mantle, one curved silver saber held low near his leg, standing erect.
BOTTOM ROW, three supernatural immortals of the blue moon:
4. A broad ox-horned red-skinned male yaksha with flowing dark navy mane, brass shoulder armor and black waistcloth, huge clenched fists.
5. A graceful adult fox spirit woman with fox ears, three russet orange fluffy fox tails behind her, vivid red hair, flowing pearl and rose robes over leggings, crouching in a low running stance.
6. A tall elegant pale male ghost immortal, long black hair, high dark headdress, sweeping midnight blue Taoist robes with cyan embroidery, holding a vertical dark wooden spirit staff crowned by a teal ring.
Exactly two rows. SIX distinct figures. Right-facing, no clipping. Large empty spaces separate them. Transparent background.
```

### 중반 도전자

[원화](../../art/raw/challengers-2.png)에서 만든 게임용 파일은 [7](../../public/assets/foe-challenger-7.webp) · [8](../../public/assets/foe-challenger-8.webp) · [9](../../public/assets/foe-challenger-9.webp) · [10](../../public/assets/foe-challenger-10.webp) · [11](../../public/assets/foe-challenger-11.webp) · [12](../../public/assets/foe-challenger-12.webp)이다.

```text
Use case: stylized-concept
Asset type: Original Korean murim fantasy RPG character sprite atlas. A SQUARE transparent art sheet of exactly SIX separate isolated full-body figures, in a strict THREE COLUMNS by TWO ROWS grid. Each figure is a separate sprite to be cut out for a 2D side-view game.
Reference images 1 and 2 are examples of the ink outline, transparent cutout and proportions for martial artists. References 3, 4 and 5 show the three supernatural species in the same world. Use only as style and species guides, design NEW characters with distinct faces, colors and costumes.
Traditional delicate Korean ink linework and vivid mineral watercolors, precise ink contours in dark warm umber, richly shaded cloth and metal, high clarity and crisp silhouettes like painted animation cels. Elegant anatomically realistic adults, weight grounded, dynamic full body poses. All turn in three-quarter PROFILE FACING toward the RIGHT edge of the canvas, eyes looking to screen RIGHT, including the far right column. Neutral eye level. Each individual fighter has their entire head, hair, clothing, props, boots and both feet inside its own grid cell. Keep all props compact. Absolutely no overlapping or touching between cells. Empty transparent margins and gutters both vertically and horizontally. Centers at 16.7%, 50%, 83.3% x and 25%, 75% y. Feet aligned along y=46% and y=96%. Height per standing character 40 to 43 percent of entire image height. No visible grid, captions, scenery, paper background, frame, lettering, numbers, shadows, smoke, floor or effects. Pure transparent alpha outside figures.
TOP ROW, left to right, three elite martial masters of the river provinces:
1. A muscular mature escort captain, steel grey mustache and bun, imposing sea blue lamellar armor and bronze edging, tan traveling cloak, round bronze shield at his chest.
2. A nimble adult female shadow assassin in a low wide crouch, aubergine robes with crimson accents, high flying ponytail, tight black mask over her nose and mouth and boots, two fists poised.
3. Tall upright young male lancer in a bright vermilion uniform, silver chest ornament, tied-up black hair, holding one straight vertical red tasseled spear close to him.
BOTTOM ROW, three mystical ancient challengers:
4. Large strong fierce jade-green male yaksha, curled ram horns, white hair like a lion, copper and turquoise heavy armor, gold bangles, huge raised fists.
5. A beautiful adult fox sorceress in deep sapphire and silvery white garments, black silver-tipped fox ears and a wide fan of midnight blue fluffy fox tails behind her, low lunging dance stance.
6. Statuesque female ghost immortal with flowing silver hair and tall amethyst crown, elaborate violet and mauve embroidered silk layered robes trailing to ankles and a tall violet spirit staff with an ornamental golden crescent.
Exactly two rows. SIX distinct figures. Right-facing, no clipping. Large empty spaces separate them. Transparent background.
```

### 후반 도전자

[원화](../../art/raw/challengers-3.png)에서 만든 게임용 파일은 [13](../../public/assets/foe-challenger-13.webp) · [14](../../public/assets/foe-challenger-14.webp) · [15](../../public/assets/foe-challenger-15.webp) · [16](../../public/assets/foe-challenger-16.webp) · [17](../../public/assets/foe-challenger-17.webp) · [18](../../public/assets/foe-challenger-18.webp)이다.

```text
Use case: stylized-concept
Asset type: Original Korean murim fantasy RPG character sprite atlas. A SQUARE transparent art sheet of exactly SIX separate isolated full-body figures, in a strict THREE COLUMNS by TWO ROWS grid. Each figure is a separate sprite to be cut out for a 2D side-view game.
Reference images 1 and 2 are examples of the ink outline, transparent cutout and proportions for martial artists. References 3, 4 and 5 show the three supernatural species in the same world. Use only as style and species guides, design NEW characters with distinct faces, colors and costumes.
Traditional delicate Korean ink linework and vivid mineral watercolors, precise ink contours in dark warm umber, richly shaded cloth and metal, high clarity and crisp silhouettes like painted animation cels. Elegant anatomically realistic adults, weight grounded, dynamic full body poses. All turn in three-quarter PROFILE FACING toward the RIGHT edge of the canvas, eyes looking to screen RIGHT, including the far right column. Neutral eye level. Each individual fighter has their entire head, hair, clothing, props, boots and both feet inside its own grid cell. Keep all props compact. Absolutely no overlapping or touching between cells. Empty transparent margins and gutters both vertically and horizontally. Centers at 16.7%, 50%, 83.3% x and 25%, 75% y. Feet aligned along y=46% and y=96%. Height per standing character 40 to 43 percent of entire image height. No visible grid, captions, scenery, paper background, frame, lettering, numbers, shadows, smoke, floor or effects. Pure transparent alpha outside figures.
TOP ROW, left to right, three legendary master martial artists:
1. A stocky bareheaded senior fist master with short white eyebrows and a white beard, one shoulder saffron draped monk robe, prayer beads, red wrist bands, fists high in a strong grounded martial pose.
2. A beautiful adult female swordswoman, deep jade and ivory flowing cloud pattern martial robes and gold feather ornament in her black high ponytail, poised in a low wide swift stance, elegant silver sword angled downward close to her side, long ribbon flowing back.
3. A tall heroic noble lord with handsome black mustache and goatee, a small gilded crown, magnificent maroon silk cape over black and scarlet martial robes with gilded embroidery, holding a folded gold fan, proud upright posture.
BOTTOM ROW, three supreme celestial beings:
4. A gigantic indigo-black male yaksha, two golden horns, flaming crimson mane, heavy black and bright gold guardian lion armor, flexed arms and immense fists.
5. A regal adult white fox enchantress in rich red and golden embroidered layered robes over leggings, ivory hair, high fox ears and a sweeping mass of fluffy golden-white tails behind her, a low, graceful, energetic forward lunge.
6. A tall imperious pale ghost immortal emperor with long white beard, a high ornate imperial gold crown with dangling strings of jade, magnificent ivory and gold ceremonial robes with dark teal lining and a tall vertical sun staff with a gold disc.
Exactly two rows. SIX distinct figures. Right-facing, no clipping. Large empty spaces separate them. Transparent background.
```

### 강호 고수

[원화](../../art/raw/challengers-4.png)에서 만든 게임용 파일은 [19](../../public/assets/foe-challenger-19.webp) · [20](../../public/assets/foe-challenger-20.webp) · [21](../../public/assets/foe-challenger-21.webp) · [22](../../public/assets/foe-challenger-22.webp) · [23](../../public/assets/foe-challenger-23.webp) · [24](../../public/assets/foe-challenger-24.webp) · [25](../../public/assets/foe-challenger-25.webp) · [26](../../public/assets/foe-challenger-26.webp)이다.

```text
Use case: stylized-concept
Asset type: A landscape 3:2 transparent sprite sheet for an original Korean murim RPG. Exactly EIGHT isolated separate full-body NEW characters in a perfectly aligned grid FOUR COLUMNS x TWO ROWS. Use the first two martial artist references and last three fantasy spirit references as ink and watercolor style guides only. Same crisp dark outlines, beautiful layered rich mineral pigments, shaded folds of flowing silk. Detailed, dramatic side-view 2D game art. Every adult fighter faces towards screen RIGHT in a 3/4 side view. Full bodies, from the very top of the hairstyle to the soles of both feet. Anatomically correct. Each figure takes up only 20 percent of the sheet width and 41 percent of the sheet height. Centers on X=12.5%, 37.5%, 62.5%, 87.5%. Feet aligned at y=46% and 96%. Do NOT allow any part to overlap or touch another cell or another figure. Maintain WIDE transparent empty gutters between all 8 figures. No floor, no shadows, no magic effects, no scenery, no color swatches, no grid lines or frames, no text, no letters.
TOP ROW left to right:
1. Young adult vagabond with ponytail, red scarf billowing behind him, rough crimson and sepia robe, ready stance with one hand raised.
2. Swift woman traveler, bright blue silk martial robes, slim athletic stance, black braid and a broad woven straw hat, her face clearly visible underneath.
3. Middle-aged wandering master in weathered olive-green training clothes and brown mantle, flowing grey beard, a gourd at his belt, open palm stance.
4. Agile female assassin, indigo hooded cloak and a veil over her nose, moon silver and blue trim. Crouched in a poised martial stance.
BOTTOM ROW left to right:
5. Adult male shadow warrior wearing a single fierce red-and-black traditional Korean wooden mask, crimson and coal-black layered robes, low ready stance.
6. Beautiful mysterious woman assassin, long silver ponytail, black veil over nose, flowing white silk coat over dark plum robes, gold hairpin, one palm forward.
7. Young adult male sword master with dark hair, vivid cobalt blue embroidered robes, straight silver sword close to him, poised and focused.
8. A dignified warrior matriarch with a tall black updo, golden phoenix crown, dark jade robes with many golden embroideries and a narrow red cape, holding a downward sword close at her side.
FOUR characters on the top row, FOUR on bottom, every single one looking towards the right edge. Genuine transparent background with clean alpha. No cut off feet, hair, clothing or accessories.
```

### 선계 고수 첫 원화

[분리 전 원화](../../art/raw/challengers-5.png)에 남은 안개를 마지막 요청에서 걷었다.

```text
Use case: stylized-concept
Asset type: A landscape 3:2 transparent sprite sheet for an original Korean murim RPG. Exactly EIGHT isolated separate full-body NEW characters in a perfectly aligned grid FOUR COLUMNS x TWO ROWS. Use the first two martial artist references and last three fantasy spirit references as ink and watercolor style guides only. Same crisp dark outlines, beautiful layered rich mineral pigments, shaded folds of flowing silk. Detailed, dramatic side-view 2D game art. Every adult fighter faces towards screen RIGHT in a 3/4 side view. Full bodies, from the very top of the hairstyle to the soles of both feet. Anatomically correct. Each figure takes up only 20 percent of the sheet width and 41 percent of the sheet height. Centers on X=12.5%, 37.5%, 62.5%, 87.5%. Feet aligned at y=46% and 96%. Do NOT allow any part to overlap or touch another cell or another figure. Maintain WIDE transparent empty gutters between all 8 figures. No floor, no shadows, no magic effects, no scenery, no color swatches, no grid lines or frames, no text, no letters.
EIGHT legendary adult male yaksha spirit kings from a Korean celestial mountain world. Distinct faces, horns and impressive broad silhouettes. Towering, powerful, both fists clenched, different poses, heavy ornate antique armor, layered waist-plates, trousers, boots, rich, dramatic. Intricate fine ink drawing and glowing color.
TOP ROW left to right:
1. Ruddy terracotta skinned fierce yaksha with short ivory horns, dark brown beard and topknot, wooden prayer beads and bronze armor.
2. Cobalt-blue skin, long white hair, icy blue ram horns, white fur collar and navy armored robes.
3. Burnished gold skin, buffalo horns, a thick black mane and amber and golden guardian lion armor.
4. A pale green skin, jade antlers, green beard, emerald crystalline pauldrons on silver armor.
BOTTOM ROW left to right:
5. Charcoal-black skin with fiery orange eyes, blazing vermilion mane swept high, red horns and black volcanic armor with copper accents.
6. Pearl white skin with scarlet curving horns and red markings, gray braided beard, white and red armor, large braided red rope belt.
7. Purple skin, black and gold sweeping horns, long violet hair, night purple robes under golden dragon armor.
8. Powerful midnight blue storm king with two huge golden horns, wild silver mane and flowing white beard, blue and gold divine armor, a short blue cape.
FOUR characters on the top row, FOUR on bottom, every single one looking towards the right edge. Genuine transparent background with clean alpha. No cut off feet, hair, clothing or accessories.
```

### 선계 고수 배경 분리

[최종 투명 원화](../../art/raw/challengers-5-cut.png)에서 만든 게임용 파일은 [27](../../public/assets/foe-challenger-27.webp) · [28](../../public/assets/foe-challenger-28.webp) · [29](../../public/assets/foe-challenger-29.webp) · [30](../../public/assets/foe-challenger-30.webp) · [31](../../public/assets/foe-challenger-31.webp) · [32](../../public/assets/foe-challenger-32.webp) · [33](../../public/assets/foe-challenger-33.webp) · [34](../../public/assets/foe-challenger-34.webp)이다.

```text
Use case: background-extraction
Edit target: The provided sheet of eight fantasy yaksha warriors for a Korean game. Keep these same eight full body characters and designs, poses, colors, size, positions and orientation in the exact same FOUR columns TWO rows layout. Make precise isolated clean sprites for an animation studio. Change only the transparency. Remove every trace of the colored haze and background behind and BETWEEN them. Make all empty space 100 percent transparent (alpha 0), including outer edges and gaps in hair, costumes and ribbons. Keep the outline of each character crisp and strongly opaque. Leave an empty gutter between characters. No shadows, no fog, no halo, no decoration, no background at all. Keep everything from the tips of horns to feet uncropped. Return one transparent PNG atlas with true alpha.
```
