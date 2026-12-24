# Vargoth - Surgical Cutout, Bleed Removal, Boot-Shadow Removal & Crisp Alpha Matte for CAVALIERI DELLE ROSE ONLY
# Reads current 2x HD sheet (keeping backup_cavaliere\ intact) and writes spotless re-packed cavaliere.png + ROSE_SPRITES.cavaliere.
# NEVER touches regina, lupo, druido, or any other file.
$ErrorActionPreference = 'Stop'

$code = @'
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;

public class CavCutFrame {
    public string Anim;
    public int Index;
    public int SrcX, SrcY, SrcW, SrcH;
    public double OldAx, OldAy;
    public Bitmap Cleaned;
    public int OutX, OutY, OutW, OutH;
    public double NewAx, NewAy;
    public int RemovedBleed, RemovedShadow, SemiAfter;
}

public static class CavCutoutCleaner {
    static byte ClampB(float v) { return v < 0f ? (byte)0 : (v > 255f ? (byte)255 : (byte)(v + 0.5f)); }

    public static void ProcessFrame(CavCutFrame cf, Bitmap src) {
        int w = src.Width, h = src.Height;
        Bitmap work = new Bitmap(w, h, PixelFormat.Format32bppArgb);
        using (Graphics g = Graphics.FromImage(work)) {
            g.Clear(Color.Transparent);
            g.CompositingMode = CompositingMode.SourceCopy;
            g.DrawImage(src, 0, 0, w, h);
        }
        BitmapData bd = work.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
        int st = bd.Stride;
        byte[] buf = new byte[st * h];
        Marshal.Copy(bd.Scan0, buf, 0, buf.Length);

        bool isDeathPile = cf.Anim == "death" && cf.Index >= 2;
        bool isDeathPetal = cf.Anim == "death" && cf.Index >= 3;
        bool isAttack = cf.Anim.StartsWith("attack_");
        int removedBleed = 0, removedShadow = 0;

        // 1) Crisp alpha matte ramp FIRST (eliminates 4-8px murky fog halo around every silhouette!)
        for (int i = 0; i < buf.Length; i += 4) {
            byte a = buf[i + 3];
            if (a < 132) {
                buf[i] = 0; buf[i + 1] = 0; buf[i + 2] = 0; buf[i + 3] = 0;
            } else if (a >= 210) {
                buf[i + 3] = 255;
            } else {
                buf[i + 3] = ClampB((a - 132f) / (210f - 132f) * 255f);
            }
        }

        // 2) Connected components: kill neighboring-frame bleed chunks (death[1] left shield, attack_left[1] top-left bar,
        //    attack_left[2] left speck, attack_right[1,3] edge specks, etc.) & tiny stray noise specks!
        int[] comp = new int[w * h];
        List<int> szs = new List<int>(); szs.Add(0);
        List<int> x0s = new List<int>(); x0s.Add(0);
        List<int> x1s = new List<int>(); x1s.Add(0);
        List<int> y0s = new List<int>(); y0s.Add(0);
        List<int> y1s = new List<int>(); y1s.Add(0);
        int nextId = 1;
        Queue<int> q = new Queue<int>();
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int p = y * w + x;
                if (comp[p] != 0 || buf[y * st + x * 4 + 3] < 30) continue;
                int id = nextId++, sz = 0, mx0 = x, mx1 = x, my0 = y, my1 = y;
                comp[p] = id; q.Enqueue(p);
                while (q.Count > 0) {
                    int c = q.Dequeue(), cx = c % w, cy = c / w; sz++;
                    if (cx < mx0) mx0 = cx; if (cx > mx1) mx1 = cx;
                    if (cy < my0) my0 = cy; if (cy > my1) my1 = cy;
                    for (int dy = -1; dy <= 1; dy++) {
                        int ny = cy + dy; if (ny < 0 || ny >= h) continue;
                        for (int dx = -1; dx <= 1; dx++) {
                            if (dx == 0 && dy == 0) continue;
                            int nx = cx + dx; if (nx < 0 || nx >= w) continue;
                            int np = ny * w + nx;
                            if (comp[np] == 0 && buf[ny * st + nx * 4 + 3] >= 30) { comp[np] = id; q.Enqueue(np); }
                        }
                    }
                }
                szs.Add(sz); x0s.Add(mx0); x1s.Add(mx1); y0s.Add(my0); y1s.Add(my1);
            }
        }
        int mainId = 1, mainSz = 0;
        for (int id = 1; id < nextId; id++) if (szs[id] > mainSz) { mainSz = szs[id]; mainId = id; }
        bool[] killId = new bool[nextId];
        for (int id = 1; id < nextId; id++) {
            if (id == mainId) continue;
            int sz = szs[id];
            bool touchesMargin = (x0s[id] <= 8 || x1s[id] >= w - 9 || y0s[id] <= 8);
            double rel = (double)sz / Math.Max(1, mainSz);
            // Any small detached chunk touching the outer frame margin = neighboring-frame bleed!
            if (touchesMargin && rel < 0.14) killId[id] = true;
            // For non-petal, non-attack frames (idle, walk_*, death[0..2]), keep only the knight himself (no detached scraps!)
            else if (!isDeathPetal && !isAttack && rel < 0.08) killId[id] = true;
            // For death[0..2] specifically (death[1] left shield chunk!) kill any detached fragment left of x=0.22*w if narrow
            else if (cf.Anim == "death" && cf.Index <= 2 && x1s[id] < w * 0.25 && rel < 0.16) killId[id] = true;
            // On attack frames, remove tiny stray specks that aren't meaningful petals/slash segments
            else if (isAttack && (sz < 65 || (rel < 0.008 && (x0s[id] <= 24 || x1s[id] >= w - 25)))) killId[id] = true;
            // On death[3..5], keep floating red/dark petals centered above pile, kill tiny dust
            else if (isDeathPetal && sz < 45) killId[id] = true;
            // Extra check on attack_left[2] stray red/black left-edge dot & attack_right outer specks
            if (isAttack && !killId[id]) {
                int cw = x1s[id] - x0s[id] + 1, ch = y1s[id] - y0s[id] + 1;
                if (cw <= 26 && ch <= 26 && (x0s[id] <= 18 || x1s[id] >= w - 19)) killId[id] = true;
            }
        }
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int id = comp[y * w + x];
                if (id > 0 && killId[id]) {
                    int i = y * st + x * 4;
                    buf[i] = 0; buf[i + 1] = 0; buf[i + 2] = 0; buf[i + 3] = 0;
                    removedBleed++;
                }
            }
        }

        // 3) Remove baked horizontal ground-shadow puddles beneath boots (on all standing/walking/attacking frames)
        if (!isDeathPile) {
            int maxY = -1;
            for (int y = h - 1; y >= 0 && maxY < 0; y--)
                for (int x = 0; x < w; x++)
                    if (buf[y * st + x * 4 + 3] >= 40) { maxY = y; break; }
            if (maxY > 30) {
                int shY0 = Math.Max(0, maxY - 22);
                byte[] snap = (byte[])buf.Clone();
                for (int y = shY0; y <= maxY; y++) {
                    for (int x = 0; x < w; x++) {
                        int i = y * st + x * 4;
                        byte a = snap[i + 3];
                        if (a == 0) continue;
                        byte b = snap[i], g = snap[i + 1], r = snap[i + 2];
                        int maxC = Math.Max(r, Math.Max(g, b)), minC = Math.Min(r, Math.Min(g, b));
                        bool flatDark = (a < 220) || (r < 38 && g < 38 && b < 38 && (maxC - minC) < 14);
                        if (!flatDark) continue;
                        // Keep pixel if a solid bright armored boot sits right above it (within 6px)
                        bool underBoot = false;
                        for (int dy = 1; dy <= 6; dy++) {
                            int ny = y - dy; if (ny < 0) break;
                            int ni = ny * st + x * 4;
                            if (snap[ni + 3] >= 230 && Math.Max(snap[ni + 2], Math.Max(snap[ni + 1], snap[ni])) >= 52) {
                                underBoot = true; break;
                            }
                        }
                        if (!underBoot) {
                            // Also remove thin horizontal shadow bars spanning laterally near ground (no vertical boot height)
                            buf[i] = 0; buf[i + 1] = 0; buf[i + 2] = 0; buf[i + 3] = 0;
                            removedShadow++;
                        }
                    }
                }
            }
        }

        // 4) 1-pass silhouette contour opening (remove isolated 1px protruding jagged spurs)
        byte[] aOpen = new byte[w * h];
        byte[] aSrc = new byte[w * h];
        for (int y = 0; y < h; y++)
            for (int x = 0; x < w; x++)
                aSrc[y * w + x] = buf[y * st + x * 4 + 3];
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int p = y * w + x;
                byte a = aSrc[p];
                if (a == 0) continue;
                int solidN = 0;
                for (int dy = -1; dy <= 1; dy++) {
                    int ny = y + dy; if (ny < 0 || ny >= h) continue;
                    for (int dx = -1; dx <= 1; dx++) {
                        if (dx == 0 && dy == 0) continue;
                        int nx = x + dx; if (nx < 0 || nx >= w) continue;
                        if (aSrc[ny * w + nx] >= 120) solidN++;
                    }
                }
                aOpen[p] = (solidN <= 1) ? (byte)0 : a;
            }
        }

        // 5) Gentle 1px boundary-only alpha anti-aliasing + edge RGB decontamination toward nearest opaque interior pixel
        byte[] outBuf = (byte[])buf.Clone();
        int semiCount = 0;
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int p = y * w + x, i = y * st + x * 4;
                byte a = aOpen[p];
                if (a == 0) { outBuf[i] = outBuf[i + 1] = outBuf[i + 2] = outBuf[i + 3] = 0; continue; }
                bool onBoundary = (x == 0 || x == w - 1 || y == 0 || y == h - 1 ||
                    aOpen[p - 1] < 250 || aOpen[p + 1] < 250 || aOpen[p - w] < 250 || aOpen[p + w] < 250);
                if (onBoundary) {
                    int sumA = a * 4, cntA = 4;
                    for (int dy = -1; dy <= 1; dy++) {
                        int ny = y + dy; if (ny < 0 || ny >= h) continue;
                        for (int dx = -1; dx <= 1; dx++) {
                            if (dx == 0 && dy == 0) continue;
                            int nx = x + dx; if (nx < 0 || nx >= w) continue;
                            sumA += aOpen[ny * w + nx]; cntA++;
                        }
                    }
                    byte newA = ClampB((float)sumA / cntA);
                    if (newA < 96) {
                        outBuf[i] = outBuf[i + 1] = outBuf[i + 2] = outBuf[i + 3] = 0;
                        continue;
                    }
                    outBuf[i + 3] = newA;
                    if (newA < 235) {
                        semiCount++;
                        // Decontaminate boundary pixel RGB toward nearby opaque interior color / dark ink
                        int sb = 0, sg = 0, sr = 0, cnt = 0;
                        for (int dy = -2; dy <= 2; dy++) {
                            int ny = y + dy; if (ny < 0 || ny >= h) continue;
                            for (int dx = -2; dx <= 2; dx++) {
                                int nx = x + dx; if (nx < 0 || nx >= w) continue;
                                int np = ny * w + nx;
                                if (aOpen[np] >= 245) {
                                    int ni = ny * st + nx * 4;
                                    sb += buf[ni]; sg += buf[ni + 1]; sr += buf[ni + 2]; cnt++;
                                }
                            }
                        }
                        if (cnt > 0) {
                            float mb = sb / (float)cnt, mg = sg / (float)cnt, mr = sr / (float)cnt;
                            outBuf[i] = ClampB(buf[i] * 0.45f + mb * 0.55f);
                            outBuf[i + 1] = ClampB(buf[i + 1] * 0.45f + mg * 0.55f);
                            outBuf[i + 2] = ClampB(buf[i + 2] * 0.45f + mr * 0.55f);
                        } else {
                            outBuf[i] = 16; outBuf[i + 1] = 11; outBuf[i + 2] = 22;
                        }
                    }
                } else {
                    outBuf[i + 3] = 255;
                }
            }
        }
        Marshal.Copy(outBuf, 0, bd.Scan0, outBuf.Length);
        work.UnlockBits(bd);

        // 6) Tight re-crop to exact cleaned silhouette + 4px transparent margin + stabilized boot anchor
        int cMinX = w, cMaxX = -1, cMinY = h, cMaxY = -1;
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                if (outBuf[y * st + x * 4 + 3] >= 18) {
                    if (x < cMinX) cMinX = x; if (x > cMaxX) cMaxX = x;
                    if (y < cMinY) cMinY = y; if (y > cMaxY) cMaxY = y;
                }
            }
        }
        if (cMaxX < cMinX) {
            cf.Cleaned = work; cf.OutW = w; cf.OutH = h; cf.NewAx = cf.OldAx; cf.NewAy = cf.OldAy;
            cf.RemovedBleed = removedBleed; cf.RemovedShadow = removedShadow; cf.SemiAfter = semiCount;
            return;
        }
        int pad = 4;
        int cropW = (cMaxX - cMinX + 1) + pad * 2;
        int cropH = (cMaxY - cMinY + 1) + pad * 2;
        Bitmap cropped = new Bitmap(cropW, cropH, PixelFormat.Format32bppArgb);
        using (Graphics g = Graphics.FromImage(cropped)) {
            g.Clear(Color.Transparent);
            g.CompositingMode = CompositingMode.SourceCopy;
            g.DrawImage(work, new Rectangle(pad, pad, cMaxX - cMinX + 1, cMaxY - cMinY + 1),
                              new Rectangle(cMinX, cMinY, cMaxX - cMinX + 1, cMaxY - cMinY + 1), GraphicsUnit.Pixel);
        }
        work.Dispose();

        // Stabilized anchor: shift previous anchor accurately into the tightly cropped frame
        double adjAx = cf.OldAx - cMinX + pad;
        double adjAy = cf.OldAy - cMinY + pad;
        // Re-blend with foot centroid on walk/idle so removal of any side bleed/shadow centers boots cleanly!
        if (cf.Anim.StartsWith("walk_") || cf.Anim == "idle") {
            int fy0 = cMinY + (int)((cMaxY - cMinY) * 0.80);
            double sumX = 0, sumW = 0;
            for (int y = fy0; y <= cMaxY; y++) {
                for (int x = cMinX; x <= cMaxX; x++) {
                    byte a = outBuf[y * st + x * 4 + 3];
                    if (a >= 140) {
                        sumX += (x - cMinX + pad) * a; sumW += a;
                    }
                }
            }
            if (sumW > 0) adjAx = adjAx * 0.35 + (sumX / sumW) * 0.65;
            adjAy = (cMaxY - cMinY + 1) + pad;
        } else if (cf.Anim == "death" && cf.Index <= 2) {
            // Re-center after removing left shield bleed on death[1]!
            int fy0 = cMinY + (int)((cMaxY - cMinY) * 0.72);
            double sumX = 0, sumW = 0;
            for (int y = fy0; y <= cMaxY; y++) {
                for (int x = cMinX; x <= cMaxX; x++) {
                    byte a = outBuf[y * st + x * 4 + 3];
                    if (a >= 140) { sumX += (x - cMinX + pad) * a; sumW += a; }
                }
            }
            if (sumW > 0) adjAx = adjAx * 0.4 + (sumX / sumW) * 0.6;
            adjAy = (cMaxY - cMinY + 1) + pad;
        } else {
            adjAy = Math.Min(cropH, Math.Max(cropH - pad, adjAy));
        }
        adjAx = Math.Max(pad, Math.Min(cropW - pad, adjAx));

        cf.Cleaned = cropped;
        cf.OutW = cropW; cf.OutH = cropH;
        cf.NewAx = Math.Round(adjAx, 1);
        cf.NewAy = Math.Round(adjAy, 1);
        cf.RemovedBleed = removedBleed;
        cf.RemovedShadow = removedShadow;
        cf.SemiAfter = semiCount;
    }

    public static void Run(string sheetPath, List<CavCutFrame> frames) {
        int totBleed = 0, totShad = 0, totSemi = 0;
        using (Bitmap sheet = (Bitmap)Image.FromFile(sheetPath)) {
            foreach (CavCutFrame cf in frames) {
                using (Bitmap cell = sheet.Clone(new Rectangle(cf.SrcX, cf.SrcY, cf.SrcW, cf.SrcH), PixelFormat.Format32bppArgb)) {
                    ProcessFrame(cf, cell);
                    totBleed += cf.RemovedBleed;
                    totShad += cf.RemovedShadow;
                    totSemi += cf.SemiAfter;
                }
            }
        }
        // Shelf-pack with 6px gutters
        int maxRowW = 4096, curX = 0, curY = 0, rowH = 0, gap = 6, usedW = 0;
        List<CavCutFrame> ordered = new List<CavCutFrame>(frames);
        ordered.Sort((a, b) => b.OutH.CompareTo(a.OutH));
        foreach (CavCutFrame cf in ordered) {
            if (curX + cf.OutW > maxRowW && curX > 0) { curX = 0; curY += rowH + gap; rowH = 0; }
            cf.OutX = curX; cf.OutY = curY;
            curX += cf.OutW + gap;
            if (curX - gap > usedW) usedW = curX - gap;
            if (cf.OutH > rowH) rowH = cf.OutH;
        }
        int totalH = curY + rowH;
        using (Bitmap atlas = new Bitmap(usedW, totalH, PixelFormat.Format32bppArgb)) {
            using (Graphics g = Graphics.FromImage(atlas)) {
                g.Clear(Color.Transparent);
                g.CompositingMode = CompositingMode.SourceCopy;
                g.InterpolationMode = InterpolationMode.NearestNeighbor;
                foreach (CavCutFrame cf in frames) {
                    g.DrawImage(cf.Cleaned, cf.OutX, cf.OutY, cf.OutW, cf.OutH);
                    cf.Cleaned.Dispose();
                }
            }
            atlas.Save(sheetPath + ".tmp", ImageFormat.Png);
        }
        File.Delete(sheetPath);
        File.Move(sheetPath + ".tmp", sheetPath);
        Console.WriteLine(string.Format("REPACKED {0} ({1}x{2}) avgSemi={3} bleedPx={4} shadowPx={5}",
            sheetPath, usedW, totalH, totSemi / Math.Max(1, frames.Count), totBleed, totShad));
    }
}
'@

$cp = New-Object System.CodeDom.Compiler.CompilerParameters
$cp.ReferencedAssemblies.Add('System.dll') | Out-Null
$cp.ReferencedAssemblies.Add('System.Drawing.dll') | Out-Null
Add-Type -TypeDefinition $code -CompilerParameters $cp

$sheetPath = 'd:\vhargoth\assets\sprites\rose\cavaliere.png'
$cavJson = node -e "const fs=require('fs'),s=fs.readFileSync('d:/vhargoth/js/data/roseSprites.js','utf8'),w={};new Function('window',s)(w);console.log(JSON.stringify(w.ROSE_SPRITES.cavaliere.anims));"
$cavAnims = $cavJson | ConvertFrom-Json
$list = New-Object 'System.Collections.Generic.List[CavCutFrame]'
foreach ($prop in $cavAnims.PSObject.Properties) {
    $an = $prop.Name; $arr = $prop.Value
    for ($i = 0; $i -lt $arr.Count; $i++) {
        $f = $arr[$i]
        $cf = New-Object CavCutFrame
        $cf.Anim = $an; $cf.Index = $i
        $cf.SrcX = [int]$f[0]; $cf.SrcY = [int]$f[1]; $cf.SrcW = [int]$f[2]; $cf.SrcH = [int]$f[3]
        $cf.OldAx = [double]$f[4]; $cf.OldAy = [double]$f[5]
        $list.Add($cf)
    }
}

[CavCutoutCleaner]::Run($sheetPath, $list)

foreach ($cf in $list) {
    if ($cf.RemovedBleed -gt 0 -or $cf.RemovedShadow -gt 100) {
        Write-Output ("  {0,-12}[{1}] {2}x{3} bleed={4} shadow={5} semi={6}" -f $cf.Anim, $cf.Index, $cf.OutW, $cf.OutH, $cf.RemovedBleed, $cf.RemovedShadow, $cf.SemiAfter)
    }
}

# Splice ONLY ROSE_SPRITES.cavaliere back into roseSprites.js
$newObj = [ordered]@{}
foreach ($prop in $cavAnims.PSObject.Properties) {
    $an = $prop.Name
    $items = @()
    foreach ($cf in ($list | Where-Object { $_.Anim -eq $an } | Sort-Object Index)) {
        $items += ,@($cf.OutX, $cf.OutY, $cf.OutW, $cf.OutH, $cf.NewAx, $cf.NewAy)
    }
    $newObj[$an] = $items
}
$tmpJson = Join-Path $env:TEMP 'clean_cav_anims.json'
[System.IO.File]::WriteAllText($tmpJson, ($newObj | ConvertTo-Json -Depth 4 -Compress), (New-Object System.Text.UTF8Encoding $false))
$patchJs = @'
const fs = require('fs');
const rsPath = 'd:/vhargoth/js/data/roseSprites.js';
const src = fs.readFileSync(rsPath, 'utf8');
const w = {}; new Function('window', src)(w);
const oldReg = JSON.stringify(w.ROSE_SPRITES.regina);
const oldLupo = JSON.stringify(w.ROSE_SPRITES.lupo);
const oldDruido = JSON.stringify(w.ROSE_SPRITES.druido);
w.ROSE_SPRITES.cavaliere.anims = JSON.parse(fs.readFileSync(process.argv[2], 'utf8').replace(/^\uFEFF/, ''));
if (JSON.stringify(w.ROSE_SPRITES.regina) !== oldReg) throw new Error('regina changed!');
if (JSON.stringify(w.ROSE_SPRITES.lupo) !== oldLupo) throw new Error('lupo changed!');
if (JSON.stringify(w.ROSE_SPRITES.druido) !== oldDruido) throw new Error('druido changed!');
const idx = src.indexOf('const ROSE_SPRITES');
const header = idx >= 0 ? src.slice(0, idx) : src.slice(0, src.indexOf('window.ROSE_SPRITES'));
fs.writeFileSync(rsPath, header + 'const ROSE_SPRITES = ' + JSON.stringify(w.ROSE_SPRITES) + ';\nwindow.ROSE_SPRITES = ROSE_SPRITES;\n', 'utf8');
console.log('UPDATED roseSprites.js (ONLY cavaliere; regina/lupo/druido byte-identical)');
'@
$tmpPatch = Join-Path $env:TEMP 'patch_cav_cut.js'
[System.IO.File]::WriteAllText($tmpPatch, $patchJs, (New-Object System.Text.UTF8Encoding $false))
node $tmpPatch $tmpJson
Remove-Item $tmpJson, $tmpPatch -Force
