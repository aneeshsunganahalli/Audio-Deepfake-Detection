#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
mkdir -p "$ROOT/real" "$ROOT/ai"

# Human reference recordings listed by the NeuTTS repository README.
curl -fL --retry 3 "https://raw.githubusercontent.com/neuphonic/neutts/main/samples/jo.wav" -o "$ROOT/real/real_jo.wav"
curl -fL --retry 3 "https://raw.githubusercontent.com/neuphonic/neutts/main/samples/dave.wav" -o "$ROOT/real/real_dave.wav"

# Synthetic Edge-TTS files from the MLAAD-tiny dataset.
BASE="https://huggingface.co/datasets/mueller91/MLAAD-tiny/resolve/main/fake/en/Edge-TTS"
curl -fL --retry 3 "$BASE/emerald_city_of_oz_06_f000048.wav" -o "$ROOT/ai/ai_edge_tts_01.wav"
curl -fL --retry 3 "$BASE/emerald_city_of_oz_12_f000118.wav" -o "$ROOT/ai/ai_edge_tts_02.wav"
curl -fL --retry 3 "$BASE/jane_eyre_02_f000096.wav" -o "$ROOT/ai/ai_edge_tts_03.wav"

 echo "Downloaded 2 human reference samples and 3 AI-generated samples."
