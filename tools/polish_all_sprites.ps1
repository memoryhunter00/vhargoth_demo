# Vargoth - General Sprite Cleanup: border/grid bar stripping, white halo decontamination,
# trapped matte gap cleaning, and clean symmetric padding (NEVER touches regina.png!).
$ErrorActionPreference = 'Stop'

$code = @'
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;

public static class SpriteCleaner {
    static byte ClampB(float v) { return v < 0f ? (byte)0 : (v > 255f ? (byte)255 : (byte)(v + 0.5f)); }

    public static void CleanBuffer(byte[] buf, int w, int h, int stride, bool removeThinBars, bool removeWhiteTrapped, bool preserveFloatingShards, bool defringe, out int barsRemoved, out int haloFixed) {
        barsRemoved = 0; haloFixed = 0;
        // 1) Zero ultra-faint invisible haze (alpha < 10)
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int i = y * stride + x * 4;
                if (buf[i + 3] < 10) { buf[i] = 0; buf[i + 1] = 0; buf[i + 2] = 0; buf[i + 3] = 0; }
            }
        }

        // 2) Connected components cleanup: remove stray sprite-sheet grid bars (tut_boss_ad3, al3, wu1) and floating specks
        if (removeThinBars || !preserveFloatingShards) {
            int[] comp = new int[w * h];
            int nextId = 1;
            List<int> szs = new List<int>(); szs.Add(0);
            List<int> minXs = new List<int>(); minXs.Add(0);
            List<int> maxXs = new List<int>(); maxXs.Add(0);
            List<int> minYs = new List<int>(); minYs.Add(0);
            List<int> maxYs = new List<int>(); maxYs.Add(0);
            Queue<int> q = new Queue<int>();
            for (int y = 0; y < h; y++) {
                for (int x = 0; x < w; x++) {
                    int p = y * w + x;
                    if (comp[p] != 0 || buf[y * stride + x * 4 + 3] < 18) continue;
                    int id = nextId++;
                    int sz = 0, mx0 = x, mx1 = x, my0 = y, my1 = y;
                    comp[p] = id; q.Enqueue(p);
                    while (q.Count > 0) {
                        int c = q.Dequeue(); int cx = c % w, cy = c / w; sz++;
                        if (cx < mx0) mx0 = cx; if (cx > mx1) mx1 = cx;
                        if (cy < my0) my0 = cy; if (cy > my1) my1 = cy;
                        for (int dy = -1; dy <= 1; dy++) {
                            int ny = cy + dy; if (ny < 0 || ny >= h) continue;
                            for (int dx = -1; dx <= 1; dx++) {
                                if (dx == 0 && dy == 0) continue;
                                int nx = cx + dx; if (nx < 0 || nx >= w) continue;
                                int np = ny * w + nx;
                                if (comp[np] == 0 && buf[ny * stride + nx * 4 + 3] >= 18) { comp[np] = id; q.Enqueue(np); }
                            }
                        }
                    }
                    szs.Add(sz); minXs.Add(mx0); maxXs.Add(mx1); minYs.Add(my0); maxYs.Add(my1);
                }
            }
            int mainId = 1, mainSz = 0;
            for (int id = 1; id < nextId; id++) if (szs[id] > mainSz) { mainSz = szs[id]; mainId = id; }
            for (int y = 0; y < h; y++) {
                for (int x = 0; x < w; x++) {
                    int p = y * w + x, id = comp[p];
                    if (id == 0 || id == mainId) continue;
                    int cw = maxXs[id] - minXs[id] + 1, ch = maxYs[id] - minYs[id] + 1, sz = szs[id];
                    double fill = (double)sz / Math.Max(1, cw * ch);
                    bool kill = false;
                    if (!preserveFloatingShards && sz < 28 && sz * 140 < mainSz) kill = true;
                    // Thin tall vertical or wide horizontal sprite-sheet grid bar (e.g. tut_boss_wu1, ad3, al3)
                    if (removeThinBars) {
                        if ((ch > h * 0.35 && fill < 0.22 && cw < w * 0.35) || (cw > w * 0.45 && fill < 0.22 && ch < h * 0.20)) kill = true;
                        if (ch > 60 && cw <= 18 && fill < 0.55) kill = true;
                        if (cw > 60 && ch <= 14 && fill < 0.65) kill = true;
                    }
                    if (kill) {
                        int i = y * stride + x * 4;
                        buf[i] = 0; buf[i + 1] = 0; buf[i + 2] = 0; buf[i + 3] = 0;
                        barsRemoved++;
                    }
                }
            }
            // Extra pass for tut_boss_al3 / wu1 / ad3: strip razor-thin edge grid rows/cols touching sprite top or extreme margins
            if (removeThinBars) {
                for (int y = 0; y < h; y++) {
                    int run = 0;
                    for (int x = 0; x < w; x++) if (buf[y * stride + x * 4 + 3] > 20) run++;
                    // Horizontal grid bar spanning almost full width near top quarter
                    if (y < h * 0.28 && run > w * 0.62) {
                        for (int x = 0; x < w; x++) {
                            int up = y > 1 ? buf[(y - 2) * stride + x * 4 + 3] : 0;
                            int dn = y + 2 < h ? buf[(y + 2) * stride + x * 4 + 3] : 0;
                            if (up < 25 || dn < 25) {
                                int i = y * stride + x * 4;
                                if (buf[i + 3] > 0) { buf[i] = buf[i + 1] = buf[i + 2] = buf[i + 3] = 0; barsRemoved++; }
                            }
                        }
                    }
                }
                // Strip outer 1..14px thin vertical border bars connected only by 1px horizontal whisker
                for (int x = 0; x < w; x++) {
                    if (x > 26 && x < w - 26) continue;
                    int colFill = 0;
                    for (int y = 0; y < h; y++) if (buf[y * stride + x * 4 + 3] > 20) colFill++;
                    if (colFill > h * 0.35) {
                        int innerX = x < w / 2 ? x + 6 : x - 6;
                        int innerFill = 0;
                        for (int y = 0; y < h; y++) if (buf[y * stride + innerX * 4 + 3] > 20) innerFill++;
                        if (innerFill < colFill * 0.35) {
                            for (int y = 0; y < h; y++) {
                                int i = y * stride + x * 4;
                                if (buf[i + 3] > 0) { buf[i] = buf[i + 1] = buf[i + 2] = buf[i + 3] = 0; barsRemoved++; }
                            }
                        }
                    }
                }
            }
        }

        // 3) Remove trapped bright-white background triangles inside dark characters (e.g. vegliante_interact, jump, run2)
        if (removeWhiteTrapped) {
            for (int y = 0; y < h; y++) {
                for (int x = 0; x < w; x++) {
                    int i = y * stride + x * 4;
                    byte b = buf[i], g = buf[i + 1], r = buf[i + 2], a = buf[i + 3];
                    if (a > 20 && r > 188 && g > 188 && b > 188 && Math.Abs(r - g) < 20 && Math.Abs(g - b) < 20) {
                        // Only remove neutral white patches inside dark-clad vegliante action frames (not bright eyes/magic orbs)
                        buf[i] = 0; buf[i + 1] = 0; buf[i + 2] = 0; buf[i + 3] = 0;
                        barsRemoved++;
                    }
                }
            }
        }

        // 4) Color decontamination / white-halo removal on semi-transparent silhouette edges
        if (defringe) {
            byte[] copy = (byte[])buf.Clone();
            for (int y = 0; y < h; y++) {
                for (int x = 0; x < w; x++) {
                    int i = y * stride + x * 4;
                    byte a = copy[i + 3];
                    if (a < 10 || a >= 238) continue;
                    byte b = copy[i], g = copy[i + 1], r = copy[i + 2];
                    int maxC = Math.Max(r, Math.Max(g, b)), minC = Math.Min(r, Math.Min(g, b));
                    float sat = maxC > 0 ? (maxC - minC) / (float)maxC : 0f;
                    // Only decontaminate light/neutral matte fringes (keep saturated cyan/gold/crimson magic glow intact!)
                    if (r < 125 && g < 125 && b < 125) continue;
                    if (sat > 0.35f) continue;

                    // Sample nearest opaque interior pixel colors
                    int sb = 0, sg = 0, sr = 0, cnt = 0;
                    for (int dy = -3; dy <= 3; dy++) {
                        int ny = y + dy; if (ny < 0 || ny >= h) continue;
                        for (int dx = -3; dx <= 3; dx++) {
                            int nx = x + dx; if (nx < 0 || nx >= w) continue;
                            int ni = ny * stride + nx * 4;
                            if (copy[ni + 3] >= 225) {
                                sb += copy[ni]; sg += copy[ni + 1]; sr += copy[ni + 2]; cnt++;
                            }
                        }
                    }
                    if (cnt > 0) {
                        float mb = sb / (float)cnt, mg = sg / (float)cnt, mr = sr / (float)cnt;
                        float mix = Math.Min(0.92f, 1.0f - (a / 255f) * 0.65f);
                        buf[i] = ClampB(b * (1f - mix) + mb * mix);
                        buf[i + 1] = ClampB(g * (1f - mix) + mg * mix);
                        buf[i + 2] = ClampB(r * (1f - mix) + mr * mix);
                        // Also tighten weak halo alpha slightly
                        if (a < 130 && r > 180 && g > 180 && b > 180) buf[i + 3] = ClampB(a * 0.55f);
                        haloFixed++;
                    }
                }
            }
        }
    }

    public static void CleanFile(string path, bool removeThinBars, bool removeWhiteTrapped, bool preserveFloatingShards, bool defringe, bool symPad, out int bars, out int halos) {
        using (Bitmap orig = (Bitmap)Image.FromFile(path)) {
            int w = orig.Width, h = orig.Height;
            Bitmap work = new Bitmap(w, h, PixelFormat.Format32bppArgb);
            using (Graphics g = Graphics.FromImage(work)) { g.Clear(Color.Transparent); g.CompositingMode = System.Drawing.Drawing2D.CompositingMode.SourceCopy; g.DrawImage(orig, 0, 0, w, h); }
            BitmapData bd = work.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
            byte[] buf = new byte[bd.Stride * h];
            Marshal.Copy(bd.Scan0, buf, 0, buf.Length);
            CleanBuffer(buf, w, h, bd.Stride, removeThinBars, removeWhiteTrapped, preserveFloatingShards, defringe, out bars, out halos);
            Marshal.Copy(buf, 0, bd.Scan0, buf.Length);
            work.UnlockBits(bd);

            Bitmap outBmp = work;
            if (symPad) {
                // Check if non-transparent pixels touch left/right/top edges -> add symmetric 4px horizontal padding so center anchor stays identical!
                BitmapData bd2 = work.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
                byte[] b2 = new byte[bd2.Stride * h];
                Marshal.Copy(bd2.Scan0, b2, 0, b2.Length);
                int st = bd2.Stride; work.UnlockBits(bd2);
                int tL = 0, tR = 0, tT = 0;
                for (int y = 0; y < h; y++) {
                    if (b2[y * st + 3] > 20) tL++;
                    if (b2[y * st + (w - 1) * 4 + 3] > 20) tR++;
                }
                for (int x = 0; x < w; x++) if (b2[x * 4 + 3] > 20) tT++;
                int px = (tL > 2 || tR > 2) ? 4 : 0;
                int py = (tT > 2) ? 4 : 0;
                if (px > 0 || py > 0) {
                    outBmp = new Bitmap(w + px * 2, h + py, PixelFormat.Format32bppArgb);
                    using (Graphics g = Graphics.FromImage(outBmp)) {
                        g.Clear(Color.Transparent);
                        g.DrawImage(work, px, py, w, h);
                    }
                    work.Dispose();
                }
            }
            string tmp = path + ".tmp";
            outBmp.Save(tmp, ImageFormat.Png);
            outBmp.Dispose();
        }
        File.Delete(path);
        File.Move(path + ".tmp", path);
    }

    public static void CleanSheetFrames(string sheetPath, int[][] frames, out int bars, out int halos) {
        bars = 0; halos = 0;
        using (Bitmap orig = (Bitmap)Image.FromFile(sheetPath)) {
            Bitmap sheet = new Bitmap(orig.Width, orig.Height, PixelFormat.Format32bppArgb);
            using (Graphics g = Graphics.FromImage(sheet)) { g.Clear(Color.Transparent); g.CompositingMode = System.Drawing.Drawing2D.CompositingMode.SourceCopy; g.DrawImage(orig, 0, 0, orig.Width, orig.Height); }
            using (Graphics g = Graphics.FromImage(sheet)) {
                g.CompositingMode = System.Drawing.Drawing2D.CompositingMode.SourceCopy;
                foreach (int[] f in frames) {
                    int fx = f[0], fy = f[1], fw = f[2], fh = f[3];
                    if (fx < 0 || fy < 0 || fw <= 2 || fh <= 2 || fx + fw > sheet.Width || fy + fh > sheet.Height) continue;
                    using (Bitmap cell = sheet.Clone(new Rectangle(fx, fy, fw, fh), PixelFormat.Format32bppArgb)) {
                        BitmapData bd = cell.LockBits(new Rectangle(0, 0, fw, fh), ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
                        byte[] buf = new byte[bd.Stride * fh];
                        Marshal.Copy(bd.Scan0, buf, 0, buf.Length);
                        int b, h2;
                        CleanBuffer(buf, fw, fh, bd.Stride, false, false, true, true, out b, out h2);
                        bars += b; halos += h2;
                        Marshal.Copy(buf, 0, bd.Scan0, buf.Length);
                        cell.UnlockBits(bd);
                        g.DrawImage(cell, fx, fy, fw, fh);
                    }
                }
            }
            string tmp = sheetPath + ".tmp";
            sheet.Save(tmp, ImageFormat.Png);
            sheet.Dispose();
        }
        File.Delete(sheetPath);
        File.Move(sheetPath + ".tmp", sheetPath);
    }
}
'@

$cp = New-Object System.CodeDom.Compiler.CompilerParameters
$cp.ReferencedAssemblies.Add('System.dll') | Out-Null
$cp.ReferencedAssemblies.Add('System.Drawing.dll') | Out-Null
Add-Type -TypeDefinition $code -CompilerParameters $cp

$live = 'd:\vhargoth\assets\sprites'
$totalBars = 0; $totalHalos = 0; $count = 0

# 1) Clean all 151 standalone PNGs (de-fringe halos, remove tut_boss stray grid bars, clean trapped white gaps on vegliante action frames, add symmetric edge padding)
$whiteGapFiles = @('vegliante_interact.png', 'vegliante_jump.png', 'vegliante_run2.png', 'vegliante_run4.png')
Get-ChildItem $live -File -Filter '*.png' | Sort-Object Name | ForEach-Object {
    $n = $_.Name
    $isTut = $n -like 'tut_boss_*'
    $isWhiteGap = $whiteGapFiles -contains $n
    $preserveShards = ($n -like 'item_*' -or $n -eq 'monumento_vincolo.png' -or $n -like 'vegliante_attack*')
    $b = 0; $hl = 0
    [SpriteCleaner]::CleanFile($_.FullName, $isTut, $isWhiteGap, $preserveShards, $true, ($n -like 'item_*' -or $n -like 'vegliante_front*'), [ref]$b, [ref]$hl)
    if ($b -gt 0 -or $hl -gt 400) { Write-Output ("CLEAN {0,-28} bars/gaps={1,-5} halos={2}" -f $n, $b, $hl) }
    $totalBars += $b; $totalHalos += $hl; $count++
}

# 2) Clean Rose Sheets (cavaliere, lupo, druido) — NEVER regina.png!
$roseJson = node -e "const fs=require('fs'),s=fs.readFileSync('d:/vhargoth/js/data/roseSprites.js','utf8'),w={};new Function('window',s)(w);const o={};for(const k of ['cavaliere','lupo','druido']){o[k]=[];for(const fs of Object.values(w.ROSE_SPRITES[k].anims))for(const f of fs)o[k].push([f[0],f[1],f[2],f[3]]);}console.log(JSON.stringify(o));"
$rm = $roseJson | ConvertFrom-Json
foreach ($k in @('cavaliere', 'lupo', 'druido')) {
    $arr = New-Object 'int[][]' $rm.$k.Count
    for ($i = 0; $i -lt $rm.$k.Count; $i++) { $f = $rm.$k[$i]; $arr[$i] = [int[]]@($f[0], $f[1], $f[2], $f[3]) }
    $b = 0; $hl = 0
    [SpriteCleaner]::CleanSheetFrames((Join-Path $live "rose\$k.png"), $arr, [ref]$b, [ref]$hl)
    Write-Output ("SHEET rose\{0}.png halos={1}" -f $k, $hl)
    $totalHalos += $hl
}
Write-Output "SPRITES_CLEANED files=$count totalBarsOrGaps=$totalBars totalHalosFixed=$totalHalos"
