#!/bin/bash
# The whole film from the words to the finished file, about ten minutes: work/out/verdant-studio-tutorial.mp4 and beside it the captions (.vtt) and the chapter times.
# make.sh words|record [chapter ...]|film: only that part. Run setup.sh once before.
set -e
cd "$(dirname "$0")"; PY="work/venv/bin/python"; mkdir -p work/out work/try work/sheet work/hand
words() { $PY mk_lines.py; $PY build_vo.py; node strips.js; }
# some chapters go on with the plan of an earlier one: change, then check, then show, then seven and end
record() {
  if [ $# -gt 0 ]; then node chapters.js "$@"; return; fi
  node chapters.js intro start lot house & a=$!; node chapters.js yard & b=$!; node chapters.js change check show end & c=$!
  wait $a; wait $b; wait $c; node chapters.js seven
}
# two labels name a time in the film, so the labels are drawn again once all lengths are known
film() { $PY -I comp.py times; node strips.js; CRF=${CRF:-24} PRESET=${PRESET:-slow} $PY -I comp.py work/out/verdant-studio-tutorial.mp4; }
case "$1" in words) words;; record) shift; record "$@";; film) film;; '') words; record; film; node handout.js;; *) echo "make.sh [words | record [chapter ...] | film]"; exit 1;; esac
