# Remaster globale deterministico di TUTTO il bestiario di Vargoth (backup automatico in scratch/backup_bestiary/).
# - Mantiene 100% di nomi file, underscore, proporzioni, ancore e compatibilità rendering.
# - Pulizia componenti isolati/residui grigi, upscaling Catmull-Rom 2x/3x, smoothing bilaterale che preserva i bordi,
#   micro-contrasto dark-fantasy e rim-lighting coerente col bioma + contorno fine anti-aliased.
param(
    [string]$SpritesDir = 'd:\vhargoth\assets\sprites',
    [string]$RoseSpritesJs = 'd:\vhargoth\js\data\roseSprites.js',
    [string]$BackupDir = 'C:\Users\armil\.gemini\antigravity\brain\d0f50c7c-9be3-4f99-88ff-8aff038cf09e\scratch\backup_bestiary',
    [string]$CheckOut = 'C:\Users\armil\.gemini\antigravity\brain\d0f50c7c-9be3-4f99-88ff-8aff038cf09e\scratch\bestiary_hd_check.png'
)

$ErrorActionPreference = 'Stop'
New-Item -ItemType Directory -Force -Path "$BackupDir\rose" | Out-Null

$cs = @'
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

public class BestiaryRemaster {
    // Rimuove piccoli blob disconnessi di rumore (es. barre nere/grigie isolate vicino a folletti e druida)
    static void RemoveTinyBlobs(byte[] buf, int W, int H, int stride, int minSize) {
        int[] comp = new int[W * H];
        var sizes = new List<int> { 0 };
        int[] qx = new int[W * H];
        int[] qy = new int[W * H];
        int cid = 0;
        for (int y = 0; y < H; y++) {
            for (int x = 0; x < W; x++) {
                int idx = y * W + x;
                if (comp[idx] != 0 || buf[y * stride + x * 4 + 3] <= 24) continue;
                cid++;
                int h = 0, t = 0;
                comp[idx] = cid; qx[t] = x; qy[t] = y; t++;
                int cnt = 0;
                while (h < t) {
                    int cx = qx[h], cy = qy[h]; h++; cnt++;
                    for (int oy = -1; oy <= 1; oy++) {
                        int ny = cy + oy; if (ny < 0 || ny >= H) continue;
                        for (int ox = -1; ox <= 1; ox++) {
                            int nx = cx + ox; if (nx < 0 || nx >= W) continue;
                            int ni = ny * W + nx;
                            if (comp[ni] == 0 && buf[ny * stride + nx * 4 + 3] > 24) {
                                comp[ni] = cid; qx[t] = nx; qy[t] = ny; t++;
                            }
                        }
                    }
                }
                sizes.Add(cnt);
            }
        }
        int maxSz = 0;
        for (int i = 1; i <= cid; i++) if (sizes[i] > maxSz) maxSz = sizes[i];
        int keepThresh = Math.Min(minSize, Math.Max(4, maxSz / 30));
        for (int y = 0; y < H; y++) {
            for (int x = 0; x < W; x++) {
                int c = comp[y * W + x];
                if (c != 0 && sizes[c] < keepThresh) {
                    int o = y * stride + x * 4;
                    buf[o] = buf[o + 1] = buf[o + 2] = buf[o + 3] = 0;
                }
            }
        }
    }

    // Rimuove pixel di bordo chiaramente sbiancati/grigi (residui ritaglio JPG/bianco su sprite scuri)
    static void CleanHaloPixels(byte[] buf, int W, int H, int stride, bool aggressiveWhite) {
        byte[] outA = new byte[W * H];
        for (int y = 0; y < H; y++)
            for (int x = 0; x < W; x++)
                outA[y * W + x] = buf[y * stride + x * 4 + 3];

        for (int y = 0; y < H; y++) {
            for (int x = 0; x < W; x++) {
                int o = y * stride + x * 4;
                byte a = buf[o + 3];
                if (a < 18) { outA[y * W + x] = 0; continue; }
                bool touchesBg = false;
                for (int oy = -1; oy <= 1 && !touchesBg; oy++) {
                    int ny = y + oy; if (ny < 0 || ny >= H) { touchesBg = true; break; }
                    for (int ox = -1; ox <= 1; ox++) {
                        int nx = x + ox; if (nx < 0 || nx >= W) { touchesBg = true; break; }
                        if (buf[ny * stride + nx * 4 + 3] < 40) { touchesBg = true; break; }
                    }
                }
                if (touchesBg && aggressiveWhite) {
                    int b = buf[o], g = buf[o + 1], r = buf[o + 2];
                    int lum = (r * 3 + g * 6 + b) / 10;
                    int sat = Math.Max(r, Math.Max(g, b)) - Math.Min(r, Math.Min(g, b));
                    if (lum > 185 && sat < 28) outA[y * W + x] = 0;
                    else if (lum > 150 && sat < 24 && a < 210) outA[y * W + x] = (byte)(a * 0.35);
                }
            }
        }
        for (int y = 0; y < H; y++)
            for (int x = 0; x < W; x++)
                buf[y * stride + x * 4 + 3] = outA[y * W + x];
    }

    // Upscaling pittorico + bilateral edge-preserving smoothing + micro-contrasto + saturazione gotica + rim-light opzionale
    public static Bitmap EnhanceBitmap(Bitmap src, double scale, int smoothPasses, double sharpenAmt, double satBoost, double contrastBoost, Color rimColor, double rimStrength, int cleanBlobsMin, bool cleanWhiteHalo) {
        int sw = src.Width, sh = src.Height;
        // Copia in buffer pulito per pulizia pre-upscale
        var pre = new Bitmap(sw, sh, PixelFormat.Format32bppArgb);
        using (var gp = Graphics.FromImage(pre)) { gp.Clear(Color.Transparent); gp.DrawImage(src, 0, 0, sw, sh); }
        var pbd = pre.LockBits(new Rectangle(0, 0, sw, sh), ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
        byte[] pbuf = new byte[pbd.Stride * sh];
        Marshal.Copy(pbd.Scan0, pbuf, 0, pbuf.Length);
        if (cleanWhiteHalo) CleanHaloPixels(pbuf, sw, sh, pbd.Stride, true);
        if (cleanBlobsMin > 0) RemoveTinyBlobs(pbuf, sw, sh, pbd.Stride, cleanBlobsMin);
        Marshal.Copy(pbuf, 0, pbd.Scan0, pbuf.Length);
        pre.UnlockBits(pbd);

        int dw = Math.Max(1, (int)Math.Round(sw * scale));
        int dh = Math.Max(1, (int)Math.Round(sh * scale));
        var dst = new Bitmap(dw, dh, PixelFormat.Format32bppArgb);
        using (var gd = Graphics.FromImage(dst)) {
            gd.Clear(Color.Transparent);
            gd.InterpolationMode = InterpolationMode.HighQualityBicubic;
            gd.SmoothingMode = SmoothingMode.HighQuality;
            gd.PixelOffsetMode = PixelOffsetMode.HighQuality;
            gd.CompositingQuality = CompositingQuality.HighQuality;
            gd.DrawImage(pre, new Rectangle(0, 0, dw, dh), new Rectangle(0, 0, sw, sh), GraphicsUnit.Pixel);
        }
        pre.Dispose();

        var bd = dst.LockBits(new Rectangle(0, 0, dw, dh), ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
        int stride = bd.Stride;
        byte[] buf = new byte[stride * dh];
        byte[] tmp = new byte[stride * dh];
        Marshal.Copy(bd.Scan0, buf, 0, buf.Length);

        // Passate di smoothing bilaterale veloce (3x3 edge-preserving: toglie i blocchi senza sfocare i contorni!)
        for (int pass = 0; pass < smoothPasses; pass++) {
            Array.Copy(buf, tmp, buf.Length);
            for (int y = 1; y < dh - 1; y++) {
                for (int x = 1; x < dw - 1; x++) {
                    int o = y * stride + x * 4;
                    byte ca = tmp[o + 3];
                    if (ca < 24) continue;
                    int cb = tmp[o], cg = tmp[o + 1], cr = tmp[o + 2];
                    double sb = cb * 2.0, sg = cg * 2.0, sr = cr * 2.0, swt = 2.0;
                    for (int oy = -1; oy <= 1; oy++) {
                        int nr = (y + oy) * stride;
                        for (int ox = -1; ox <= 1; ox++) {
                            if (ox == 0 && oy == 0) continue;
                            int no = nr + (x + ox) * 4;
                            if (tmp[no + 3] < 80) continue;
                            int db = tmp[no] - cb, dg = tmp[no + 1] - cg, dr = tmp[no + 2] - cr;
                            int d2 = db * db + dg * dg + dr * dr;
                            if (d2 > 1400) continue; // preserva bordi reali!
                            double w = (ox == 0 || oy == 0 ? 1.0 : 0.7) * Math.Exp(-d2 / 520.0);
                            sb += tmp[no] * w; sg += tmp[no + 1] * w; sr += tmp[no + 2] * w; swt += w;
                        }
                    }
                    buf[o + 0] = (byte)Math.Max(0, Math.Min(255, (int)Math.Round(sb / swt)));
                    buf[o + 1] = (byte)Math.Max(0, Math.Min(255, (int)Math.Round(sg / swt)));
                    buf[o + 2] = (byte)Math.Max(0, Math.Min(255, (int)Math.Round(sr / swt)));
                }
            }
        }

        // Micro-contrasto selettivo, saturazione dark-fantasy, alpha pulita anti-aliased e sottile rim-lighting direzionale
        Array.Copy(buf, tmp, buf.Length);
        for (int y = 0; y < dh; y++) {
            for (int x = 0; x < dw; x++) {
                int o = y * stride + x * 4;
                byte a = tmp[o + 3];
                if (a < 22) { buf[o] = buf[o + 1] = buf[o + 2] = buf[o + 3] = 0; continue; }
                double b = tmp[o], g = tmp[o + 1], r = tmp[o + 2];

                // Unsharp mask dolce solo su pixel interni opachi
                if (sharpenAmt > 0 && x > 0 && x < dw - 1 && y > 0 && y < dh - 1 && a > 120) {
                    int up = (y - 1) * stride + x * 4, dn = (y + 1) * stride + x * 4;
                    int lt = o - 4, rt = o + 4;
                    if (tmp[up + 3] > 90 && tmp[dn + 3] > 90 && tmp[lt + 3] > 90 && tmp[rt + 3] > 90) {
                        double ab = (tmp[up] + tmp[dn] + tmp[lt] + tmp[rt]) * 0.25;
                        double ag = (tmp[up + 1] + tmp[dn + 1] + tmp[lt + 1] + tmp[rt + 1]) * 0.25;
                        double ar = (tmp[up + 2] + tmp[dn + 2] + tmp[lt + 2] + tmp[rt + 2]) * 0.25;
                        b += (b - ab) * sharpenAmt;
                        g += (g - ag) * sharpenAmt;
                        r += (r - ar) * sharpenAmt;
                    }
                }

                // Contrasto S-curve leggero + saturazione
                if (contrastBoost != 1.0) {
                    b = (b - 120.0) * contrastBoost + 120.0;
                    g = (g - 120.0) * contrastBoost + 120.0;
                    r = (r - 120.0) * contrastBoost + 120.0;
                }
                if (satBoost != 1.0) {
                    double lum = r * 0.299 + g * 0.587 + b * 0.114;
                    r = lum + (r - lum) * satBoost;
                    g = lum + (g - lum) * satBoost;
                    b = lum + (b - lum) * satBoost;
                }

                // Sottile luce di bordo superiore/laterale (da un tocco pittorico gotico uniforme!)
                if (rimStrength > 0 && x > 0 && x < dw - 1 && y > 0 && y < dh - 1 && a > 150) {
                    bool topEdge = (tmp[(y - 1) * stride + x * 4 + 3] < 80);
                    bool sideEdge = (tmp[o - 4 + 3] < 80 || tmp[o + 4 + 3] < 80);
                    if (topEdge || sideEdge) {
                        double k = topEdge ? rimStrength : rimStrength * 0.48;
                        r = r * (1.0 - k) + rimColor.R * k;
                        g = g * (1.0 - k) + rimColor.G * k;
                        b = b * (1.0 - k) + rimColor.B * k;
                    }
                }

                buf[o + 0] = (byte)Math.Max(0, Math.Min(255, (int)Math.Round(b)));
                buf[o + 1] = (byte)Math.Max(0, Math.Min(255, (int)Math.Round(g)));
                buf[o + 2] = (byte)Math.Max(0, Math.Min(255, (int)Math.Round(r)));
                // Pulisci alpha morbida: preserva AA senza sporco residuo
                buf[o + 3] = a > 224 ? (byte)255 : a;
            }
        }
        Marshal.Copy(buf, 0, bd.Scan0, buf.Length);
        dst.UnlockBits(bd);
        return dst;
    }

    public static void ProcessFile(string srcPath, string dstPath, double scale, int smoothPasses, double sharpenAmt, double satBoost, double contrastBoost, int rimR, int rimG, int rimB, double rimStrength, int cleanBlobsMin, bool cleanWhiteHalo) {
        using (var raw = new Bitmap(srcPath))
        using (var outBmp = EnhanceBitmap(raw, scale, smoothPasses, sharpenAmt, satBoost, contrastBoost, Color.FromArgb(rimR, rimG, rimB), rimStrength, cleanBlobsMin, cleanWhiteHalo)) {
            outBmp.Save(dstPath, ImageFormat.Png);
        }
    }

    // Remaster frame-by-frame di uno sprite sheet (aggiorna coordinate e ancore per druido e lupo 3x HD!)
    public static string ProcessSheet(string srcPath, string dstPath, string animJsonStr, double scale, int smoothPasses, double sharpenAmt, double satBoost, double contrastBoost, int rimR, int rimG, int rimB, double rimStrength) {
        // Parse semplice via JavaScriptSerializer non garantito; usiamo int[] passati direttamente da PowerShell nell'overload sotto.
        return "";
    }

    public static Bitmap[] ProcessFrames(string srcPath, int[][] rects, double scale, int smoothPasses, double sharpenAmt, double satBoost, double contrastBoost, int rimR, int rimG, int rimB, double rimStrength, bool cleanWhiteHalo) {
        var rim = Color.FromArgb(rimR, rimG, rimB);
        using (var sheet = new Bitmap(srcPath)) {
            var outs = new Bitmap[rects.Length];
            for (int i = 0; i < rects.Length; i++) {
                int x = rects[i][0], y = rects[i][1], w = rects[i][2], h = rects[i][3];
                using (var frame = new Bitmap(w, h, PixelFormat.Format32bppArgb)) {
                    using (var gf = Graphics.FromImage(frame)) {
                        gf.Clear(Color.Transparent);
                        gf.DrawImage(sheet, new Rectangle(0, 0, w, h), new Rectangle(x, y, w, h), GraphicsUnit.Pixel);
                    }
                    outs[i] = EnhanceBitmap(frame, scale, smoothPasses, sharpenAmt, satBoost, contrastBoost, rim, rimStrength, 10, cleanWhiteHalo);
                }
            }
            return outs;
        }
    }

    public static string PackFrames(Bitmap[] bmps, int[][] origRects, double[] origAx, double[] origAy, double scale, string dstPath, int maxW) {
        int pad = 6, cx = 0, cy = 0, rowH = 0, usedW = 0;
        var pos = new int[bmps.Length][];
        for (int i = 0; i < bmps.Length; i++) {
            int w = bmps[i].Width, h = bmps[i].Height;
            if (cx > 0 && cx + w > maxW) { cx = 0; cy += rowH + pad; rowH = 0; }
            pos[i] = new int[] { cx, cy, w, h };
            cx += w + pad;
            if (cx - pad > usedW) usedW = cx - pad;
            if (h > rowH) rowH = h;
        }
        int totalH = cy + rowH;
        using (var atlas = new Bitmap(usedW, totalH, PixelFormat.Format32bppArgb))
        using (var g = Graphics.FromImage(atlas)) {
            g.Clear(Color.Transparent);
            g.InterpolationMode = InterpolationMode.NearestNeighbor;
            for (int i = 0; i < bmps.Length; i++) {
                g.DrawImage(bmps[i], pos[i][0], pos[i][1], pos[i][2], pos[i][3]);
                bmps[i].Dispose();
            }
            atlas.Save(dstPath, ImageFormat.Png);
        }
        var sb = new System.Text.StringBuilder();
        sb.Append("[");
        for (int i = 0; i < pos.Length; i++) {
            if (i > 0) sb.Append(",");
            double nax = Math.Round(origAx[i] * scale, 1);
            double nay = Math.Round(origAy[i] * scale, 1);
            if (nay > pos[i][3]) nay = pos[i][3];
            sb.AppendFormat(System.Globalization.CultureInfo.InvariantCulture, "[{0},{1},{2},{3},{4},{5}]", pos[i][0], pos[i][1], pos[i][2], pos[i][3], nax, nay);
        }
        sb.Append("]|ATLAS=").Append(usedW).Append("x").Append(totalH);
        return sb.ToString();
    }

    public static void BuildCheckGrid(string outPath, string[] labels, string[] paths, int[][] crops) {
        int cols = 5, rows = (labels.Length + cols - 1) / cols;
        int cw = 260, ch = 260;
        using (var bmp = new Bitmap(cols * cw, rows * ch, PixelFormat.Format32bppArgb))
        using (var g = Graphics.FromImage(bmp)) {
            g.Clear(Color.FromArgb(255, 20, 15, 24));
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            using (var pen = new Pen(Color.FromArgb(55, 231, 201, 130), 1f))
            using (var fnt = new Font("Consolas", 11, FontStyle.Bold)) {
                for (int i = 0; i < labels.Length; i++) {
                    int col = i % cols, row = i / cols;
                    int x0 = col * cw, y0 = row * ch;
                    g.DrawRectangle(pen, x0 + 4, y0 + 4, cw - 8, ch - 8);
                    using (var im = new Bitmap(paths[i])) {
                        Rectangle sr = (crops[i] != null && crops[i].Length == 4)
                            ? new Rectangle(crops[i][0], crops[i][1], crops[i][2], crops[i][3])
                            : new Rectangle(0, 0, im.Width, im.Height);
                        float s = Math.Min((cw - 36f) / Math.Max(1, sr.Width), (ch - 56f) / Math.Max(1, sr.Height));
                        int dw = (int)Math.Round(sr.Width * s), dh = (int)Math.Round(sr.Height * s);
                        g.DrawImage(im, new Rectangle(x0 + (cw - dw) / 2, y0 + ch - 18 - dh, dw, dh), sr, GraphicsUnit.Pixel);
                    }
                    g.DrawString(labels[i], fnt, Brushes.Khaki, x0 + 10, y0 + 10);
                }
            }
            bmp.Save(outPath, ImageFormat.Png);
        }
    }
}
'@

$cp = New-Object System.CodeDom.Compiler.CompilerParameters
$cp.ReferencedAssemblies.Add('System.dll') | Out-Null
$cp.ReferencedAssemblies.Add('System.Drawing.dll') | Out-Null
Add-Type -TypeDefinition $cs -CompilerParameters $cp

function Backup-Once([string]$src, [string]$dst) {
    if (-not (Test-Path $dst)) { Copy-Item $src $dst -Force }
}

# --- 1. Dump corrente ROSE_SPRITES JSON per druido, lupo, cavaliere ---
$tmpDump = "$env:TEMP\rose_dump.json"
$tmpDumpJs = "$env:TEMP\rose_dump.js"
Set-Content -Path $tmpDumpJs -Encoding UTF8 -Value @'
const fs = require('fs'), vm = require('vm');
const ctx = { window: {} }; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(process.env.VH_ROSE_JS, 'utf8'), ctx);
fs.writeFileSync(process.env.VH_DUMP, JSON.stringify(vm.runInContext('ROSE_SPRITES', ctx)));
'@
$env:VH_ROSE_JS = $RoseSpritesJs
$env:VH_DUMP = $tmpDump
node $tmpDumpJs
Remove-Item $tmpDumpJs -ErrorAction SilentlyContinue
$roseMeta = Get-Content $tmpDump -Raw | ConvertFrom-Json

# Helper per rimasterizzare uno sheet di roseSprites
$sheetUpdates = @{}
function Remaster-RoseSheet([string]$key, [double]$scale, [int]$smooth, [double]$sharp, [double]$sat, [double]$con, [int]$r, [int]$g, [int]$b, [double]$rim, [int]$maxW, [bool]$cleanW) {
    $src = "$SpritesDir\rose\$key.png"
    $bk = "$BackupDir\rose\$key.png"
    Backup-Once $src $bk
    $animObj = $roseMeta.$key.anims
    $order = @($animObj.PSObject.Properties | ForEach-Object { $_.Name })
    $rects = New-Object System.Collections.Generic.List[int[]]
    $axs = New-Object System.Collections.Generic.List[double]
    $ays = New-Object System.Collections.Generic.List[double]
    $counts = @{}
    foreach ($an in $order) {
        $frames = $animObj.$an
        $counts[$an] = $frames.Count
        foreach ($f in $frames) {
            $rects.Add([int[]]@([int]$f[0], [int]$f[1], [int]$f[2], [int]$f[3]))
            $axs.Add([double]$f[4])
            $ays.Add([double]$f[5])
        }
    }
    $bmps = [BestiaryRemaster]::ProcessFrames($bk, $rects.ToArray(), $scale, $smooth, $sharp, $sat, $con, $r, $g, $b, $rim, $cleanW)
    $packed = [BestiaryRemaster]::PackFrames($bmps, $rects.ToArray(), $axs.ToArray(), $ays.ToArray(), $scale, $src, $maxW)
    $parts = $packed -split '\|ATLAS='
    $flat = $parts[0] | ConvertFrom-Json
    $newAnims = [ordered]@{}
    $idx = 0
    foreach ($an in $order) {
        $arr = @()
        for ($i = 0; $i -lt $counts[$an]; $i++) { $arr += ,$flat[$idx]; $idx++ }
        $newAnims[$an] = $arr
    }
    $sheetUpdates[$key] = $newAnims
    Write-Host "Rose $key`: $($parts[1]) ($idx frames, scale ${scale}x)"
}

# Druido delle Rose -> 3x HD!
Remaster-RoseSheet 'druido' 3.0 2 0.34 1.12 1.07 238 112 138 0.14 2560 $true
# Lupo di Cristallo -> 3x HD!
Remaster-RoseSheet 'lupo' 3.0 2 0.38 1.10 1.08 192 222 248 0.18 2560 $true
# Cavaliere delle Rose -> rifinitura HD pittorica 1x (elimina scalettature di Scale3x, mantiene identiche coordinate/risoluzione 2048!)
Remaster-RoseSheet 'cavaliere' 1.0 1 0.28 1.08 1.06 235 198 168 0.14 2048 $false

# Scrivi roseSprites.js aggiornato preservando `regina` intatta!
$updJson = $sheetUpdates | ConvertTo-Json -Depth 6 -Compress
$tmpUpd = "$env:TEMP\update_rose_all.json"
$tmpUpdJs = "$env:TEMP\update_rose_all.js"
[System.IO.File]::WriteAllText($tmpUpd, $updJson, (New-Object System.Text.UTF8Encoding $false))
Set-Content -Path $tmpUpdJs -Encoding UTF8 -Value @'
const fs = require('fs'), vm = require('vm');
const ctx = { window: {} }; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(process.env.VH_ROSE_JS, 'utf8'), ctx);
const all = vm.runInContext('ROSE_SPRITES', ctx);
const upd = JSON.parse(fs.readFileSync(process.env.VH_UPD, 'utf8').replace(/^\uFEFF/, ''));
for (const k of Object.keys(upd)) all[k].anims = upd[k];
const header = '// GENERATO da tools/remaster_regina.ps1 + tools/remaster_all_creatures.ps1 (HD bestiario uniforme): [x, y, w, h, ancoraX, ancoraY]\n';
fs.writeFileSync(process.env.VH_ROSE_JS, header + 'const ROSE_SPRITES = ' + JSON.stringify(all) + ';\nwindow.ROSE_SPRITES = ROSE_SPRITES;\n');
console.log('Updated roseSprites.js:', Object.keys(all).join(', '));
'@
$env:VH_UPD = $tmpUpd
node $tmpUpdJs
Remove-Item $tmpDump, $tmpUpd, $tmpUpdJs -ErrorAction SilentlyContinue

# --- 2. TutBoss (40 file -> 2x HD, 272 px altezza uniforme!) ---
$tutFiles = Get-ChildItem "$SpritesDir\tut_boss_*.png"
foreach ($f in $tutFiles) {
    $bk = "$BackupDir\$($f.Name)"
    Backup-Once $f.FullName $bk
    [BestiaryRemaster]::ProcessFile($bk, $f.FullName, 2.0, 2, 0.34, 1.06, 1.08, 198, 206, 224, 0.16, 18, $true)
}
Write-Host "TutBoss: $($tutFiles.Count) files -> 2x HD"

# --- 3. Druida Corazzata (9 file -> 3x HD, pulizia residui bastone) ---
$druFiles = Get-ChildItem "$SpritesDir\druida_corazzato*.png"
foreach ($f in $druFiles) {
    $bk = "$BackupDir\$($f.Name)"
    Backup-Once $f.FullName $bk
    [BestiaryRemaster]::ProcessFile($bk, $f.FullName, 3.0, 2, 0.36, 1.14, 1.08, 174, 218, 152, 0.16, 24, $true)
}
Write-Host "Druida Corazzata: $($druFiles.Count) files -> 3x HD"

# --- 4. Folletti Guerrieri (6) e Arcieri (5) -> 3x HD, pulizia barre laterali ---
$folFiles = @(Get-ChildItem "$SpritesDir\folletto_guerriero*.png") + @(Get-ChildItem "$SpritesDir\folletto_arciere*.png")
foreach ($f in $folFiles) {
    $bk = "$BackupDir\$($f.Name)"
    Backup-Once $f.FullName $bk
    [BestiaryRemaster]::ProcessFile($bk, $f.FullName, 3.0, 2, 0.36, 1.12, 1.08, 206, 208, 192, 0.16, 22, $true)
}
Write-Host "Folletti: $($folFiles.Count) files -> 3x HD"

# --- 5. Lupi standalone (12 file -> 2x HD, abbinato a /260 in WorldScene.js drawWolf!) ---
$lupFiles = Get-ChildItem "$SpritesDir\lupo_*.png"
foreach ($f in $lupFiles) {
    $bk = "$BackupDir\$($f.Name)"
    Backup-Once $f.FullName $bk
    [BestiaryRemaster]::ProcessFile($bk, $f.FullName, 2.0, 1, 0.30, 1.10, 1.06, 198, 224, 250, 0.14, 16, $true)
}
Write-Host "Lupi standalone: $($lupFiles.Count) files -> 2x HD"

# --- 6. Invidia (3) e Ombra dell'Equilibrio (3) -> 3x HD (~560 px, uniforme agli altri Signori!) ---
$invFiles = @(Get-ChildItem "$SpritesDir\invidia_*.png") + @(Get-ChildItem "$SpritesDir\ombra_equilibrio_*.png")
foreach ($f in $invFiles) {
    $bk = "$BackupDir\$($f.Name)"
    Backup-Once $f.FullName $bk
    [BestiaryRemaster]::ProcessFile($bk, $f.FullName, 3.0, 2, 0.34, 1.15, 1.10, 134, 240, 186, 0.22, 22, $true)
}
Write-Host "Invidia & Ombra Equilibrio: $($invFiles.Count) files -> 3x HD"

# --- 7. Signori già HD (Rabbia, Paura, Avidità, Re Oscurità, Angelo Luce: 15 file) -> pulizia leggera non distruttiva ---
$lordFiles = @(
    Get-ChildItem "$SpritesDir\rabbia_*.png"
    Get-ChildItem "$SpritesDir\paura_*.png"
    Get-ChildItem "$SpritesDir\avidita_*.png"
    Get-ChildItem "$SpritesDir\re_oscurita_*.png"
    Get-ChildItem "$SpritesDir\angelo_luce_*.png"
)
foreach ($f in $lordFiles) {
    $bk = "$BackupDir\$($f.Name)"
    Backup-Once $f.FullName $bk
    [BestiaryRemaster]::ProcessFile($bk, $f.FullName, 1.0, 0, 0.18, 1.05, 1.04, 232, 210, 196, 0.08, 14, $true)
}
Write-Host "Signori già HD rifiniti: $($lordFiles.Count) files"

# --- 8. Griglia visiva di controllo ---
$newMeta = (node -e "const fs=require('fs'),vm=require('vm');const c={window:{}};c.window=c;vm.createContext(c);vm.runInContext(fs.readFileSync(process.env.VH_ROSE_JS,'utf8'),c);console.log(JSON.stringify(vm.runInContext('ROSE_SPRITES',c)));") | ConvertFrom-Json
$regI = $newMeta.regina.anims.idle[0]
$cavI = $newMeta.cavaliere.anims.idle[0]
$druI = $newMeta.druido.anims.idle[0]
$lupI = $newMeta.lupo.anims.idle[0]

$labels = @('regina HD','cavaliere HD','druido 3x','lupo rose 3x','tut_boss 2x','druida_cor 3x','fol_guer 3x','fol_arc 3x','lupo_idle0 2x','invidia 3x')
$paths  = @(
    "$SpritesDir\rose\regina.png",
    "$SpritesDir\rose\cavaliere.png",
    "$SpritesDir\rose\druido.png",
    "$SpritesDir\rose\lupo.png",
    "$SpritesDir\tut_boss_wd0.png",
    "$SpritesDir\druida_corazzato_front.png",
    "$SpritesDir\folletto_guerriero.png",
    "$SpritesDir\folletto_arciere.png",
    "$SpritesDir\lupo_idle0.png",
    "$SpritesDir\invidia_front.png"
)
$crops = New-Object 'int[][]' 10
$crops[0] = [int[]]@($regI[0],$regI[1],$regI[2],$regI[3])
$crops[1] = [int[]]@($cavI[0],$cavI[1],$cavI[2],$cavI[3])
$crops[2] = [int[]]@($druI[0],$druI[1],$druI[2],$druI[3])
$crops[3] = [int[]]@($lupI[0],$lupI[1],$lupI[2],$lupI[3])
for ($i = 4; $i -lt 10; $i++) { $crops[$i] = $null }
[BestiaryRemaster]::BuildCheckGrid($CheckOut, $labels, $paths, $crops)
Write-Host "BESTIARY_CHECK_SAVED: $CheckOut"
