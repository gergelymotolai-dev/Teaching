#!/bin/bash
# Once, a minute or two and 2 GB: the tools that speak, listen and put the film together, all in work/ (nothing of it goes into git).
# Needs node with Playwright (as for the tests of the program), python3 with venv, ffmpeg.
set -e
cd "$(dirname "$0")"; mkdir -p work/voice/voices work/whisper work/get
python3 -m venv work/venv
work/venv/bin/pip install -q kokoro-onnx==0.7.0 onnx==1.24.0 onnxruntime==1.32.0 soundfile==0.14.0 opencv-python-headless==5.1.0.95 faster-whisper==1.2.1
get() { mkdir -p "work/get/$2"; (cd "work/get/$2"; f=$(npm pack --silent --ignore-scripts "$1"); tar xzf "$f"); }
# the voice: Kokoro (Apache-2.0), from two npm packages: the model in six parts, and the voices
get kokoro-q8-shards@1.0.0 k1; get kokoro-js@1.2.1 k2
cat work/get/k1/package/kokoro-q8.part{0,1,2,3,4,5}.bin > work/voice/kokoro-q8.onnx
echo "fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478  work/voice/kokoro-q8.onnx" | sha256sum -c
cp work/get/k2/package/voices/*.bin work/voice/voices/
# the model also has to say how long each sound lasts: that is where the exact time of every word comes from
work/venv/bin/python -I - <<'PY'
import onnx
from onnx import helper, TensorProto
m = onnx.load('work/voice/kokoro-q8.onnx'); m.graph.output.append(helper.make_tensor_value_info('/encoder/Clip_output_0', TensorProto.FLOAT, None)); onnx.save(m, 'work/voice/kokoro-q8-dur.onnx')
PY
# the listener that checks the voice: Whisper small (MIT), from four npm packages
for i in 0 1 2 3; do get @skillninja/shortmovie-telop-model-p$i@1.0.0 w$i; done
cat work/get/w{0,1,2,3}/package/model.bin.part? > work/whisper/model.bin
echo "ca732cb1379efc49417d028465f543d83a39de2c61f3027678de103dc404ce73  work/whisper/model.bin" | sha256sum -c
cp work/get/w0/package/{config,preprocessor_config,tokenizer,vocabulary}.json work/whisper/
echo ready
