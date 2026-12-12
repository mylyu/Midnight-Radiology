# 第五章《微光》美术和声音记录

## 病例与演示

本轮九张病例图的原图面板、作者、许可与裁剪范围见[病例图出处](ch5-nuclear-cases.md)。游戏用虚构人物串联不同患者的检查，每一组比较来自同一病例。心电门控插画用舒张、收缩两个轮廓示意心腔的变化。心肌灌注照片的两列对应负荷与静息。

第三班的投影条形图取自同一模体的 0° 和 90° 投影。第五班计数演示与新人的观察共用 `accumulatedCounts`、同一噪声实现及固定显示范围。操作中先收一段，再固定一版，点一次连收就能直接到第 20 段。回县后的画面由剧情驱动，不产生额外操作或奖励。

- 结合[心肌灌注 SPECT 共识](https://pmc.ncbi.nlm.nih.gov/articles/PMC12096082/)和[铷-82 发生器说明](https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/019414s038lbl.pdf)，秦姨的两次就诊分别用锝-99m 标记的 MIBI 与铷-82。铷-82 供应呼应第一班氟-18 运输延迟。
- [骨显像指南](https://pubmed.ncbi.nlm.nih.gov/27262701/)和[FDG PET/CT 指南](https://pmc.ncbi.nlm.nih.gov/articles/PMC4315529/)用于核对示踪剂分布、检查准备和标准化摄取值。断层对白参考[核医学图像重建](https://pmc.ncbi.nlm.nih.gov/articles/PMC1208889/)。

## 试听与停用

第五章原八段入场语音中，保留小唐、老周、主任、雯雯四段。宁宁和老钱直接进入情境，顾老师和许建平也由文字开场。移除这四段旧录音以及旧 PET 循环声。恢复素材需同时恢复绑定和预载清单。前三章及第四章的现用声音保留。

原合成机声来自 `scripts/trilogy-voice-equipment.py`，不是实录。[UPMC 检查说明](https://dam.upmc.com/services/imaging/services/pet-ct)提到可听见轻响和转动声。这里选用安静的三秒采集，后续对白沿用原点击提示。电话、短信按首句提示，操作员视角与现场角色分开。

## 新像素素材

使用内置 ImageGen，按角色或物件裁出透明图，Sharp 编码 WebP，按原仓库导入工具的 `--keep-webp` 模式登记内容哈希。机房宽 1344 像素，定位画面宽 1120 像素。两套物件整合为一张 1120 × 1120 透明图，按每格 224 像素、从左到右再向下的顺序取图。共用临床面板和图集，原尺寸生成稿未进部署目录。

下列为本次使用的生成提示和对应交付文件。文件链接从仓库 docs 目录解析。

### 拉杆箱姑娘和方姨

- [pat_c5_traveler](../app/public/assets/media/pat_c5_traveler.00523680299309a0.webp)，376 × 564，36,204 字节
- [pat_c5_mother](../app/public/assets/media/pat_c5_mother.87f1afe451d1eddb.webp)，376 × 564，21,570 字节

```text
ONE transparent pixel art JRPG sprite sheet in landscape 4:3, two isolated standing characters of equal height in TWO spaced columns on a fully transparent background separated by a wide clear gap in the exact center x=50%. Designed for splitting into individual visual novel sprites. Detailed hand-painted chunky pixel art sprites for a Chinese hospital drama, thin dark brown stepped pixel outlines, warm skin colors, slightly anime faces, lively expressive eyes and eyebrows, subtle blocky cel shading. Realistic six-head-tall adult proportions. Neutral front three-quarter pose looking slightly left as if speaking to a staff member. FULL BODY head to toe including both shoes, equal scale, grounded on same invisible baseline. LEFT half only: a 25 year old Chinese young WOMAN with a dark high ponytail, eyebrows raised in slight confusion asking for directions, ochre-yellow short quilted jacket over ivory sweater, blue jeans, white sneakers. She holds the extended handle of an upright small teal rolling suitcase with 4 wheels by her side, the full suitcase INCLUDING HANDLE is on the far LEFT of the woman. The suitcase and left person ENTIRELY INSIDE LEFT HALF. RIGHT half only: her 55 year old Chinese mother, short wavy dark hair with hints of grey, kind but tired face, a red plum cardigan over a light collared blouse, navy trousers, soft brown slip-on walking shoes. She is standing, holding a thin light blue medical folder at her chest under one arm. Each character centered at one quarter and three quarters of canvas respectively. Clean open space between characters. No captions, text, ground shadows, background, logos, panels or frame.
```

### 陈伯与陈教练

- [pat_c5_breakfast](../app/public/assets/media/pat_c5_breakfast.34d2961571f25d52.webp)，376 × 564，23,132 字节
- [pat_c5_coach](../app/public/assets/media/pat_c5_coach.8c1e084e0e9b3164.webp)，376 × 564，21,322 字节

```text
One wide 4:3 two-column sprite sheet set of two unrelated adult Chinese men for a contemporary Chinese hospital visual novel. Transparent background. Two full-body sprites side by side, from top of head to soles of both shoes, with a large clear empty gap between the two figures. JRPG sprite pixel art, clean stepped dark outlines, limited palette hand-clustered cel shading, warm expressive adult faces, natural adult proportions around 6 heads tall, subtle anime influence, neutral stance angled slightly toward each other. LEFT COLUMN centered at X=25%: sturdy 67 year old retired Chinese gentleman with grizzled hair, amused crooked smile, wearing a faded blue quilted jacket, light collared shirt, very dark jeans, brown walking shoes. Old-fashioned stainless steel thermos with steel cap in his right hand at his side. RIGHT COLUMN centered at X=75%: lanky young Chinese PE teacher, about 29 years old, short black hair, sheepish friendly grin, navy sports tracksuit with narrow white shoulder and leg stripes, red crewneck underneath, white trainers with red laces, an orange basketball tucked under his right arm, standing favoring his ankle, left hand in his pocket. Each standing alone with feet aligned on the same invisible baseline. Separate isolated individual game sprites on a real alpha transparent canvas. No letters, numbers, logos, captions, ground shadow, no scene or grid lines.
```

### 双探头 SPECT/CT 室

- [cg_c5_spect_room](../app/public/assets/media/cg_c5_spect_room.63709fcd14d6cf0c.webp)，1344 × 756，89,614 字节

```text
A single background illustration for a Chinese pixel art hospital game. WIDE landscape cinematic composition, 16:9. In a contemporary Chinese municipal hospital nuclear medicine department, stand to one side and see the whole distinctive dual head SPECT/CT gamma camera in the middle. NO PEOPLE. A long empty narrow pale teal cushioned patient imaging bed on a motorized pedestal extends toward viewer in three-quarter view and its far end extends through a large thick white and turquoise ring gantry. Most important, TWO DISTINCT broad thick white RECTANGULAR FLAT gamma detector heads on opposite sides of the bed, one raised above, one below the thin pallet. Each detector is much wider than bed, with a broad graphite grey flat detection face, both parallel to the bed. Both are connected visibly to the face of the round gantry by chunky support arms, sandwiching the far half of the scanning table with ample space for patient. The bulky flat detector heads should be obvious even in a thumbnail. Real nuclear medicine SPECT geometry. The CT ring behind is unobtrusive. Warm ivory, dusky teal wall paneling and brushed steel fittings, blue-grey speckled floor, lit ceiling panels, side storage cabinet, indirect warm afternoon light. Refined retro visual novel pixel art like a detailed 16-bit adventure game environment, clean stepped pixel edges, restrained shadows, eye-level, subtle atmosphere. No text, labels, logos, people, lettering, interface, border or overlays.
```

### 方姨足跟采集

- [cg_c5_spect_scan](../app/public/assets/media/cg_c5_spect_scan.f9caea307fa312f3.webp)，1120 × 630，82,922 字节

```text
Surgical edit of the first reference asset for the same pixel-art hospital visual novel. Recreate the SAME WIDE, 16:9 SPECT/CT scanner room, EXACT same camera position, cream & teal dual-head scanner with two large flat grey camera heads sandwiching the bed. ADD one fully clothed adult Chinese woman lying flat on her back on this examination table FEET FIRST for a heel scan. The right character from the second sheet (older lady with short wavy greying hair) is the patient; only this one person, no luggage, no daughter, no paperwork. Head on white pillow near the lower LEFT foreground end, red-plum cardigan and navy pants, hands on her belly. Legs point towards back RIGHT into machine, both feet together side by side in thin white socks, BOTH HEELS centered directly BETWEEN the two rectangular camera heads underneath upper detector for scanning, legs almost horizontal. Raise upper detector a little if needed so ankles and toes fit. Correct life-size small adult proportions and perspective consistent with the width of the table. Supine aligned on the long axis of teal couch. Preserve hospital background and shape, color, mounting and orientation of the equipment. Same fine outlined pixel artwork as the first image. No text, no UI, no other people.
```

### 替班短信里的小吴

- [char_c5_wu](../app/public/assets/media/char_c5_wu.d4fc81dfb8721de5.webp)，320 × 480，19,408 字节

```text
A single full-body game character sprite of a friendly Chinese female radiology technologist around age 30. She has short dark brown hair with a small pale blue hairclip and a lively amused smile, thin round dark glasses. Bent elbow holding a sheaf of off-white scheduling sheets and blue pen in front of her. Knee-length clean white hospital coat over muted teal-blue scrubs, a navy ID badge with no text, navy trousers, fully visible white sneakers. Expressive face, standing as if about to call to a colleague, looking a little right of camera, neutral stance. Chinese medical visual novel game. Precisely rendered vintage 16-bit pixel art with dark stepped pixel outlines, warm earthy colors, expressive slight anime features, natural adult proportions about six heads tall, pixelated cel shading, subtle highlights, no gradients. Tall format full-body, feet and hair fully in frame, transparent background, no ground or shadow, no scene, text, labels, rim, borders or logos.
```

### 林姐、小峻、秦姨与吴叔

- [pat_c5_lin](../app/public/assets/media/pat_c5_lin.c9320aa3d50dd4ec.webp)，376 × 564，20,182 字节
- [pat_c5_jun](../app/public/assets/media/pat_c5_jun.481f643212d3a4cb.webp)，376 × 564，31,622 字节
- [pat_c5_qin](../app/public/assets/media/pat_c5_qin.5b859c85adad3c15.webp)，376 × 564，30,440 字节
- [pat_c5_wu_rib](../app/public/assets/media/pat_c5_wu_rib.62c9358b8e852561.webp)，376 × 564，30,514 字节

```text
Create one production sprite sheet, portrait orientation 2:3, a precise TWO BY TWO GRID of FOUR fully clothed adult and teen Chinese hospital patient character sprites with generous TRANSPARENT SPACE between every sprite horizontally and vertically. Full body, four independent individual figures, each centered in their own quadrant with empty space around it. Each character occupies 42 percent of the TOTAL CANVAS HEIGHT (84% of their cell); all shoes and heads inside. No row overlaps, no dividing lines, no numbers, no captions, no logos or text and NO backdrop or ground. Retro Chinese medical visual novel video game pixel art with beautifully expressive faces, crisp dark stepped pixel edges, limited warm palette cel-shaded pixel clusters, believable adult 6 heads high proportions, standing relaxed facing slightly left in three quarter conversational pose.
TOP LEFT quadrant: middle aged Chinese woman 52, dark bob haircut and wispy fringe, wearing soft forest green long cardigan over a cream shirt, black pants and white sneakers. Holding a mobile phone near her chest, expression of worry.
TOP RIGHT quadrant: fully clothed Chinese teenage boy 16 years old with a black bowl haircut. A loose blue school tracksuit with sporty white stripes, sneakers. Using TWO grey underarm crutches one under each armpit to support weight off his sore RIGHT knee, shielding right foot slightly off the ground. Shy curious expression.
BOTTOM LEFT quadrant: 56-year-old stylish Chinese woman with softly curled short auburn hair, silver rimmed eyeglasses and a warm vermilion scarf, beige trench coat over dark slacks, practical comfortable shoes. One hand holding her eyeglasses, other resting on her hip. Raised eyebrow, lively.
BOTTOM RIGHT quadrant: broad Chinese gentleman in his mid-sixties, thick greying hair, strong brows, a neatly trimmed moustache, ochre brown corduroy jacket over blue plaid shirt, jeans, leather shoes, left hand touching his own ribs. Befuddled look.
Ensure perfect alpha cutout all around EACH separate, isolated figure. Leave ample room along central seams. All four complete, scale uniform.
```

### 前十六件道具

- [item_c5_props](../app/public/assets/media/item_c5_props.9ab0bc5f07fb6b71.webp)，1120 × 1120，265,348 字节

```text
Create ONE square sprite sheet, a 4 by 4 fixed cell grid of exactly sixteen distinct VIDEO GAME inventory icons, isolated on alpha transparency. All 16 items completely separated. Exactly 4 columns and 4 rows, equal square cells, each icon occupies 76% of its cell, 12% fully transparent padding all sides in EVERY tile; the centers are at 12.5%,37.5%,62.5%,87.5% of canvas. Do not draw any grid, borders, panels, arrows outside objects, numbers, labels, words, logos, watermarks or shadows beyond items. Art direction: beautifully legible RETRO PIXEL ART of small everyday items for an Asian hospital visual novel, fine brown-navy stepped pixel outlines, highlights, flat cel-shaded color pixels, warm, earthy palette with teal accents. Not photo, not glossy 3D. Three-quarter overhead angle.
Row 1 left to right: (1) a full white china plate piled with boiled Chinese dumplings with a little saucer of black vinegar; (2) a white phone charger with a coiled white cable; (3) worn brass key on a metal keyring with a little olive green tag; (4) tilted stack of white paper schedules with a calendar grid under a silver clip.
Row 2 left to right: (1) small ivory microwave oven, door ajar revealing a round glass plate; (2) a closed cream lunchbox with a BLUE lid; (3) a tiny medical glass vial sealed with blue cap, yellow radiation trefoil sticker, beside a short thick cylindrical lead shield with cap; (4) teal clipboard crossed with a strip of white paper and a pen.
Row 3 left to right: (1) a folded route map on ivory paper with red handdrawn dashed arrows and a tiny blue chair doodle; (2) two overlapping faded peach rail tickets with thin lines; (3) a dark cell phone showing a minimalist calendar appointment icon; (4) a small orange square electronic countdown timer.
Row 4 left to right: (1) a narrow blue striped referral slip with a folded corner; (2) a bright orange microfiber cloth folded over itself; (3) white ceramic bowl of hot Chinese noodles with chopsticks; (4) blue plastic waiting room chairs joined as a row of three. NO text. Each icon precisely centered in its own cell.
```

### 后九件道具

- [item_c5_props](../app/public/assets/media/item_c5_props.9ab0bc5f07fb6b71.webp)，1120 × 1120，265,348 字节

```text
A single perfectly square transparent sprite sheet of nine pixel-art inventory props, arranged as a strict 3 by 3 grid, three equally spaced rows, three equally spaced columns. The nine icons must be centered one per cell, comfortable alpha padding of 12% on all sides of each item, items never touch. No lines or framing, no shadows, only transparent background. Rich, expressive retro pixel art for a modern Chinese hospital visual novel, clean dark pixel outlines, warm earthy low color-count pixel clusters, readable at thumbnail sizes, isometric game items. Top row, from left: a wide clear acrylic cylinder quality-control phantom with flat circular clear lid, clear water inside (no clues, no floating balls), a heavy grey cylindrical shielded medical technetium generator with TWO small circular ports on top and yellow radiation trefoil sticker on the side, a thick rectangular lead collimator plate like a grey fine honeycomb with many small dark hexagonal holes. Middle row from left: beige canvas slip-on walking shoes with worn softened heels, one small open pocket notebook with a fat black marker across the pages, a short white ceramic tea mug with lid and blue rim. Bottom row from left: green plastic watering can with a long spout, a small insulated metal thermos and its cap, simple dark office swivel chair on wheels. No words or characters or text, no background or dividing lines.
```
