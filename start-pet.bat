@echo off
chcp 65001 >nul
title Gemini 星灵喵 ✦ 桌面宠物
cd /d "%~dp0"
call npm run dev:pet
