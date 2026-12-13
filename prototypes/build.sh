#!/bin/sh
# Assemble six generated frames in reading order, then reverse through the middle poses.
set -eu
frames=$(mktemp -d)
trap 'rm -f "$frames"/*.png; rmdir "$frames"' EXIT
i=0
for pose in 0 0 1 2 3 4 5 5 4 3 2 1; do
  x=$((pose%2*627+3))
  y=$((pose/2*418+32))
  ffmpeg -loglevel error -i "$1" -vf "crop=620:350:$x:$y" -frames:v 1 "$frames/$i.png"
  i=$((i+1))
done
ffmpeg -loglevel error -y -framerate 4 -i "$frames/%d.png" -vf fps=24 -pix_fmt yuv420p -c:v libx264 -crf 16 -movflags +faststart prototypes/push-ups.mp4
