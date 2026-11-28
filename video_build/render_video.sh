#!/bin/zsh
set -euo pipefail

ROOT="/Users/jetson/Documents/aiTravel/travelAgent/video_build"
FFMPEG="/opt/homebrew/bin/ffmpeg"
FONT="/System/Library/Fonts/STHeiti Medium.ttc"
SCENES="$ROOT/render/scenes"
BASE="$ROOT/render/base_90s.mp4"
OUTPUT="$ROOT/render/AI旅游Agent_VibeCoding_数字人讲解_90秒_本地版.mp4"
PYTHON="/Users/jetson/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3"

mkdir -p "$SCENES"
"$PYTHON" "$ROOT/make_annotated_frames.py"

make_scene() {
  local image="$1"
  local duration="$2"
  local output="$3"

  "$FFMPEG" -hide_banner -loglevel error -y \
    -loop 1 -framerate 30 -i "$image" -t "$duration" \
    -r 30 -c:v libx264 -preset ultrafast -crf 20 -threads 1 -pix_fmt yuv420p -an "$output"
}

make_scene "$ROOT/render/frames/01.jpg" 6.0 "$SCENES/01.mp4"
make_scene "$ROOT/render/frames/02.jpg" 12.0 "$SCENES/02.mp4"
make_scene "$ROOT/render/frames/03.jpg" 7.5 "$SCENES/03.mp4"
make_scene "$ROOT/render/frames/04.jpg" 6.5 "$SCENES/04.mp4"
make_scene "$ROOT/render/frames/05.jpg" 11.0 "$SCENES/05.mp4"
make_scene "$ROOT/render/frames/06.jpg" 10.0 "$SCENES/06.mp4"
make_scene "$ROOT/render/frames/07.jpg" 8.0 "$SCENES/07.mp4"
make_scene "$ROOT/render/frames/08.jpg" 8.5 "$SCENES/08.mp4"
make_scene "$ROOT/render/frames/09.jpg" 9.0 "$SCENES/09.mp4"
make_scene "$ROOT/render/frames/10.jpg" 8.0 "$SCENES/10.mp4"
make_scene "$ROOT/render/frames/11.jpg" 3.5 "$SCENES/11.mp4"

"$FFMPEG" -hide_banner -loglevel error -y \
  -f concat -safe 0 -i "$ROOT/render/scenes.txt" \
  -c copy "$BASE"

"$FFMPEG" -hide_banner -loglevel error -y \
  -i "$BASE" \
  -stream_loop -1 -i "/Users/jetson/Documents/aiEducation/wife/jimeng-2026-07-25-3418-固定镜头对着主讲教师，主讲教师很自然的讲.mp4" \
  -i "$ROOT/assets/narration_placeholder.wav" \
  -filter_complex "\
    [1:v]crop=640:820:0:90,scale=390:500:force_original_aspect_ratio=decrease,pad=410:520:10:10:color=white,drawbox=x=0:y=0:w=410:h=520:color=0x22D3EE@0.9:t=4,fps=30[pip];\
    [0:v][pip]overlay=x=W-w-48:y=H-h-188:enable='between(t,5.8,87)':shortest=1[v];\
    [2:a]atempo=0.90,loudnorm=I=-16:TP=-1:LRA=8,apad=pad_dur=90[a]" \
  -map "[v]" -map "[a]" -t 90 \
  -r 30 -c:v libx264 -preset ultrafast -crf 20 -threads 1 -pix_fmt yuv420p \
  -c:a aac -b:a 192k -ar 48000 -ac 2 -movflags +faststart "$OUTPUT"

echo "$OUTPUT"
