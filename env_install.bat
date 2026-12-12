@echo off
cd /d "%~dp0"
title 世界的低语：启示录 - 环境安装

rem 用法：双击运行。检查并安装 Node.js（需要 20.19+ 或 22.12+），安装依赖并构建游戏。
rem 完成后双击“打开游戏.bat”即可开始游戏。

echo 世界的低语：启示录 - 环境安装
echo ========================================

call :check_node
if errorlevel 1 (
    call :install_node
    if errorlevel 1 goto fail
    call :check_node
    if errorlevel 1 (
        echo Node.js 已安装，但当前窗口还读不到它。请关闭本窗口后重新运行本脚本。
        goto fail
    )
)

echo.
echo 正在安装依赖...
if exist "package-lock.json" (
    call npm ci
) else (
    call npm install
)
if errorlevel 1 (
    echo 依赖安装失败，请检查网络后重试。
    goto fail
)

echo.
echo 正在构建游戏...
call npm run build
if errorlevel 1 (
    echo 构建失败。
    goto fail
)

echo.
echo 安装完成。双击“打开游戏.bat”即可开始游戏。
pause
exit /b 0

:fail
echo.
pause
exit /b 1

:check_node
node -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(a>22||(a===22&&b>=12)||(a===20&&b>=19)||a===21?0:1)" >nul 2>&1
if errorlevel 1 (
    echo 未检测到可用的 Node.js（需要 20.19+ 或 22.12+）。
    exit /b 1
)
for /f "delims=" %%v in ('node --version') do echo 已检测到 Node.js %%v
exit /b 0

:install_node
where winget >nul 2>&1
if errorlevel 1 (
    echo 系统没有 winget，无法自动安装。请从 https://nodejs.org 下载安装 LTS 版本后重新运行本脚本。
    exit /b 1
)
echo 正在通过 winget 安装 Node.js LTS...
winget install --id OpenJS.NodeJS.LTS -e --silent --accept-package-agreements --accept-source-agreements
if errorlevel 1 (
    echo 自动安装失败。请从 https://nodejs.org 下载安装 LTS 版本后重新运行本脚本。
    exit /b 1
)
rem winget 安装后当前窗口的 PATH 不会刷新，手动补上默认安装目录
set "PATH=%ProgramFiles%\nodejs;%PATH%"
exit /b 0
