# Verdant Studio (Scott Residence Landscape Designer)

The app's name is **Verdant Studio**; the built file is `dist/verdant-studio.html`. localStorage keys keep their old `scottDesign.*` / `ldProject*` names so students' saved work survives.

A browser-based landscape design tool for Gary Motolai's **AGPS 1024 Principles of Plant Science** lab at Arkansas Tech University. Students act as landscape designers for a fictional client, the Scott family. They design the yard, turn in the design, and present it to the class, who play the client.

Right now students do this on paper. This tool lets them do it online too: place plant symbols and hardscape on the real base plan at true scale, label things, check off the client's list, and export a sheet to turn in.

## Status

| Piece | State |
|---|---|
| `src/template.html` | **Done.** Dark pro-app shell modeled on PRO Landscape: menu bar (File/Edit/View/Arrange/Help), options bar with plan style (Rendered / Color line / B&W) and Snap, icon tool rail, docked plant library, rulers, tabbed dock (Properties, History, Navigator, Layers, Objects, Client, Check, Schedule), context menu, status bar. |
| `src/plants.js` | **Done.** 134-plant library for central Arkansas (zone 7b): mature size, light, hardiness, spacing, render colors, canopy form (`f`), schedule key codes. Includes 43 vegetables, herbs and fruits (`v`, with row spacing `row`, yield `yl` in lb per plant, season `sea`) and 43 pollinator plants (`pol`, bloom seasons `bl`, caterpillar `host`). |
| `src/render.js` | **Done.** Item types, shared SVG patterns/filters, generated bitmap textures (turf, mulch, gravel, soil, sand, concrete, foliage, grain), the `GROUNDS` table of yard backgrounds, rendered hardscape and water, the clean line symbols of furniture and garden items (Color line, B&W, fallback), and the lab's drafting symbols. |
| `src/flora.js` | **Done.** Everything that grows, in the Rendered style: leaf shapes, tree and shrub crowns (`FORMS`: maple, oak, ginkgo, birch, redbud, dogwood, crape, jmaple, fruit, multistem, pine, column, deodar, magnolia; shrubs fine, spiky, mophead, rose, berry, shrub, grass), bed plants and crops by habit (`HABIT`), pumpkins, squash and melons, and the surfaces that never repeat (`patchwork`, `unrepeat`, `laidPaving`, `groundDraw`, `streetLook`). Bundled after render.js. |
| `src/house.js` | **Done.** Buildings: house shapes with their sizes (`HOUSES`), a roof over any outline (hip, gable, flat, seven colors) laid in shingles, clay tile or standing-seam metal, doors. Bundled after flora.js. |
| `src/objects.js` | **Done.** Everything people make, in the Rendered style: furniture, garden gear, sheds, steps, pools, light fixtures, irrigation boxes as small lit models, and the pieces laid along a line (fences, gates, walls, bed edges, trellis posts). Bundled after house.js. |
| `src/project.js` | **Done.** Projects: lot shapes (`LOTS`), streets around a lot, placing the house, garage, driveway, walk and fence, the project setup screen with its live preview, drawing a lot or house by hand, and the Properties fields of a building. Bundled after pro.js. |
| `src/starters.js` | **Done.** Starter layouts (see *Starter layouts* below): five ready-made plantings fitted to any lot and house, in three planting styles, with their part of the setup screen and their dialog. Bundled after project.js. |
| `src/compare.js` | **Done.** The before and after view (see *Before and after* below): the window, "Already on the site" / "Will be removed", the picture, the 17×11 PDF and the proposal page. Bundled after starters.js. |
| `src/tour.js` | **Done.** The tutorial that opens on the first start and from Help → Tutorial (see *Tutorial* below). Bundled after compare.js and before app.js. |
| `src/pro.js` | **Done.** The professional tools (see *Professional tools* below): seasons and growth stages, dimensions and callouts, low-voltage lighting and the night view, irrigation, the sun and shade study, the cost estimate with proposal PDF / CSV, repeat / flip / group. Bundled after objects.js. |
| `src/app.js` | **Done.** State, undo history with named steps, multi-select/marquee, copy/paste, align/distribute, lock/hide, grid and corner snapping, freeform curved/straight shapes with point editing, design check (incl. tree crowding and mature height under wires), plant schedule and material takeoff, 11×17 export (PNG/PDF/JSON), open/save. |
| `data/core.json` | **Done.** Base plan geometry as SVG element strings (see Geometry). |
| `scripts/build.py` | **Done.** Bundles plants.js + render.js + flora.js + house.js + objects.js + pro.js + project.js + starters.js + compare.js + tour.js + app.js into one script scope and inlines it, core.json, the fonts and jsPDF (from `src/vendor/`) into the template → `dist/verdant-studio.html`. Fails the build if any external `<link>`/`<script src>` is left. |
| `src/vendor/` | Bundled jsPDF 2.5.1 (MIT) and Oswald / Source Sans 3 variable fonts (SIL OFL), with their licenses. The fonts are also embedded in the exported sheet, so PNG/PDF use the real typefaces. |
| `scripts/launch.js` | How every suite starts Chromium: it skips the tutorial, which opens in every fresh browser. `newContext({ tour: true })` gives a real first start. Use it in any new test or check script. |
| `scripts/e2e_tutorial.js` | Playwright check of the tutorial: first start only, every step tried and checked off, Back / Skip / Clear, keyboard, phone and tablet (`node scripts/e2e_tutorial.js`). |
| `scripts/e2e_project.js` | Playwright check of the professional project setup: every lot and house shape, street sides, roofs and doors, changing the lot later, drawing a lot and house by hand, small screens, reopening, windows that keep what was typed, the Export window on laptop screens (`node scripts/e2e_project.js`). |
| `scripts/e2e_starters.js` | Playwright check of the starter layouts: the setup step and the dialog, fit on many lots and houses, editing and replacing, reopening, small screens, the Scott lab left alone (`node scripts/e2e_starters.js`). |
| `scripts/e2e_compare.js` | Playwright check of the before and after view: slider, side by side, zoom, keyboard, what each side shows, the yard before, picture, PDF and proposal page, small screens (`node scripts/e2e_compare.js`). |
| `scripts/e2e_lab.js` | Playwright check that the **Scott Residence lab stays word for word as it is**: it opens `scripts/fixtures/scott-lab.json` (one of nearly everything, 31 items) and compares every menu, the Garden tab, schedule, cost, Show tab, design check, Export dialog and Properties with the text kept in that file. After a change to the lab that is wanted: `node scripts/e2e_lab.js --write`, then read the diff of the fixture (`node scripts/e2e_lab.js`). |
| `scripts/e2e_test.js` | Playwright check at 1440×900 and 390×844 (`node scripts/e2e_test.js`). |
| `scripts/e2e_custom.js` | Playwright check of the own-yard flow (`node scripts/e2e_custom.js`). |
| `scripts/e2e_client.js` | Playwright check of the editable client checklist, also with clicks that leave a wish while it is typed (`node scripts/e2e_client.js`). |
| `scripts/e2e_living.js` | Playwright check of toolbar fit, laptop screens (bars and dock), grabbing selected items, Build/Outdoor libraries, surfaces, fence styles, opacity, property-line shape and scale, clicks right after typing a number, the sheet's key with many materials (`node scripts/e2e_living.js`). |
| `scripts/e2e_walls.js` | Playwright check of garden walls, string lights, ponds and streams (`node scripts/e2e_walls.js`). |
| `scripts/e2e_pro.js` | Playwright check of the rendering/performance overhaul: generated textures, GPU pan/zoom, keyed plan updates, navigator, Fill the yard with lawn, edge snapping, gates, steps and sheds, undo with a traced photo, unreadable saved data (`node scripts/e2e_pro.js`). |
| `scripts/e2e_garden.js` | Playwright check of the garden features: garden briefs for new designs, the Garden tab, ready-made plots, row crops and yields, giant pumpkin patch, trellises, pollinator filter and bloom calendar, teaching items (`node scripts/e2e_garden.js`). |
| `scripts/e2e_studio.js` | Playwright check of the professional tools: dimensions and callouts, irrigation, lighting and night view, seasons and growth, sun study and sun map, plan layers, cost estimate with proposal PDF and CSV, repeat / flip / group, reopen (`node scripts/e2e_studio.js`). |
| `scripts/e2e_beds.js` | Playwright check of bed shapes, mixed beds, freeform beds, bed names and plant tags, the plant search and your own plants (`node scripts/e2e_beds.js`). |
| `scripts/e2e_backgrounds.js` | Playwright check of the yard backgrounds: every kind, always at the bottom, fitted to the lot, seasons, cost, and that no surface repeats (it slides a picture of the yard over itself) (`node scripts/e2e_backgrounds.js`). |
| `video/` | Everything that makes the tutorial film (see *Tutorial film* below). The film itself is not in the repository. |

### Rendering and performance (read before touching the view or the symbols)

- **View.** `#plan` has a fixed pixel size set by `bakeView()` (the viewport plus `OVER` = 160 px on every side). Never size it in percentages: a percentage-sized SVG root is re-laid out and re-rastered in full by any layout pass on the page (a Properties field changing was enough). `applyView(true)` is the live path for pan / wheel / pinch / navigator drags: it moves the already-drawn plan with a CSS transform and `bakeView()` redraws it sharp 140 ms after the gesture pauses (or at once on pointer-up, or when the transform would uncover a blank edge). `size()` measures `.canvas` (the viewport), cached per frame. `view.cx/cy/k` are always the logical view; `toWorld()` uses them, so input stays correct mid-gesture.
- **Plan updates are keyed.** `renderPlan()` calls `syncLayer(g, cache, next)` for each layer (design, notes, diagram, words, tags), which compares each item's markup with the copy in `drawn` and only replaces, inserts, moves or removes what changed. `renderItems()` (drag fast path) keeps the same cache. `safeDraw()` turns a symbol that throws into a marked box. Don't set `gDesign.innerHTML` directly.
- **Navigator** is a flat schematic (`navMarkup`, `navBaseMarkup`), redrawn 120 ms after the plan; its red view box is a separate `#navRect` div moved with a transform. Never mirror the plan with `<use>`: it re-rasters the whole drawing on every change.
- **Textures.** `makeTextures()` in render.js paints seeded, seamlessly tiling bitmaps at start-up (turf, large lawn mottle, foliage, grain, mulch, soil, sand, concrete, gravel) and `makeDefs()` wraps them in patterns (`ld-lawn-<sp>` with mowing stripes, `ld-mottle`, `ld-leafA/B`, `ld-mulch`, ...). `TEX_FT` says how many feet one copy of each ground texture covers. Small pieces (bark chips, pebbles) are laid with `strew()`, one to a cell, so no odd cluster stands out. `TX` is null if a canvas is unavailable and the old vector patterns are used. Put grain over a tile with the `grain(w, h)` helper (direct `<use>`), never as a nested pattern, and never use a textured *stroke* on a line item: draw a filled outline (`ribbonD`) instead. Both leave gaps in Chrome.
- **Color.** The Rendered style aims at a sunlit yard seen from above, not a muted illustration. Change lightness and saturation with `tone(hex, ds, dl, dh)` (HSL, keeps the hue; sunlit = lighter and a little yellower, shade = darker and a little bluer). Don't use `shade()` for highlights or shadows on plants: mixing with white or black is what made the plan look dull. `plantForm()` draws every plant in a richer version of its library color, `turfColor()` does the same for grass, the crown light (`ld-dome`) is warm sun over deep green shade, and green crowns use the green foliage tile (`ld-leafA/B`) while red, gold and blue foliage use the neutral one (`ld-leafNA/NB`, picked by `isGreen`).
- **Texture strength.** Every generated texture is deliberately quiet (overlay alphas around 0.1 to 0.2, chip and pebble shadows around 0.2): detail should be felt, not seen, and no surface should be louder than its neighbours. Realism comes from color and light (`tone`, `ld-dome`, shadows), not from texture contrast. If one surface starts to look busy next to the others, lower its alphas rather than raising the rest.
- **Nothing repeats.** By request, no surface may show a repeating pattern at full-yard view. `unrepeat(finish, d, bb, o, id)` lays the texture over a surface's plain fill as ragged patches (`patchwork()`), each from one of `TEX_CUTS` = 9 differently placed and turned copies (`ld-mulch-0` … `ld-mulch-8`); pavers, brick, cut stone, flagstone, concrete slabs and deck boards are laid piece by piece (`laidPaving()`), each with its own shape or tone. Lawns do the same over `ld-stripe-<sp>`, so the mowing stripes stay (they are wanted). Randomness comes from `cellRnd(seed, i, j)`, tied to the cell, so nothing reshuffles while a shape is resized. Finished surfaces are kept in `surfCache` (`keepSurface`). Any new surface should go through `unrepeat`, and new texture tiles should be at least 6 ft. The broad light and dark on lawns and meadows (`ld-mottle`, one copy per 160 ft) goes through `mottle()`: a longer yard gets one picture made for its size (`bigMottle`, in `#madeDefs`), so lots of many acres don't repeat either.
- **Drifts.** The flower bed and meadow backgrounds use one small tile per kind of plant (`groundTile(f, season, kind)`), cut into drifts by `drifts()` + `patchwork(..., pick)`; `wholeBlooms()` lays the blossoms that a drift's outline would slice back over it, whole.
- **Canopies.** `crown()` builds a crown from overlapping leaf masses lit from the upper right (`litAt`), with the foliage texture (`leafTex`) and the soft light `ld-sunlit` on top. Each form is an entry in `FORMS`; `conifer()` and `branching()` do needles and limbs, and `bareCrown()` in pro.js the winter tree (dark wood with a sunlit side, so it shows on mulch and on dormant grass). Everything of one color shares one path. Keep the hand-drawn feel, but nothing stamped at even spacing: no saw-tooth edges, no dots on a ball. Shadows: `shadowOf()` uses the blur filter for crowns of radius >= 4 ft and one soft circle (`ld-shade`) for smaller plants; `castShadow()` is the building shadow.
- **Objects are small lit models** (objects.js), because a flat fill with an outline reads as a sticker. Each entry of `MADE` (`top` = its highest point, `draw(M, it, o)`) builds a height map from parts (`M.box`, `M.disc`, `M.part` with a signed distance), each with a material that gives color, shine and fine relief: `wood`, `cloth`, `wicker`, `rock`, `speckled`, `cast`, `metal`, `paint`, `loose`, `roofing`, `poolBlue`. `Model.finish()` lights it with the plants' sun (`SUN_X`, `SUN_Y`: upper right; shadows to the lower left, `SUN_REACH` ft per ft of height) and returns a picture. Give neighbouring boards, cushions and stones slightly different tones (the materials do it when you call them once per piece).
  - `made(it, o)` places the picture with `<use href="#md-N">`; the pictures live once in `#madeDefs` and are shared by equal items (`madeKey`: five versions per type, size, turn in steps of 10°, style). A new one shows at once in a coarse version and is sharpened when idle (`madeSharpen`, never mid-drag: `madeBusy`). Unused ones are let go (`madeTidy`), but never while a plan is being drawn: a tidy in the middle of opening a big file costs seconds and drops pictures that are about to be used. Fine pictures are WebP, icons PNG. Anything that leaves the page (sheet, proposal) must go through `withMade(svg)`, which puts the fine pictures it uses into its own `<defs>`.
  - `MADE[k].under` / `.over` add plain SVG (a light's beam hint). `o.hit` adds a clear shape to click on; the picture itself takes no clicks, since its margins hold the shadow.
  - **Laid along a line** (fences, gates, walls, raised bed edges, trellis frames) stays vector: `Laid` collects pieces into one path per color; `fenceParts` / `layPanel` / `layPost`, `layCourse` (walls and edges, stone by stone with `bandPieces`), `edgeLaid`, `trellisFrame`; `castBand` and `softShade` are their shadows.
- **Roofs and streets.** `roofSkin()` lights each face, lays its courses piece by piece (`ROOF_SKIN`: clay = tile, green and white = metal, the rest shingles) and adds ridge caps, dark valleys, gutter and faint stains; `flatSkin()` is a flat roof with a parapet; both are kept in `skinCache`. `doorLook()` draws doors with a stoop and mat. `streetLook()` (flora.js) is every street: worn asphalt, sealed cracks, gutter and curb.
- **Yard background and lawns.** The whole yard can have one background: an item flagged `bg: true`, either a `lawnShape` (a grass) or a `ground` (a key of `GROUNDS`: mulch, flowers, cover, meadow, woodland, straw, soil, gravel, sand, pavers, concrete). `setBackground(pick)` sets it (`'sp:<turf id>'`, a `GROUNDS` key, or `''`), from the options bar, the first group of the Build library, Arrange → Yard background, or Properties; `fillLawn()` is the grass shortcut. `tidyBg()` runs on every commit and render: it keeps the background first in `state.items` and fitted to the lot, so it can't be moved, restacked, nudged or box-selected (*Make it a shape I can edit* clears the flag). In the Scott lab every lawn and ground is clipped by `#turfClip` (`keepOut()`: house, garage, `DRIVE_POLY`, sidewalk) and carries the house shadow (`o.turfShadow`). `lawnNet()` is the area that shows: outline less keep-outs and whatever sits above, sampled on a grid.
- **Snapping.** `snapPt()` tries, in order: a corner; the nearest edge in `snapGeometry()` (lot, house, driveway, shapes, box items, both edges of wide lines), drawn as a solid orange guide; alignment with a corner within 80 ft (dashed guide); the 1 ft grid. The geometry is cached per `stateRev`, which `commit()`, `restore()` and `renderAll()` bump.
- **Words and notes.** From the bottom up: the design (`#gDesign`), sun shadows, the names of beds, patios and plants (`#gWords`, or the shrubs in a bed would cover its name), dimensions, callouts and text (`#gNotes`, `isNote(it)`, or a name would cover those), plant tags (`#gTags`). `o.words` tells `drawItem` to leave the names out; a building keeps its name on its roof. A name or tag takes the click for its item, but not when that is locked, and stays solid when the item is made see-through. `renderPlan()` and `renderWords(o)` fill these layers on the plan; `stackItems(items, o, over)` in render.js stacks the same for the sheet, the proposal (`planLayers`) and the before and after view (`compareMarkup`).
- **Plant tags** (View → Plant tags) are the topmost of those layers (`tagList(items, o)` in render.js; `planLayers` adds them to the sheet and the proposal with `tagLayer`). `placesFor(it)` lists where the tag of a plant or bed could go, best first, and is kept until the item changes; `tagLayer` gives each its best place that is still free, plants before beds, off labels, notes and dimensions (`noteBoxes`). A bed with many plants has its codes in two or three lines. A tag carries the item's `data-id`, so a click on it takes the plant.
- **Pictures in the material list.** Every row shows its own surface, fence, gate, wall, lights, trellis, shed or steps: `addM(key, name, type, qty, unit, extra, look)` in `takeoff()` takes a `look` (finish, style, edge …) that `iconItem()` puts on the item it draws. The schedule and the sheet's key pass it on. A new kind of material needs one, or it shows the picture of another. A white fence or gate gets a gray outline in these small pictures (`iconEdge`), or it can't be seen on pale paper.
- **Overlay.** `#gOver` holds the selection. Only its handles (`data-h`) take clicks; its outlines and lines must not, or an item can't be grabbed under them.
- **Dock and top bar.** Above 1000 px the four `.dgroup`s are `display: contents`, so their rows of tabs are sticky in the dock and always stay on screen (they stack at the top and bottom edge); `revealPane()` scrolls an opened panel into view on a click. The top bar never wraps: fields, project name and button words give way in that order. `e2e_living.js` checks both from 1440×900 down to 1280×590 and 1024×700.
- **Clicks.** A few listeners on the document (before `toastHome()` in app.js) hold for every window: the first click into a number, or into the plant search, marks what is there, so typing replaces it (the next click sets the cursor); and the second (and third) click of a double click is dropped where it would undo the first: on a window's backdrop, the setup's Next, the tiles and the menu names. Add a selector there when a new button moves something else under the pointer. A double click on the plan plants once (`lastPut` in `placeAt`: within 5 px, for a finger 12).
- **No panel is drawn anew under a click.** What was typed is taken over (`change`, `blur`) as soon as the pointer goes down somewhere else, or Tab is pressed. A panel that draws itself anew at that moment takes away the button or field that is being reached: the click is lost, and the digits typed next pick tools. So the drawing of every panel with buttons or fields starts with `if (waits(box, draw)) return;` (Properties, options bar, Cost, Layers, History, Check, the client's list, the top of the Show tab): it waits until the click is over and puts the cursor back into the field it went to (`backIn()` finds it by its `id` or `data-` attributes). A list or a tick changed with the keyboard keeps the cursor in the same way. Commit at once, only the drawing waits, or Undo would take back the step before. A press on the plan leaves the field first (`blur()` in the plan's `pointerdown`), so that a number still goes to the thing it was typed for and not to the one that is clicked. A new panel needs the same line. In a test, press, wait 90 ms and release: a click without that pause hides this fault. Try a finger too (`hasTouch`): it leaves the field only with the `mousedown` that comes after its `pointerup`.
- **Ctrl+Z in a field.** While digits are typed, undo belongs to the field. In a list, a checkbox or a number that was taken over already (`value === defaultValue`), undo and redo mean the plan, and the cursor stays in the field.
- **Saving.** `snapshot()` swaps a traced photo for a token (`imgPool`) so 100 undo steps hold one copy; `fullText()` puts it back for storage. `autosave(s)` writes the current design at once and its My designs copy 700 ms later (`flushProj`; `autosave(s, true)` forces it). Pending edits are flushed on `pagehide` / hidden. An unreadable saved design is copied to `scottDesign.recovery`. `recover()` (window `error` / `unhandledrejection`) drops the gesture and redraws.

### Projects and the base plan

- `state.site` absent = the Scott lab. `state.site = {kind:'custom', name, client, w, h, street, north, streetName, img?}` = a student's own yard. Every design keeps an editable client checklist in `state.wants = [{t, d}]` (add, double-click to edit, reorder, remove; the Scott lab starts with the brief's seven and has *Reset to the Scott family's list*). Older files with the fixed `checklist: [bool×7]` convert on open. `lot()`, `fitRect()`, `buildingPolys()`, `wantList()` hide the difference from the rest of the app.
- Each design has a `pid`. Autosave writes `scottDesign.v1` (current) plus `ldProject.<pid>` and the `ldProjects` index; File → My designs lists them.
- The Scott plan starts clean: only lot, roof plan, drive, sidewalk and street. Two layers are off by default: **Notes & labels** (`SITE_NOTES` dimensions/elevations, `BASE_NOTES`, `houseNotes()` door labels) and **Utility lines** (`SITE_UTIL`, overhead electric, service drop, underground). The power-line check still runs and tells students to turn the layer on.
- Beds (perennial, annual, groundcover boxes and `bedShape`) take any bed plant. `it.mix = [{sp, w}]` (2+ plants, shares kept at 100% by `balance()`) is drawn in drifts by `bedSpots()`/`plantedBed()` and counted per plant in the takeoff; one plant uses `it.sp`. Box beds have `form` (oval, rect, round). *Make freeform* turns box beds, lawns and patios into shapes with draggable corners.
- Plant search (`plantFinder`): the words in any order, with or without hyphens and spaces, *crepe* for *crape*, and the plural (*roses* finds rose; for that a whole word has to match, so *peas* does not find peach).
- Plant library: clicking a plant starts planting it (`pickPlant`); dragging a plant drops it on the plan or into the bed under the pointer (`dropPlant`, mouse and touch). Swapping a selected plant or adding to a selected bed are explicit buttons on the library card (`libActions`); so that they can be reached, a click on a plant keeps a selection it could go into, and pointing at a plant changes the card only after a short rest (`libTimer`). The options bar (`renderOptCtx`) shows bed shape buttons (Oval, Rectangle, Rounded, Draw any shape / Freeform) and curved/straight edges for drawn shapes; it has a fixed height so the plan never shifts.
- **What stands in a bed goes with it.** `standsIn(bed, items)` lists the plantings, plants and things in a bed; `loads(items)` / `withLoads(items)` add them to a selection. Move, nudge, copy, cut, paste, duplicate, Alt-drag, align, delete, repeat and flip all use them. Trees stay when a bed is deleted or cut, and so do locked items. *Select the bed under it* (Properties of a planting, `bedUnder`) goes the other way.
- **Counting.** Outside the lab the takeoff uses net areas: `freeGround(it, G, items)` is the part of a bed no planting or paving covers, `freeCounts()` / `rowCounts()` count plants and crop rows on it. The Scott lab keeps its old formulas on purpose, or numbers in students' schedules would change.
- **Curved with sharp corners.** `it.smooth` is true, false or a list of the corner numbers that stay sharp (`cornersOf`, `cornerCurve(pts, sharp)`). `setSmooth()` switches between curved and straight and keeps the list in `it.curve` meanwhile, `sharpShift()` renumbers the list when a point is added or taken out. The word `'corners'` from the first version is turned into a list on open.
- Stacking: `state.items` order is the drawing order (bottom first), within each layer (design, diagram). `addItem()` inserts new items above everything of their band or lower, so defaults still look right (lawn under trees); `addCopies()` puts copies right above their originals. `reorder(2|1|-1|-2)` = to front, forward, backward, to back (forward/backward skip past the next overlapping item). Version-2 files are sorted by band once on open. The dock's **Layers** tab lists items top-first; dragging a row restacks (Alt+arrow keys too). The old visibility toggles are on the **Show** tab.
- Beds can have a raised `edge` (wood, stone, brick) or flat steel edging, drawn by `edgeUnder()`/`edgeOver()` (rendered: `edgeLaid`) and listed in the takeoff by length (`bedPerimeter()`).
- Library has four tabs (`libTab`): **Plants**, **Garden** (last tab; see Gardens below), **Build** (`CATALOG.build`: fence styles, patios by surface, any-shape paving, walks by surface, deck, buildings, veg garden, firewood, bird bath) and **Outdoor** (`CATALOG.living`: the `FURN_T` items in render.js: furniture, umbrella, pergola, grill, outdoor kitchen, fire pit/table, pools rect/kidney/draw-any-shape `poolShape`, hot tub, play set, swing set, sandbox, trampoline). Entries can carry a `preset` (`toolPreset[tool]`, or `lastFence` for fences); click to use, drag to drop. The toolbar is two columns and has buttons that open each tab, so it fits a 1280×720 screen. The options bar shows surface chips for patios/paving/walks and style chips + height for fences. Outdoor items have two drawings: `FURN` (clean line symbols for Color line / B&W, also the fallback) and their model in `MADE` (objects.js). Natural water (`pondRender`, streams) uses `ld-pond` and the soft `ld-shimmer`. `.work` children have fixed grid columns so closing the library never shifts the plan; `fitLibTabs` shrinks tab labels to fit. Walls (`wall`, line kind; `WALL_STYLES` block/stone/seat/brick/timber, `width` = thickness from `WALL_W`, `height`, `smooth` = curved via `openSpline`) live in the Build tab and on the rail (R); `toolPreset.wall` holds the next wall's style. String lights (`lights`, band 4.8 so they hang over everything; bistro/fairy), natural ponds (`pondShape`, drawn by `pondRender`: boulder edge, lily pads, rushes, `ld-pond` water) and streams (`stream`, line with `width`, curved by default) live in the Outdoor tab. Line shadows use `lineShadow` (blur with a clear box so straight runs still get a shadow). Deck moved off the rail (Build tab, key K) to keep the rail on a 1280×720 screen. A stream whose end touches (or is within ~2 ft of) a pond flows into it (`streamCourse`: picks the mouth end, carries the course over the edge, finds the entry point); the stream fades into the pond through a soft mask, the pond opens its boulder edge there (`pondInlets`), and the mouth gets framing boulders, foam and ripple rings. `drawOpts` passes `water` (ponds and streams) so each knows about the other, and `renderItems` redraws all water together. While drawing a stream or dragging its points, `pondSnap()` pulls a point within 5 ft of a pond onto the pond's edge, or onto another stream's centre line (even with Snap off), and shows a blue ring. Streams join each other the same way they join ponds: `streamCourse()` returns `joins` (the streams this one's ends land on; the water flows toward a joined end), the joining stream is masked out inside the other's water, and `streamInlets()` opens the other stream's banks at the junction. No animation, by request: everything on the plan stays still. Drafting styles show flow arrows. Tests: `scripts/e2e_walls.js`.
- Opacity: any item can have `op` (Properties slider); the Show tab's *See-through tree canopies* (`view.seeTrees`) draws trees at 50% unless they have their own `op`.
- Property line: own-yard lots can be any polygon (`state.site.lotPts`; `lotPoly()`/`lot()` give the outline and bounds). File → Edit property line shape (tool `lotedit`) drags corners, adds corners from edge midpoints, Alt-click removes; edges are labeled with lengths. Checks, fit, grid, snapping and Fence the property line follow the polygon.
- Scale: own-yard designs can pick `state.site.scale` (1 in = 8…100 ft) in the Export dialog or Lot settings; Auto picks the largest that fits, and a warning shows when a chosen scale cuts the lot off.
- Ornamental grasses carry `g: true` in plants.js. Big clumps are `dshrub` items with form `grass` (a fountain of blades with plumes, or `pl: 'haze'` for a cloud of bloom; drafting symbol is a burst of lines); small ones are `perennial` bed plants drawn as tufts by `clump()`. `catOf(sp)` and `LIB_CATS` give them their own library and schedule group without a new item type; `CATS` stays keyed by item type. Lawn grasses are `turf` entries; each gets its own `ld-lawn-<id>` pattern automatically.
- Gardens (teaching / demonstration, vegetable production, pollinator, community). Crops are ordinary bed plants with `v: true`; `catOf()` puts them in the library group *Vegetables, herbs and fruit*. A bed whose plants are all crops is drawn in rows (`bedRowsOn(it)`; `it.rows` true/false overrides, *Plant in rows* under Properties): `bedRowPlan()` lays rows at each crop's `row` spacing, `bedRowsDraw()` draws soil, furrows and plants (dense crops as bands), the takeoff counts plants as area / (row × spacing), skips mulch, and the schedule adds yield per crop and a *Harvest estimate*. Pollinator plants: a *Pollinator plants* filter in the library (`libPol`), bloom and host plant on the card, a *Bloom calendar* in the schedule, and a design-check tip (`tip: true`, no Show button) when three or more pollinator plants leave a season without bloom (outside the lab, crops don't count for that). The fourth library tab **Garden** (`CATALOG.garden`) holds: ready-made plots (bed presets with a `mix`, `rows`, `edge`, size; `setTool(tl, keepPreset)` clears bed presets so the bed tools start plain again), shortcuts into the plant library (`action` entries), the `GARDEN_T` items in render.js (box items flagged `garden`: square-foot bed, waist-high planter, herb spiral, keyhole garden, Three Sisters mound, pot, `gpumpkin` giant pumpkin patch with optional `cover` shade tent, cattle-panel arbor, hive, bee house, puddling dish, hoop house, cold frame, potting bench, compost bins, rain barrel, spigot, outdoor classroom, sign, `marker` tour station with `num`; each has a drafting drawing in `GARDEN`, a model in `MADE` and a `tip` shown under Properties) and trellises (`trellis`, line item; `TRELLIS` styles grape / muscadine / berry / bean / tomato / espalier with post and vine spacing; `trellisCounts()` feeds Properties and the takeoff with length, posts and vines; kind chips on the options bar). New design → *My own yard or garden* asks what the site is for (`BRIEFS`) and prefills the checklist; garden kinds start without a house. Tests: `scripts/e2e_garden.js`.
- Students can add their own plants (library → Add your own plant). They live in `state.customPlants` (ids `u…`), are validated by `cleanCustomPlants()` and merged into `PLANTS`/`PLANT_BY_ID`/`PLANT_CODE` by `registerCustom()` on load, undo and design switch; new designs copy them.
- Gates (`gate`, box item; `w` is the opening, `leaves` 1 or 2, `flip`, `hinge`) live in the Build tab under Fences. `gateSnap()` sets a gate dropped or dragged within 3.5 ft of a fence into the fence line, turned to match, in the fence's style unless the student picked one (`ownStyle`); `syncGates()` follows a fence style change. `fenceRuns()` cuts the opening out of the fence (drawing in both styles, and the takeoff length), `drawOpts` passes `gates`, and `renderItems` redraws fences when a gate moves. Sheds (`shed`, box item; `SHED_STYLES` gable/barn/lean/green(house), `SHED_ROOFS` shingle/cedar/green/red/gray; ridge along local y, doors at the +y ramp end) are in the Build tab under Sheds and greenhouses. Steps (`stairs`, box item; `STAIR_STYLES` stone/concrete/brick/wood/timber; `stairSteps()` from the run at about 14 in. a tread; top is the -y end) are in the Build tab; drafting styles draw the UP arrow.
- Fences have a `style` (privacy, picket, split, chain, iron) and `height`; Arrange → Fence the property line and the New design dialog add one along the non-street lot lines.
- The Scott house draws as a clean hip-roof plan (`cleanHouse()`), with door stoops, A/C and gas meter; the Rendered style uses `scottHouse()`, the same plan with a shingled roof, chimney and the bay tucked under the main roof. The original floor plan from core.json (`BASE_FLOOR`, everything from the house polygon on) is the optional "House floor plan" layer.
- The sheet's schedule makes room for the longest quantity (`textWidth`, `squeeze`), so big lawns ("1,558,536 sq ft") don't run into the plant names. With many plants it takes a third column and starts higher (`scheduleRise`), so its letters stay readable. The material list goes into two columns from ten rows on, where that makes the letters larger; in low rows the ink of its pictures gets thinner with them (`iconAt`).
- Pictures of a drawing (sheet, proposal, before and after) go through `svgImage(text, sorry)`, which gives a plain message when the browser can't draw it.
- **Windows** (`openDialog`, one `<dialog id="dlg">`). `toast(msg, win)` puts its message inside the window that is open (`dlg`, then the before and after view), or the window would cover it; `win` marks a message about the window itself, which goes away with it. A button in a window that leads to another one saves what was typed first (*Lot settings*) or takes it along (*Pick other shapes…*). A window with a *Cancel* button throws away what was entered in it, so once something is entered (`dlgHolds()`) a click beside it no longer closes it and Escape asks once more. A window with the class `framed` (Export) keeps its title, its message and its buttons in view, and only its middle (`.exgrid`) scrolls.
- File names come from `slug()`: `scott-design-<student>` for the lab, `<yard>-<student>` for an own yard, the project name alone for a client project (no student or lab name in what a client receives).
- Title block: `titleInfo()` is the single source for the sheet header and title block (project, client, address, company, contact, designer, section, date). The Scott lab defaults to the lab title (editable, *Reset to the Scott lab title*); an own-yard design prints only what the student typed and the Export dialog requires project, client and designer before a PDF/PNG. Extra fields live in `state.title`; project/client of own-yard designs live in `state.site`.
- North arrow: `state.site.north` is degrees clockwise from the top of the page (old 'up'/'left' strings convert via `toNorthDeg`); the Scott lab is fixed at 270 (north left, per the brief). `state.title.arrow` picks the style (classic, simple, rose), drawn by `northSymbol()` on the plan and in the title block. Set in the Export dialog's North arrow section and in New design / Lot settings (`northControl`).
- The export picks the largest engineering scale (1 in = 10, 20, 30… ft) that fits a custom lot; the Scott sheet stays at 1 in = 10 ft.

### Tutorial (`src/tour.js`)

- `startTour()` runs at the end of `boot()` when localStorage has no `scottDesign.tour` (so once per browser, saved designs or not) and from Help → Tutorial. Skipping or finishing sets the key.
- It is a guide over the live screen, never a modal: `TOUR` lists a welcome, eight steps and a last card. A step names the parts to outline (`ring`), the panel its card covers (`side`: the dock or the library, whichever the step does not need, so never the plan), what to prepare (`on`) and one thing to try (`tri`), which `tourTick()` checks off by comparing the design with how it was when the step opened (`tour.at`). No animation.
- A design opened or started while the welcome is still up (`tour.own`) changes that card: it speaks of the new design and stands over the dock, so it doesn't cover the plan.
- `endTour()` puts the library and the dock tabs back. The last card can clear what was tried (`tourClear`: only the items; undo brings them back).
- At 1000 px and below the card is a sheet at the bottom. There the library is a drawer between toolbar and plan: `closeDrawer()` closes it once something is picked, in or out of the tutorial.
- When a feature it mentions moves or is renamed, change its step; `e2e_tutorial.js` fails if a step outlines nothing.

### Tutorial film (`video/`)

- *Verdant Studio: how to make these yard designs*, about six minutes: yard 1 step by step, then the settings of seven more yards. It is made by a script that drives the real program, so it can be made again after a change: `video/README.md` says how. `bash video/setup.sh` once, then `bash video/make.sh`.
- It clicks the real controls by their ids and `data-` attributes and speaks their names. After renaming or moving something it uses, look for it in all of `video/`: the clicks are in `chapters.js`, `stage.js` and `byhand.js`, the names in `mk_lines.py`, `strips.js` and `boards.js`.
- `video/work/` (voice, takes, the finished film) is ignored by git. The film goes to Gary as a file.

### Professional projects (`src/house.js`, `src/project.js`)

- **Three ways to start** (`showNew`): the Scott Residence lab, a *Professional project* (`showProject()`), and *My own yard or garden* (the short form for students; its *Pick other shapes…* button opens the same setup with `{ own: true }`). A client project is `state.site.pro`: no lab Section field, *Export plan* instead of *Export to turn in*, *Client project* in My designs.
- **Setup screen.** Four steps (project, lot, house, yard) on `pj`, the object with all choices. The Yard step starts with the starter layouts (`pj.pick`); `pjCreate` adds them as a history step of their own. A client project takes its yard background as already there (`pj.bgold` → `ex: true`, like the driveway and the front walk), so the cost has no new sod; with the box cleared the sod counts and the yard before is bare soil (`st.before`). `buildProject(pj, fixed)` turns the choices into a complete design state plus notes, dimensions and areas; the preview (`pjDraw`) draws that state with the app's own `baseMarkup` / `drawItem` by swapping `state` for a moment (`planSmall`), so the preview is the real plan. Its clip paths and masks get names of their own (`ownIds`), because the plan behind the window uses the same ones. The designer's company, contact and name are remembered in localStorage `scottDesign.me`.
- **Lots.** `LOTS[k]` = size fields `f`, an optional choice `pick`, and `make(p)`, which returns the lot as seen from the street (street at the bottom): `w`, `h`, `pts`, `front` (the x-range you can drive in), and for some `cul`, `strip`, `side2`, `yf` (front line). `TURN` turns it so the street is on the chosen side of the page. Site fields: `lotk` (shape and sizes, to edit again), `street2` / `streetName2`, `walk` (public sidewalk), `cul`. `lotFits()` tells whether the property line still is that shape. `streetSides()`, `lotRuns()` and `reachesStreet()` are what fences and the design check use (paving may cross the strip around a cul-de-sac). `roadMarkup()` draws the street(s) in a frame turned to the street side.
- **Placement.** Setback 25 ft, stepped back until the lot is wide enough for house and garage; typed setback, side distance and turn override it. Driveways are `paveShape` items whose edges leave the garage straight and move over in a soft S; flag lots get an apron and a lane down the strip. The driveway and front walk carry `ex: true` (*Already on the site* under Properties: left out of the schedule and the cost) and `nm`, a fixed name.
- **Buildings.** A `building` item is an outline plus optional `plan` (`HOUSES` shape and sizes), `roof`, `rcol`, `floors`, `doors: [{k, e, t, w}]` (wall number, place along it, width). `planOf(it)` finds the plan again after moving or turning and returns null once a corner was dragged; `resizeHouse()` keeps the front left corner. `roofFaces()` is a straight skeleton: one face per wall for any outline, or null (then a plain fill). `gabled()` runs ridges out to the end walls. Doors are dragged along the walls by gold handles (`d<i>`); `doorsAfterAdd` / `doorsAfterCut` keep them on their wall when corners change.
- **Drawn by hand.** *Draw my own* leaves work in `jobs` (`'lot'`, `'house'`), taken one after the other by `nextJob()` once a traced photo is scaled. The lot uses the tool `lotline`, a type that never becomes an item.

### Starter layouts (`src/starters.js`)

- Five layouts in `STARTERS` (front yard, patio garden, kitchen garden, pollinator garden, privacy planting) and three planting styles in `PLANT_STYLES` (classic, native, easy care). They are in the Yard step of the setup, in Arrange → Starter layout…, in the library's Garden tab and on a card under Properties while nothing is planted. Not offered in the Scott lab, by decision: that plan is the students' own work.
- `applyStarters(st, kinds, { style, ids })` puts layouts on a design and returns `{ items, notes, done }`. Everything it adds is an ordinary item with `sl` = the layout's key, so a layout can be found again and replaced; nothing else on the plan is moved or removed. `ids` is what the new ids start with: a plan made with the ids of its preview looks exactly like it, since the drawing of a plant is seeded by its id.
- **How they fit.** `yardOf(st)` turns the design into a street view (street at the bottom, house square to the axes) and lists everything that is there as `Y.things`, each with a category (`thingOf`): lot, bld, pave, door, lane, wall, thing, water, bed, home, own, plant, planted, tree, trunk. `Y.gap(x, y, margins)` is the room at a spot: the distance to the nearest thing less the margin its category asks for. A bed is a `region()`: a function that is above zero where the bed may be, sampled on a grid and traced to an outline, so it bends around everything by itself (`only` = a hard cut, `soft` = a limit with a rounded edge). `thinPoints()` leaves about 13 points a bed, so its handles are far enough apart to drag. Paving, furniture and trees take the best of many candidate spots. What doesn't fit is left out; a note says so only when a whole layout finds no place, or when privacy planting finds room for just one or two evergreens.
- **What is on the plan already stays** and is not covered: beds drawn by hand are category `own` (new beds end at their edge and go under them), old trees keep their root space (`trunk`), old gates an open lane. Loose things that stand on a patio the layouts are laying anew don't count as obstacles.
- **One can walk through every yard.** The other layouts keep `PASSAGE` (3.6 ft, `roundHouse`) from the house and from the beds beside it (category `home`: front yard and patio garden). The way out of a patio, the mouth of the garden path and the ground before a garden gate are `keepSpot()`s: they stay open (`lane`), and `walkFrom()` checks that one can walk from each to the front of the house. If a spot is shut in, `applyStarters` lays everything a second time with those ways kept open. A front door without a walk gets a gap in the front bed. Beds of different layouts overlap a little (`BED_GAP.bed`), so no thread of lawn is left between them.
- **Narrow lots.** Privacy planting has to leave a lawn: a narrower evergreen where the first choice would fill the yard, and below that only one side and the back.
- **Sprinkler heads, valve boxes and lights** are no obstacles; a note names how many end up under new paving.
- **Which plant.** `chooser()` picks each plant from `PLANTINGS` by its job, the sun at that spot (`Y.light`; for a whole bed the sun at a `typical` spot) and the planting style. The native list never falls back to plants that are not native: a job without one is left out.
- A `drift` is a planting inside a bed: a `bedShape` with `drift: true` that draws plants but no mulch and no edge (the bed below has them).
- A layout is fitted once. When the house is moved afterwards, `starterStays()` says how to fit it again, and the dialog opens with those layouts ticked (`showStarters.refit`). A layout that finds no place any more stays as it is.
- To judge a change, apply all five to a few hundred random yards (lot, house, garage, street side, compass direction, fence) and compare the design check before and after by item id; the tests do eight, and walk through six.

### Before and after (`src/compare.js`)

- View → Before and after…, also in the Export dialog and on the Show tab; not in the Scott lab (menu entries take `not: isScott`, the same goes for the starter layouts). It is a view: it never changes the plan. Left is the yard as it is today (property, street, buildings, everything already on the site, on the ground in `state.before`: `yard` = a yard background marked as already there, grass, soil, paper or the traced photo, which keeps the street around it); right is the design as drawn. A new background counts as something new, too.
- What counts as there today: `ex: true`, and every building unless it has `ex: false` (*Already on the site* under Properties). `gone: true` (*Will be removed*) goes with `hidden: true`: off the plan, but still in the before view; ask for `it.gone`, not `it.hidden`, since any item can be hidden. A gate goes with its fence. Pipes and sprinkler heads never show before, so they can't be removed. `cleanState` keeps all three. Existing plants don't shrink with *plant size*.
- Each side is one SVG on a layer of its own, and the line only moves a `clip-path`, so dragging stays smooth on big plans. `ownIds()` renames the clip paths and masks of each side, because the plan underneath uses the same ids. The drawings are made when the window opens and dropped when it closes.
- `comparePicture()` (what is on the screen, 2400 px), `comparePages(true)` (17×11 sheet at a round scale) and `comparePages(false, …)` (a page of the proposal, `state.est.ba`). All three go through `withMade()` and `svgToCanvas()`.

### Professional tools (`src/pro.js`)

All scripts share one scope, so pro.js has two halves: code that runs at load time uses only render.js (it registers item types in `T`, `RDRAW`, `DDRAW`, `ICON`); everything that needs `state` / `view` is a function app.js calls later. Menu entries that lead to a setting on the Show tab use `showControl(id)`, which scrolls it into view, on a phone down the page. Item types carry `note: true` (dimension, callout) or `sys: 'irr' | 'light'`; `proShown(it)` hides them when their layer (`view.dims`, `view.irr`, `view.ltg`, checkboxes at the top of the Show tab) is off, and the checks, lawn takeoff (`COVERS`), navigator and snapping skip them where that makes sense.

- **Dimensions and callouts** (Build tab → Dimensions and notes). `dim` and `callout` are line items finished by the second click (`polyClick`); the dimension tool stays on for a run. `dimDraw` writes the length from the points (`dimLabel`, feet and inches), so it follows the ends. `proNewLine` names a new callout after what its arrow points at (`itemAtPoint`).
- **Irrigation** (Build tab → Irrigation). `spray` / `rotor` are circle items: `r` is the throw, `arc` 360 / 180 / 90, `dir` degrees clockwise from the top of the page; `headGpm()` estimates flow. `pipe` (`main` true for the main line), `drip` (shape), `valve` / `timer` / `backflow` (`IRR_T`). `proCheck` compares total gallons a minute with the zone valves (12 gpm a zone).
- **Lighting** (Outdoor tab → Landscape lighting, low voltage). `LIGHT_T`: `plight`, `spot`, `flood`, `well`, `steplight`, `xfmr` (`cap` watts), plus `wire`. `r` is a fixture's pool of light, `L` / `wd` the beam of the ones you aim (the beam points to local -y). `proCheck` asks for a transformer and warns above 80% load. **Night view** (`view.night`, Rendered style only): `nightMarkup()` fills `#gNight` with a dark wash and a mask that opens a pool for each fixture, string of lights, fire feature and pool.
- **Seasons and growth** (Show tab → Presentation; `view.season` '' / sp / su / fa / wi, `view.grow` '' / y5 / p; passed to symbols as `o.season`, `o.grow`). `seasonSp(sp, se)` returns the plant as it looks that season: recolored, `bare` (deciduous wood in winter → `bareCrown`), or null (perennials cut back, crops not in the ground). `plantForm`, `clump` and `bedRowsDraw` call it; warm-season lawns (`WARM_TURF`) get a dormant wash in winter. `growF()` shrinks circle plants inside a dashed ring at the mature spread (in `drawItem`); the saved design never changes.
- **Sun and shade study** (`view.sun`, `sunDay` jun / equ / dec, `sunHr`). `sunAt()` gives the sun's altitude and azimuth for latitude 35.3° (clock time corrected to sun time); `shadowVec()` turns that into a page vector using the site's north. While it is on, `SUN_MODE` (render.js) switches off the fixed drawing shadows (`castShadow`, `shadowOf`, `DSH`, `lineShadow`) and `shadowsMarkup()` draws real ones in `#gSun` from `sunObstacles()` (buildings one story, trees at their library height, sheds, fences, walls), masked so they don't fall on the roof or crown that casts them. `sunHoursMap()` samples the lot every half hour and colors it full sun / part shade / shade (cached per `stateRev`).
- **Cost estimate** (dock → Cost). `estimate()` prices `takeoff()` rows (materials carry their takeoff `key`): starting prices in `PLANT_PRICE` (by library group), `MAT_PRICE` (regex on the key) and `FURN_PRICE`; a typed price is kept in `state.prices` (`p:<plant id>`, `m:<takeoff key>`), labor % / tax % / design fee in `state.est`. `proposalPages()` builds letter pages as SVG (plan from `planLayers()`, priced list, totals, signature lines), `exportProposal()` puts them in a PDF, `exportCsv()` saves the same rows. Both fall back to the in-page dialogs when saving is blocked.
- **Repeat, flip, group** (Arrange menu). `repeatDialog()` (rows / grid at a spacing and angle), `flipSel('h' | 'v')`, `groupSel()`; grouped items share `grp` and `setSel()` widens any selection to whole groups (`withGroups`); `cloneItems` gives copies a new group.
- `planLayers(o)` in app.js is the one place that stacks the plan for export (sheet and proposal), including the sun and night overlays; `viewCaption()` prints the active presentation mode on the sheet. Tests: `scripts/e2e_studio.js`.

Build with `python3 scripts/build.py`. Test with Playwright: Chromium and Playwright are usually installed already. The suites are independent, so run them about four at a time (`printf '%s\n' scripts/e2e_*.js | xargs -P 4 -I{} node {}`); don't rebuild while they run. They `require('./launch')` instead of Playwright itself.

## Deliverable

One self-contained HTML file, `dist/verdant-studio.html`. No build tools beyond `build.py`, no frameworks, vanilla JS and inline SVG. It must work in two places:

1. **As a Claude artifact (claude.ai page).** It runs in a sandboxed frame:
   - `window.print`, `alert`, `confirm` and `prompt` are refused. Build in-page dialogs (`<dialog id="dlg">` is already in the template).
   - Downloads started by `<a download>` are refused. Use the `downloads` capability: `const dl = await window.claude?.use?.("downloads")`. If you get `null`, hide or fall back. Then `await dl.save({filename, data})`, where data is a string, Blob or ArrayBuffer. Allowed extensions include png, json, svg, pdf and html. The viewer confirms each save. Handle a rejection by its `.code`: `declined` gets no retry; `unavailable`/`not_granted` mean use the fallback.
   - Only scripts from cdnjs.cloudflare.com, cdn.jsdelivr.net/npm, unpkg.com (and a few others) load. Fonts come from Google Fonts. fetch to other hosts is blocked. Remote images don't load.
   - localStorage works per viewer but may throw. Wrap it in try/catch and use it only for autosave convenience.
2. **As a plain file** (Blackboard, a course website, or opened from disk). With no `window.claude`, use a normal `<a download>` with a blob URL.

**Fallback when neither download path works:** show the exported PNG in the dialog with "right-click → Save image as", and the design JSON in a textarea with a Copy button.

## Geometry (units are FEET)

World coordinates are in feet: x runs right from the left (north) property line, y runs down from the back (east) property line.

- Lot: 82 ft × 111 ft, rectangle (0,0)–(82,111).
- Orientation: **north points LEFT** on the page, so the street at the bottom is west. This is deliberate: the client brief says the busy street is on the west side.
- House footprint, as a polygon: (34,44) (59,44) (59,47) (75,47) (75,74) (34,74). The 59–75 notch at the back is set in 3 ft.
- Garage: rect (14,53)–(34,80).
- Driveway: x 16–32 from y 80 down to the sidewalk, flaring at the street.
- Public sidewalk: y 107–110.5, full width. Curb at y 112, street band 112–121, with the street centerline at 121.
- Overhead electric: along the back line at y 1.6, x 0.6→81.4, 15 ft high. Service drop from (81.4,1.6) to (74.6,47), 12 ft high.
- Underground line: (75.2,74.2) to (81,106.6), 2 ft below grade.
- Doors: front (50–53, y=74); family room back door (52–55, y=44); sliding doors (65–72, y=47); garage side door (19–22, y=53); garage overhead door (16–32, y=80).
- A/C unit at (76.4–78.8, 50.6–53). Gas meter at (70.3, 74.45).
- Spot elevations: FF 25.0; ground at the back 24.0; ground at the front door 23.5; garage slab 24.5.

`data/core.json` = `{"base": [...], "site": [...]}`. Each array holds SVG element strings drawn in **px** at 9.6 px/ft with the lot origin at px (120,128). Wrap them like this to get feet:

```html
<g transform="scale(0.1041666667) translate(-120,-128)"> ...base... </g>
<g id="siteInfo" transform="(same)"> ...site... </g>   <!-- toggle with "Site info" -->
```

- `base` = lot line, street, sidewalk, driveway, house and garage with doors, windows and room labels.
- `site` = dimensions, utility lines and labels, spot elevations, FF/slab elevations.

To change the base plan, edit `scripts/gen_baseplan.py` and regenerate:

```bash
python3 scripts/gen_baseplan.py --core > /tmp/full.json
python3 scripts/gen_baseplan.py --core --blank > /tmp/blank.json
python3 - <<'EOF'
import json
full=json.load(open('/tmp/full.json')); blank=json.load(open('/tmp/blank.json'))
bs=set(blank)
json.dump({"base":blank,"site":[e for e in full if e not in bs]},open('data/core.json','w'))
EOF
```

The same script also writes the printable 11×17 sheets (`python3 scripts/gen_baseplan.py out.html` gives the base plan with key; add `--blank` for the design plan sheet). Those are canvas-format `.dc.html` files. PDFs of both are in `reference/lab-materials/`.

## What app.js has to do

The template already has every element ID wired for these: `toolsBasic`, `toolsPlants`, `toolsBeds`, `toolsAreas`, `toolsDiagram`, `plan`, `hint`, `zIn`/`zOut`/`zFit`, `toast`, `props`, `clientList`, `bCheck`, `issues`, `sched`, `tSite`, `tGrid`, `tDiagram`, `tDesign`, `tTypes`, `tColor`, `bClear`, `bUndo`, `bRedo`, `bOpen`, `bSave`, `bExport`, `fileIn`, `fName`, `fSection`, `fDate`, `dlg`, `dlgBody`.

### Item types (defaults in feet)

Use the symbol styles from `reference/original/plan_graphic_symbols_scan.png` and the key on the base plan PDF: the same look as the paper version.

| Group | Kind | Shape | Default |
|---|---|---|---|
| Plants | Deciduous tree | circle, center dot, 5 branch lines | 30 ft spread |
| | Evergreen tree (conifer) | circle with radial spikes | 20 ft |
| | Broadleaf evergreen shrub | scalloped circle | 6 ft |
| | Deciduous shrub | circle with inner ring and dot | 6 ft |
| Beds | Herbaceous perennial bed | ellipse with small circles | 10 × 6 |
| | Annual bed | ellipse with stipple | 8 × 4 |
| | Ground cover | rounded rect with vertical hatch | 10 × 6 |
| Hardscape and use areas | Patio | rect, stone or concrete pattern | 16 × 14 |
| | Deck | rect, wood planks | 12 × 12 |
| | Walk / path | polyline, 4 ft wide, click points and double-click to finish | 4 ft |
| | Fence / screen | polyline with posts | — |
| | Vegetable garden | rect with row lines | 12 × 10 |
| | Wood stockpile | rect with log ends | 8 × 4 |
| | Lawn / recreation area | rounded rect, light stipple | 30 × 20 |
| | Bird bath / feeder | small circle symbol (the kids bird-watch) | 3 ft |
| Functional diagram | Use-area bubble | dashed ellipse with label; zone = public, private, service, recreation or garden; each zone gets its own light tint | 20 × 14 |
| | Circulation arrow | polyline with arrowhead | — |
| Basic | Select / move, Label (text), Measure (drag to show distance in ft; not saved) | | |

### Interaction

- **Select tool:** click an item to select it; drag to move. Drag on empty space to pan; the mouse wheel zooms around the cursor; +/−/fit buttons do the same. Touch must work for drag and pan (pointer events).
- **Handles:** circles get one radius handle. Rects and ellipses get a size handle and a rotate handle. Polylines get a handle on each vertex.
- **Placing:** plants stay in place mode so students can drop several, until Esc or the Select tool. Everything else goes back to Select after one placement. Show a ghost preview under the cursor and a hint in `#hint`.
- **Keys:** Delete/Backspace removes the selection (not while typing in an input). Ctrl/Cmd+Z undo, Ctrl/Cmd+Y or Shift+Z redo, Ctrl/Cmd+D duplicate, arrows nudge 1 ft (Shift for 5 ft), Esc cancels.
- **Properties panel (`#props`):** the type name; spread for plants, or width/length/rotation for areas; the label text; the zone for bubbles; the path width; the text size for labels. Plus Duplicate, Delete, Bring to front and Send to back.
- **Undo/redo:** snapshots of the state JSON, pushed after each committed change. Debounce typing.
- **Autosave** to localStorage (`scottDesign.v1`, in try/catch). Restore it on load.

### Right-hand panels

- **Client wants:** seven checkboxes, saved with the design: sidewalk to the front door; recreation area; outdoor sitting and entertaining area with partial shade; privacy on the patio and from the busy street on the west side; flower gardens front and back; small vegetable garden; wood stockpile area.
- **Design check** (`#bCheck` → `#issues`). Each issue gets a "Show" button that selects the item. Checks:
  1. A tree canopy overlaps the house or garage roof.
  2. A tree trunk is closer than 15 ft to the house (the handout says 15–20 ft from the side, 12–15 ft from a corner).
  3. A tree canopy reaches the overhead line or the service drop.
  4. An item is outside the property line, or sits on the driveway.
  5. A client-wants item is still unchecked.

  Show a green "No problems found" when everything passes. It's a nudge, not a grader.
- **Plant schedule:** a count of each plant and bed type.
- **Show toggles:** site info, 10 ft grid, functional diagram layer, design layer, plant type labels, color. Color off means a pure black-and-white drafting look.

### Export ("Export to turn in")

Build one **11×17 portrait sheet** that matches the paper design plan:

- Header: "SCOTT RESIDENCE — DESIGN PLAN · CLIENT: THE SCOTT FAMILY".
- The plan with the current layers.
- A symbol key showing only the types actually used, with counts.
- A title block: green panel with SCOTT RESIDENCE / DESIGN PLAN / AGPS 1024 · ARKANSAS TECH UNIVERSITY, then designer, section and date from the header fields, a north arrow pointing left, and a scale bar.

Offer three formats:

- **PNG** at about 3300×5100 px. Rasterize the SVG through an Image and a canvas. Web fonts won't embed in an SVG image, so use fallback fonts or convert text first.
- **PDF** at 11×17. jsPDF from cdnjs is fine: `https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js`.
- **The design file (.json)**, so the student or Gary can reopen it.

"Save file" and "Open file" handle the `.json` (`{version, meta:{name,section,date}, checklist, items:[...]}`). Validate on open, and show a friendly error in the dialog if the file is bad.

## Look and voice

**ATU design system:**

- Colors: green `#1B5633`, deep green `#0E3A21`, gold `#FFCE00` (accent only, never big fills), paper `#F6F5EF`, hairline `#D9DCD3`, brick `#B23A2B` for errors.
- Fonts: Oswald, uppercase for display; Source Sans 3 for body.
- Radii 2–4 px, low soft shadows, no emoji, no gradients, no colored left-border cards.

The drawing itself stays drafting-style: black ink on white, with light tints only when Color is on. Copy is plain and addressed to students ("Click the plan to place it"). Accessibility: real buttons, labels on inputs, `aria-label` on icon-only buttons, visible focus (a gold outline), contrast of at least 4.5:1.

## Done means

- `python3 scripts/build.py` produces one HTML file (about 1.2 MB with the bundled fonts and jsPDF) that works opened straight from disk.
- In Playwright, at 1440×900 and at 390×844:
  - place one of every item type;
  - move, resize, rotate and delete one;
  - undo and redo;
  - run the design check and get the expected issues: a tree placed against the house wall, a tree under the power line, and a clean design;
  - export the PNG and look at it;
  - save and reopen the JSON round trip;
  - get no console errors.
- No `alert`, `prompt`, `confirm` or `window.print` anywhere.

## Distribution (decided)

Gary uploads the HTML to Blackboard and also hands it out on USB drives. So the page must work **offline from file://**: no network requests at all (the e2e test runs with the network off and asserts zero requests, bundled fonts loaded, and a real PDF export). Inside a frame that blocks downloads (Blackboard), `saveBlob` returns `'framed'` and the app shows the copy / save-image fallback with a note.

## Open questions for Gary (ask, don't assume)

- Should designs be submitted inside the tool? That needs signed-in viewers, which students may not have. For now they turn in the exported PDF or PNG.

## Background files

- `reference/lab-materials/`: the lab handout (Design Project: The Scott Residence), the base plan and design plan PDFs, and the combined HTML. The handout's client brief, wants list and site notes are the spec for what students design.
- `reference/original/`: Gary's original lab document plus the scans of the base plan and the plan graphic symbols sheet.
