#!/bin/sh
# Run at project root with the generated source directory, sheet filename,
# exercise slug, column count, row count and optional still cell index.
set -eu
source=$1/$2
slug=$3
cols=$4
rows=$5
out=assets/exercises/$slug
# Normalize the sheet to a multiple of the grid, then discard cell borders.
grid="scale=round(iw/$cols)*$cols:round(ih/$rows)*$rows,untile=${cols}x${rows},crop=trunc(iw/2)*2-6:trunc(ih/2)*2-6:3:3"
if [ "$#" = 6 ]; then
 ffmpeg -nostdin -loglevel error -y -i "$source" -vf "$grid,select=eq(n\\,$6)" -frames:v 1 "$out.png"
 exit
fi
if [ "$slug" = cat-cow ]; then
  grid="split=4[a][b][c][d];[a]crop=1770:201:2:2,untile=3x1,crop=584:201:3:0[a1];[b]crop=1770:190:2:208,untile=3x1,crop=584:190:3:0[b1];[c]crop=1770:184:2:403,untile=3x1,crop=584:184:3:0[c1];[d]crop=1770:161:2:592,untile=3x1,crop=584:161:3:0[d1];"
  for pair in a:3 b:14 c:20 d:43; do letter=${pair%:*}; grid="$grid[${letter}1]pad=584:204:0:oh-ih,fillborders=top=${pair#*:}:mode=smear[${letter}2];"; done
  grid="$grid[a2][b2][c2][d2]concat=n=4:v=1:a=0"
  rows=4
fi
cycle='split[a][b];[b]reverse[r];[a][r]concat=n=2:v=1:a=0'
count=$((cols*rows*2))
if [ "$slug" = dead-bugs ]; then
  # Later cells begin to move the second hand. Stop at the diagonal extension.
  grid="$grid,crop=300:300:4:4,trim=end_frame=10"
  count=20
fi
if [ "$slug" = easy-walking ] || [ "$slug" = standing-cross-body-crunches ] || [ "$slug" = shoulder-mobility ]; then
 cycle=null
 count=$((cols*rows))
fi
ffmpeg -nostdin -loglevel error -y -i "$source" -filter_complex "$grid,setsar=1,$cycle,settb=1/72000,setpts=N*216000/$count,tpad=stop_mode=clone:stop_duration=1,fps=24" -frames:v 72 -pix_fmt yuv420p -c:v libx264 -crf 17 -movflags +faststart "$out.mp4"
