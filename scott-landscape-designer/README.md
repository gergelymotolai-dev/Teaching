# Verdant Studio

Landscape design software for the AGPS 1024 Scott Residence lab at Arkansas Tech University.

An online version of the AGPS 1024 landscape design lab: students design the Scott family's yard on the real base plan, then export a sheet to turn in.

A professional-style landscape design tool (modeled on PRO Landscape): rendered presentation plans, a 134-plant library for central Arkansas (trees, shrubs, perennials, grasses, 43 vegetables, herbs and fruits, 43 pollinator plants), freeform beds, lawns and paving, multi-select/align/snap editing, named undo history, an automatic plant schedule and material takeoff, and an 11×17 presentation-board export.

It also designs gardens. The **Garden** tab of the library has ready-planted vegetable beds and row-crop plots, a giant pumpkin patch, grape, muscadine and blackberry trellises, pollinator and monarch beds, bee hives and bee houses, a hoop house, cold frame, compost bins and rain barrels, and teaching pieces (outdoor classroom, signs, numbered tour stations). The schedule estimates plant counts and harvest for crops and shows a bloom calendar for pollinator plants.

Any yard can be designed with it, not only the lab's:

- **Professional project** (New → Professional project): choose the shape and size of the lot (rectangle, corner lot, wedge, cul-de-sac, L-shaped, flag lot, angled sides, or drawn by hand), the shape of the house, its roof and garage, the driveway, front walk and fence. A preview shows the plan as you choose.
- **Starter layouts**: front yard, patio garden, kitchen garden, pollinator garden and privacy planting, fitted to the yard, with classic, native or easy-care plants. Everything in them can be changed afterwards.
- **Before and after**: the yard as it is today and the new design, with a line to drag between them or side by side; saved as a picture, a PDF or a page of the client's proposal.

The last two are not offered in the Scott Residence lab: that plan is the students' own work.

It has the working tools of commercial landscape software (Help → Professional tools lists where each one is):

- **Dimensions and callout notes** that read their own length and name what they point at.
- **Irrigation**: spray and rotor heads with coverage, pipe, valves and drip zones, with a gallons-per-minute check against the zone valves.
- **Low-voltage lighting** with a transformer load check, and a **night view** of the plan lit only by its fixtures.
- **Seasons and growth**: spring bloom, fall color, bare winter branches and dormant lawn; plants at planting size, at five years or mature.
- **Sun and shade study**: real shadows for the longest and shortest day and the equinox at any hour, and a sun map of the yard (full sun, part shade, shade).
- **Cost estimate** priced from the takeoff with prices you can overtype, labor, tax and design fee; saved as a client **proposal PDF** or a spreadsheet (CSV).
- **Repeat in a row or grid, flip and group** for hedges, tree rows and repeated layouts.

Open `dist/verdant-studio.html` in any browser. Press `?` in the app for keyboard shortcuts.

## Giving it to students

The HTML file is fully self-contained (about 1.6 MB): fonts, the PDF maker and the base plan are all inside it. It needs no internet connection.

- **USB drive or computer:** copy `verdant-studio.html` anywhere and double-click it. It is tested in Chrome, and Edge is built on the same engine; Firefox and Safari should work too, but have not been tested.
- **Blackboard:** upload the same file as a course file. Tell students to download it and open it from their computer. If they open it inside Blackboard instead, it still runs, but Blackboard may block the Save and Export downloads; the app then explains this and offers a copy/save-image fallback.
- **Personal use:** *New* (or File → New design) starts either another Scott Residence lab design or **My own yard or garden**: say what the site is for (a home landscape, a teaching or demonstration garden, a vegetable production garden, a pollinator garden, a community garden; the garden choices start with a goal checklist you can edit), enter the lot size, street side and north direction, start with a house outline, and optionally import a Google Maps screenshot or survey to trace (then *Set scale* by dragging along a known length). The Building tool draws more structures. The export sheet uses the project name, the client and a scale that fits the lot. File → My designs switches between designs kept in the browser.
- Work autosaves in the browser on that computer only. On a shared or lab computer, students should use **Save** to keep a `.json` design file (on their USB drive, for example) and **Open** to continue later.

## The tutorial video

*Verdant Studio: how to make these yard designs* is a six-minute video. It builds one yard step by step and shows the settings of seven more. A script makes it with the real program, so it can be made again after a change: see `video/README.md`. The video itself is a file of its own and is not in this folder.

## Hand it to Claude Code

1. Unzip this folder.
2. Open a terminal in it and run `claude`.
3. Tell it: "Read CLAUDE.md and build the app."

CLAUDE.md has the full brief. It covers what's done, what's left, the base plan geometry, every tool and check, and the export format.

## Build

```bash
python3 scripts/build.py   # → dist/verdant-studio.html
node scripts/e2e_test.js   # Playwright end-to-end check at 1440×900 and 390×844
node scripts/e2e_custom.js # own-yard flow: new design, trace image, export, My designs
node scripts/e2e_pro.js    # textures, smooth pan/zoom, lawn fill, edge snapping, safe saving
node scripts/e2e_garden.js # Garden tab, row crops and yields, trellises, giant pumpkins, pollinators
node scripts/e2e_studio.js # dimensions, irrigation, lighting and night view, seasons, sun study, cost and proposal
```
