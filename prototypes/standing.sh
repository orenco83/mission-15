#!/bin/sh
set -eu
# Run from repo root. Align the front shoe in each 512 px source cell.
frames=$(mktemp -d)
trap 'rm -f "$frames"/*.png; rmdir "$frames"' EXIT
for name in reverse-lunges bodyweight-squats; do
  i=0
  for pose in 0 0 1 2 3 4 5 5 4 3 2 1; do
    x=$((pose%3*512+56))
    y=$((pose/3*512+4))
    sheet=$2
    if [ "$name" = reverse-lunges ]; then
      sheet=$1
      case $pose in
        4) x=$((x-18)); y=$((y-3));;
        5) x=$((x-50)); y=$((y-3));;
        3) y=$((y-2));;
      esac
    fi
    ffmpeg -loglevel error -y -i "$sheet" -vf "crop=400:504:$x:$y" -frames:v 1 "$frames/$i.png"
    i=$((i+1))
  done
  ffmpeg -loglevel error -y -framerate 4 -i "$frames/%d.png" -vf fps=24 -pix_fmt yuv420p -c:v libx264 -crf 16 -movflags +faststart "prototypes/$name.mp4"
done
