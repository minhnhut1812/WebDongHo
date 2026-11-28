@echo off
title NghiepWatch - Frontend Web Server (Port 8002)
cd /d "%~dp0"
echo =========================================================================
echo  KHOI DONG NGHIEPWATCH FRONTEND WEB SERVER (PORT 8002)
echo  Trang Quan Tri: http://localhost:8002/frontend/html/admin/index.html
echo  Trang Khach Hang: http://localhost:8002/frontend/html/customer/Index.html
echo =========================================================================
npx --yes http-server "%~dp0" -p 8002 -c-1 -o /admin.html
pause
