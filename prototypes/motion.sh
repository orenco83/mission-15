#!/bin/sh
# From prototypes/, pass the directory containing the three generated sheets.
set -eu
tmp=$(mktemp -d)
trap 'rm -f "$tmp"/*.png; rmdir "$tmp"' EXIT
for name in push-ups bodyweight-squats reverse-lunges; do
  n=0
  for i in 0 0 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 15 15 14 13 12 11 10 9 8 7 6 5 4 3 2 1 0; do
    x=$(( (i%4*627+1)/2 ))
    y=$(( (i/4*627+1)/2+3 ))
    case $name in
      push-ups)
        sheet=exec-b9d9eb68-2c01-4950-89a7-e241cb9e8044.png
        [ "$i" -lt 15 ] || continue
        x=$(( (i%3*1190+1)/3+3+i/6 ))
        y=$(( (i/3*1322+2)/5+22 ))
        size=388:234;;
      reverse-lunges)
        sheet=exec-e1940d7c-aeaf-4fb5-ad44-3eb15a64c685.png
        # Track the leading toe. Leave room behind the rear shoe.
        case $i in
          0|1|2|3|4|5) offset=53;;
          6|7) offset=50;;
          8) offset=47;;
          9) offset=44;;
          10) offset=30;;
          11) offset=17;;
          12) offset=9;;
          13) offset=4;;
          14) offset=3;;
          15) offset=2;;
        esac
        x=$((x+offset))
        size=256:306;;
      bodyweight-squats)
        sheet=exec-cf91ae85-80bd-441b-9656-ee930c1110de.png
        x=$((x+30+i/7))
        size=252:306;;
    esac
    ffmpeg -loglevel error -y -i "$1/$sheet" -vf "crop=$size:$x:$y" -frames:v 1 "$tmp/$n.png"
    n=$((n+1))
  done
  ffmpeg -loglevel error -y -framerate "$n/3" -i "$tmp/%d.png" -frames:v 72 -vf 'fps=24,scale=iw*2:ih*2:flags=lanczos' -pix_fmt yuv420p -c:v libx264 -crf 16 -movflags +faststart "$name.mp4"
done
