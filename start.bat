@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion
title 外卖点餐系统 - 一键启动

echo.
echo   ╔══════════════════════════════════════════════════════╗
echo   ║                                                      ║
echo   ║          🍔  外卖点餐系统 - 一键启动                  ║
echo   ║                                                      ║
echo   ╚══════════════════════════════════════════════════════╝
echo.
echo   ┌──────────────────────────────────────────────────────┐
echo   │                                                      │
echo   │   📱 顾客点餐终端（欢迎页/菜单/结算）                  │
echo   │      http://localhost:5173                            │
echo   │                                                      │
echo   │   👨‍🍳 厨房看板（订单制作看板）                          │
echo   │      http://localhost:5174                            │
echo   │                                                      │
echo   │   ⚙️  后台管理系统（分类/商品/订单/系统设置）            │
echo   │      http://localhost:5175                            │
echo   │                                                      │
echo   │   🖥️  后端 API 服务                                    │
echo   │      http://localhost:3000                            │
echo   │                                                      │
echo   └──────────────────────────────────────────────────────┘
echo.
echo   🔍 正在检测本机局域网 IP（平板/手机将通过该地址访问）...
echo.
set "LAN_IP="
set "LAN_IP_FALLBACK="
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4"') do (
    for /f "tokens=* delims= " %%b in ("%%a") do (
        if not defined LAN_IP (
            set "LAN_IP_FALLBACK=%%b"
            echo %%b | findstr /b /c:"192.168." >nul && set "LAN_IP=%%b"
        )
    )
)
if not defined LAN_IP set "LAN_IP=!LAN_IP_FALLBACK!"
echo.
echo   ┌──────────────────────────────────────────────────────┐
echo   │   📶 同一 WiFi 下的平板/手机访问地址：                │
if defined LAN_IP (
    echo   │     点餐终端: http://!LAN_IP!:5173                  │
    echo   │     厨房看板: http://!LAN_IP!:5174                  │
    echo   │     后台管理: http://!LAN_IP!:5175                  │
) else (
    echo   │     ⚠️  未检测到局域网 IP，请用 ipconfig 手动查看    │
)
echo   └──────────────────────────────────────────────────────┘
echo.
echo   🔥 首次跨设备访问前，请以管理员身份打开命令行，执行一次：
echo      netsh advfirewall firewall add rule name="外卖点餐系统" dir=in action=allow protocol=TCP localport=3000,5173,5174,5175
echo      （放行 TCP 3000/5173/5174/5175 入站端口，执行一次永久生效）
echo.
echo   🔧 正在检查依赖...
echo.

if not exist "node_modules\concurrently" (
    echo [WARN] 根目录依赖未安装，正在安装...
    call npm install
    echo.
)

echo   🔧 正在检查子项目依赖...

echo.
echo   [server]
pushd server
if not exist "node_modules" (
    echo   [WARN] server 依赖未安装，正在安装...
    call npm install
    echo.
) else (
    echo   [OK] server 依赖已就绪，跳过安装
)
popd
echo.

for %%D in (client-kiosk client-kitchen client-admin) do (
    echo   [%%D]
    pushd %%D
    if not exist "node_modules" (
        echo   [WARN] %%D 依赖未安装，正在安装...
        call npm install
        echo.
    ) else (
        echo   [OK] %%D 依赖已就绪，跳过安装
    )
    popd
    echo.
)

echo.
echo   ═══════════════════════════════════════════════════════
echo   🚀 正在启动所有服务...
echo   ⚠️  请稍候 8 秒，待各服务就绪后将自动打开浏览器
echo   ═══════════════════════════════════════════════════════
echo.

start "外卖点餐系统" cmd /c "npm run dev"

echo 等待服务启动中...
timeout /t 8 /nobreak >nul

start http://localhost:5173
start http://localhost:5174
start http://localhost:5175

echo.
echo   ✅ 浏览器已打开！如果页面未加载，请刷新等待几秒。
echo   📋 按任意键停止所有服务...
echo.
pause
taskkill /FI "WINDOWTITLE eq 外卖点餐系统*" /T /F >nul 2>&1
