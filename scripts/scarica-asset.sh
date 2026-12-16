#!/bin/bash
# Scarica nella cartella assets/ tutte le immagini e i video generati su Higgsfield.
# Uso (dalla cartella del progetto):  bash scripts/scarica-asset.sh
set -e
cd "$(dirname "$0")/.."
HF="https://d8j0ntlcm91z4.cloudfront.net/user_3KbapUIVtGHd95wQV4evCgvqlxJ"

get () { echo "↓ $2"; curl -fL --progress-bar "$HF/$1" -o "$2"; }

# biglietto originale: resta PNG, qualità piena
get hf_20261215_155615_2e9f730e-f72d-4c2b-96fa-cfe351c0fe51.png assets/ticket.png

# immagini di scena: scaricate in PNG e convertite in JPG leggeri per il telefono
get hf_20261215_163018_8a86dc0b-7c3b-4526-9d12-c87ccbf465d4.png /tmp/bg-room.png
get hf_20261215_163020_e80e3b23-0e29-4220-a71f-6ecc8ca7e16a.png /tmp/envelope-paper.png
get hf_20261215_163021_2a6fad21-b7be-4800-9bac-47ec8277c1f0.png /tmp/wax-seal.png
get hf_20261215_163019_bff654a7-714b-4850-9add-e7c0093be2de.png /tmp/paper-cream.png

to_jpg () {
  if command -v sips >/dev/null 2>&1; then
    sips -s format jpeg -s formatOptions 82 -Z "$3" "$1" --out "$2" >/dev/null
  else
    cp "$1" "$2"
  fi
}
to_jpg /tmp/bg-room.png        assets/bg-room.jpg        1600
to_jpg /tmp/envelope-paper.png assets/envelope-paper.jpg 1400
to_jpg /tmp/wax-seal.png       assets/wax-seal.jpg       512
to_jpg /tmp/paper-cream.png    assets/paper-cream.jpg    900

# video (MP4 H.264, compatibile con iPhone e WhatsApp)
# NB: in assets/ ci sono già versioni compresse per il telefono: riscaricando le sostituisci con gli originali pesanti
get hf_20261215_163109_97f17463-b3f2-4aba-a15e-4a3d6bb68bf7.mp4 assets/ambient-room.mp4
get hf_20261215_163045_45c556a6-1f2f-48f1-aaca-c7debb497ef5.mp4 assets/reveal-light.mp4

# versione WebM più leggera, solo se hai ffmpeg installato (facoltativo)
if command -v ffmpeg >/dev/null 2>&1; then
  for v in ambient-room reveal-light; do
    ffmpeg -y -loglevel error -i "assets/$v.mp4" -an -c:v libvpx-vp9 -b:v 0 -crf 36 "assets/$v.webm"
  done
fi

echo "✓ Fatto. Asset in assets/:"
ls -lh assets
