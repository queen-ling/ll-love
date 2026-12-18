#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."

if command -v python3 >/dev/null 2>&1; then
  PYTHON=python3
elif command -v python >/dev/null 2>&1; then
  PYTHON=python
else
  echo "没有找到 Python 3，请先安装 Python。"
  exit 1
fi

echo ""
echo "文澜 · 文学作品数据可视化"
echo "请在浏览器打开："
echo "  http://127.0.0.1:8080/frontend/visualization/"
echo "按 Ctrl+C 停止服务。"
echo ""
exec "$PYTHON" -m http.server 8080 --bind 127.0.0.1
