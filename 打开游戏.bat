@echo off
cd /d "%~dp0"
title 世界的低语：启示录

rem 用法：双击运行；命令行加参数 build 可强制重新构建（例如：打开游戏.bat build）

where node >nul 2>&1
if errorlevel 1 (
    echo 未检测到 Node.js，请先运行 env_install.bat 或手动安装 Node.js
    pause
    exit /b 1
)

if not exist "node_modules" (
    echo 首次运行，正在安装依赖...
    call npm install
    if errorlevel 1 (
        echo 依赖安装失败
        pause
        exit /b 1
    )
)

set "NEED_BUILD="
if not exist "dist\index.html" set "NEED_BUILD=1"
if /i "%~1"=="build" set "NEED_BUILD=1"

if defined NEED_BUILD (
    echo 正在构建游戏，请稍候...
    call npm run build
    if errorlevel 1 (
        echo 构建失败
        pause
        exit /b 1
    )
)

node scripts\serve.js
pause
