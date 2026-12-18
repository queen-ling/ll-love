@echo off
chcp 65001 >nul
cd /d "%~dp0..\.."

where python >nul 2>nul
if errorlevel 1 goto nopython

echo.
echo 文澜 · 文学作品数据可视化
echo 请在浏览器打开：
echo   http://127.0.0.1:8080/frontend/visualization/
echo 按 Ctrl+C 停止服务。
echo.
python -m http.server 8080 --bind 127.0.0.1
goto end

:nopython
echo 没有找到 Python。请先安装 Python 3，并勾选 "Add Python to PATH"。
pause

:end
