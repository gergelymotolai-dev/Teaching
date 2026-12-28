# The tutorial film

*Verdant Studio: how to make these yard designs*, about six minutes, 1920 × 1080. It shows how the eight yards of the show picture are made: yard 1 step by step, the other seven from cards with their settings. `handout.js` prints those settings on one page (`verdant-studio-eight-yards.pdf`).

Everything in the film is the real program, driven with a real mouse and keyboard, and nothing is filmed by hand. So when the program changes, the film can be made again from here. The film itself is not in the repository.

## Making it again

```bash
bash setup.sh
```

```bash
bash make.sh
```

`setup.sh` is needed once (it fetches the voice and the tools into `work/`, about 2 GB, which git ignores). `make.sh` does the rest in about ten minutes: `work/out/verdant-studio-tutorial.mp4`, the captions as a separate file for a video site (`-captions.vtt`) and the chapter times. Record only after `python3 scripts/build.py`: the film shows `dist/verdant-studio.html`. Single Python scripts run with `work/venv/bin/python -I`; `setup.sh` puts the tools they need there.

| To change | Edit | Then run |
|---|---|---|
| a sentence | `mk_lines.py` | `make.sh words`, `make.sh record <chapter>`, `make.sh film` |
| a label or the look of the captions | `strips.js` | `node strips.js`, `make.sh film` |
| what happens on the screen | `chapters.js` | `make.sh record <chapter>`, `make.sh film` |
| the yards 2 to 8 or their cards | `kit/yards.js`, `boards.js`, and the list `DO` in `byhand.js` | `node byhand.js` to check them, `make.sh record intro seven end`, `make.sh film`, `node handout.js` |
| yard 1 | the same, and `setup()` and `yard1()` in `stage.js`, which make it by hand | the same, but `make.sh record` with all chapters |

Chapters: `intro start lot house yard change check show seven end`. `check` goes on with the plan of `change`, `show` with that of `check`, `seven` and `end` with that of `show`; after a change to one of them, record the later ones as well.

## How it works

- **Words** (`mk_lines.py`). Each line has marks: `{1}` is a word the screen waits for, `|` a place where the caption may break. `build_vo.py` speaks the lines that changed (`voice.py`: Kokoro, a computer voice that runs offline) and keeps the exact time of every mark.
- **Recording** (`chapters.js` on `stage.js`). `S.say('27')` starts a line, `S.click('#bCheck', { at: S.cue(1) })` clicks when its first marked word is spoken. The real time a step takes doesn't matter: every change of the screen is kept as one picture, with its time in the film. The pointer, the outlines (`ring`), the labels (`note`) and the camera (`cam`, frames in `CAM`) are only written down, and drawn later. Each take gets a folder of its own under `work/shots/`; the file `work/shots/<chapter>.json` points at the last good one.
- **Putting together** (`comp.py`). Camera, pointer, clicks, outlines, labels, captions, sound at −16 LUFS, chapter marks. `work/venv/bin/python -I comp.py stills DIR 12.5 14 yard` draws single moments without rendering the film.
- **Looking at it.** `sheet.py <chapter>` puts the moments that matter on one sheet, `look.py FILM OUT.jpg 40-52/0.5` does the same with the finished film, `hear.py FILE.wav` writes down what a listener understands (Whisper, offline), `byhand.js` enters the settings of each card by hand and compares the result with the yard on the card.

## Worth knowing

- Two labels for the students of the Scott Residence lab name a time in the film: where chapter 5 starts, and where a tree is added. `make.sh film` measures both (`work/times.json`) and draws the labels again.
- Two chapters fade into each other. When both show the pointer, `glide()` in `comp.py` draws it once, on its way from the last place to the next.
- `Stage.pick()` only draws the open list of a drop-down (the browser's own list can't be photographed).
- Outlines are cut off at the edge of the picture, labels are not: check where a label stands when the camera changes.
- The names in the film (Garcia Residence, Maria Garcia, Dana Reed) are made up.
- The program marks a number or a search word when it is clicked, so what is typed replaces it. `Stage.type()` relies on that and stops with an error if something else is still in the field.
- The program's short messages stay as long as they would on the screen, counted in the time of the film (`message()` in `stage.js`). A chapter starts without one.
- In chapter 5 a tree is put too close to the garage on purpose: the design check finds it in chapter 6.
