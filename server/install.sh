#!/usr/bin/env bash
set -e

echo "[TAVANA] installing system packages..."
if command -v pkg >/dev/null 2>&1; then
  pkg update -y && pkg install -y python ffmpeg libjpeg-turbo zlib
elif command -v apt-get >/dev/null 2>&1; then
  sudo apt-get update && sudo apt-get install -y python3 python3-pip ffmpeg libjpeg-dev zlib1g-dev
fi

echo "[TAVANA] installing python packages..."
if command -v pip3 >/dev/null 2>&1; then
  pip3 install --upgrade pip
  pip3 install -r server/requirements.txt
else
  python3 -m pip install --upgrade pip
  python3 -m pip install -r server/requirements.txt
fi

echo "[TAVANA] done."
echo "Run: export TAVANA_GPU_TOKEN='<your-strong-random-token>'; export TAVANA_PORT=8080; python3 server/unified_server.py"
