@echo off
cd /d D:\vhargoth
node verify_links.js > results.txt 2>&1
type results.txt