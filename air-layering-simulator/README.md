# Air layering simulator

Students air layer a rubber tree in 3D. They cut the ring, scrape it, add hormone, pack the moss, wrap it and wait. Then they watch callus and roots form from the outside, inside the stem and at the cell level.

Open it at https://gergelymotolai-dev.github.io/Teaching/

Two links open one part right away:

- https://gergelymotolai-dev.github.io/Teaching/#groups compares Groups A to D
- https://gergelymotolai-dev.github.io/Teaching/#wrong shows what goes wrong

## Change something

| What | Where |
| --- | --- |
| Words and steps | `src/app.js` |
| Days to roots, number of roots, what each wrap does | `SETTINGS`, at the top of `src/model.js` |
| The lab groups | `GROUPS`, at the bottom of `src/model.js` |
| Layout | `src/page.html` |
| Colors and type | `src/ds/colors_and_type.css`, a copy of the Arkansas Tech Design System |

Then run this in the `air-layering-simulator` folder:

    python3 build.py

It writes `index.html` in the main folder of the repo. That is the page GitHub shows. Do not edit `index.html` by hand, because the next build writes over it.

To check the numbers after a change:

    node test/model.test.js
    node test/foil.test.js

## Where the numbers come from

Days to roots, number of roots, root length and percent rooted are fitted to an air layering trial on *Ficus elastica* 'Decora': Mousa and others, 2019, [Assiut Journal of Agricultural Sciences 50(2): 140–158](https://journals.ekb.eg/article_41428.html).

What each wrap does, how fast moss dries and how many roots are enough are estimates. The simulator lists the sources under "Where the numbers come from".

## Made with

- [three.js](https://threejs.org), MIT license. `vendor/three.custom.min.js` holds only the parts this page uses. To build it again from `vendor/three-entry.js`, use three 0.170.0 and `npx esbuild three-entry.js --bundle --format=iife --global-name=THREE --minify --outfile=three.custom.min.js`.
- Oswald and Source Sans 3, SIL Open Font License
- Lucide icons, ISC license

The license texts are in `vendor/licenses`. The logo belongs to Arkansas Tech University.
