@echo off
title NghiepWatch - Spring Boot Admin Backend (Port 8086)
cd /d "%~dp0backend"
echo =========================================================================
echo  KHOI DONG NGHIEPWATCH SPRING BOOT ADMIN BACKEND (PORT 8086)
echo  CSDL MariaDB: localhost:3307/eshop
echo  API Base URL: http://localhost:8086/api
echo =========================================================================
if exist "C:\Program Files\JetBrains\IntelliJ IDEA 2026.2.0.1\plugins\maven-plugin\lib\maven3\bin\mvn.cmd" (
    "C:\Program Files\JetBrains\IntelliJ IDEA 2026.2.0.1\plugins\maven-plugin\lib\maven3\bin\mvn.cmd" spring-boot:run
) else (
    mvn spring-boot:run
)
pause
