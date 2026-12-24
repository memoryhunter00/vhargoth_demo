# Vargoth - Finalize Cavaliere delle Rose Atlas (Supersampled 0.55x Native HD + Fix const/window ROSE_SPRITES Shadowing)
# Reads ONLY the true window.ROSE_SPRITES.cavaliere rects from the clean 4074x2270 cavaliere.png,
# downsamples each frame cleanly with HighQualityBicubic at 0.55x (~218px idleH, matching Regina/Lupo/Druido!),
# packs all 50 frames with 4px gutters, and rewrites roseSprites.js with ONE single non-shadowed ROSE_SPRITES declaration.
$ErrorActionPreference = 'Stop'

$code = @'
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;

public class CavFinalFrame {
    public string Anim;
    public int Index;
    public int SrcX, SrcY, SrcW, SrcH;
    public double OldAx, OldAy;
    public Bitmap Img;
    public int OutX, OutY, OutW, OutH;
    public double NewAx, NewAy;
}

public static class CavAtlasFinalizer {
    static Bitmap Downsample(Bitmap src, double scale) {
        int nw = Math.Max(4, (int)Math.Round(src.Width * scale));
        int nh = Math.Max(4, (int)Math.Round(src.Height * scale));
        Bitmap dst = new Bitmap(nw, nh, PixelFormat.Format32bppArgb);
        using (Graphics g = Graphics.FromImage(dst)) {
            g.Clear(Color.Transparent);
            g.CompositingQuality = CompositingQuality.HighQuality;
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            g.SmoothingMode = SmoothingMode.HighQuality;
            g.PixelOffsetMode = PixelOffsetMode.HighQuality;
            using (ImageAttributes ia = new ImageAttributes()) {
                ia.SetWrapMode(WrapMode.TileFlipXY);
                g.DrawImage(src, new Rectangle(0, 0, nw, nh), 0, 0, src.Width, src.Height, GraphicsUnit.Pixel, ia);
            }
        }
        return dst;
    }

    public static void Run(string sheetPath, List<CavFinalFrame> frames, double scale) {
        using (Bitmap sheet = (Bitmap)Image.FromFile(sheetPath)) {
            foreach (CavFinalFrame cf in frames) {
                using (Bitmap raw = sheet.Clone(new Rectangle(cf.SrcX, cf.SrcY, cf.SrcW, cf.SrcH), PixelFormat.Format32bppArgb)) {
                    using (Bitmap ds = Downsample(raw, scale)) {
                        int w = ds.Width, h = ds.Height;
                        BitmapData bd = ds.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
                        int st = bd.Stride;
                        byte[] buf = new byte[st * h];
                        Marshal.Copy(bd.Scan0, buf, 0, buf.Length);
                        // Remove ultra-faint bicubic ringing (< 14 alpha) & tighten bbox
                        int minX = w, maxX = -1, minY = h, maxY = -1;
                        for (int y = 0; y < h; y++) {
                            for (int x = 0; x < w; x++) {
                                int i = y * st + x * 4;
                                if (buf[i + 3] < 14) { buf[i] = buf[i + 1] = buf[i + 2] = buf[i + 3] = 0; continue; }
                                if (x < minX) minX = x; if (x > maxX) maxX = x;
                                if (y < minY) minY = y; if (y > maxY) maxY = y;
                            }
                        }
                        Marshal.Copy(buf, 0, bd.Scan0, buf.Length);
                        ds.UnlockBits(bd);

                        int pad = 3;
                        int bw = maxX - minX + 1, bh = maxY - minY + 1;
                        int cropW = bw + pad * 2, cropH = bh + pad * 2;
                        Bitmap outBmp = new Bitmap(cropW, cropH, PixelFormat.Format32bppArgb);
                        using (Graphics g = Graphics.FromImage(outBmp)) {
                            g.Clear(Color.Transparent);
                            g.CompositingMode = CompositingMode.SourceCopy;
                            g.DrawImage(ds, new Rectangle(pad, pad, bw, bh), new Rectangle(minX, minY, bw, bh), GraphicsUnit.Pixel);
                        }
                        cf.Img = outBmp;
                        cf.OutW = cropW; cf.OutH = cropH;
                        cf.NewAx = Math.Round(Math.Max(pad, Math.Min(cropW - pad, cf.OldAx * scale - minX + pad)), 1);
                        cf.NewAy = Math.Round(Math.Max(pad, Math.Min(cropH, cf.OldAy * scale - minY + pad)), 1);
                        if (cf.Anim.StartsWith("walk_") || cf.Anim == "idle") {
                            cf.NewAy = bh + pad;
                        }
                    }
                }
            }
        }

        // Shelf-pack compactly (~2200px wide) with 4px gutters
        int maxRowW = 2200, curX = 0, curY = 0, rowH = 0, gap = 4, usedW = 0;
        List<CavFinalFrame> ordered = new List<CavFinalFrame>(frames);
        ordered.Sort((a, b) => b.OutH.CompareTo(a.OutH));
        foreach (CavFinalFrame cf in ordered) {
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
                foreach (CavFinalFrame cf in frames) {
                    g.DrawImage(cf.Img, cf.OutX, cf.OutY, cf.OutW, cf.OutH);
                    cf.Img.Dispose();
                }
            }
            atlas.Save(sheetPath + ".tmp", ImageFormat.Png);
        }
        File.Delete(sheetPath);
        File.Move(sheetPath + ".tmp", sheetPath);
        Console.WriteLine(string.Format("FINAL_ATLAS {0} ({1}x{2}, {3} frames)", sheetPath, usedW, totalH, frames.Count));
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
$list = New-Object 'System.Collections.Generic.List[CavFinalFrame]'
foreach ($prop in $cavAnims.PSObject.Properties) {
    $an = $prop.Name; $arr = $prop.Value
    for ($i = 0; $i -lt $arr.Count; $i++) {
        $f = $arr[$i]
        $cf = New-Object CavFinalFrame
        $cf.Anim = $an; $cf.Index = $i
        $cf.SrcX = [int]$f[0]; $cf.SrcY = [int]$f[1]; $cf.SrcW = [int]$f[2]; $cf.SrcH = [int]$f[3]
        $cf.OldAx = [double]$f[4]; $cf.OldAy = [double]$f[5]
        $list.Add($cf)
    }
}

[CavAtlasFinalizer]::Run($sheetPath, $list, 0.55)

$newObj = [ordered]@{}
foreach ($prop in $cavAnims.PSObject.Properties) {
    $an = $prop.Name
    $items = @()
    foreach ($cf in ($list | Where-Object { $_.Anim -eq $an } | Sort-Object Index)) {
        $items += ,@($cf.OutX, $cf.OutY, $cf.OutW, $cf.OutH, $cf.NewAx, $cf.NewAy)
    }
    $newObj[$an] = $items
}
$tmpJson = Join-Path $env:TEMP 'final_cav_anims.json'
[System.IO.File]::WriteAllText($tmpJson, ($newObj | ConvertTo-Json -Depth 4 -Compress), (New-Object System.Text.UTF8Encoding $false))

$patchJs = @'
const fs = require('fs');
const rsPath = 'd:/vhargoth/js/data/roseSprites.js';
const src = fs.readFileSync(rsPath, 'utf8');
const w = {}; new Function('window', src)(w);
// Use window.ROSE_SPRITES (which already held the up-to-date entries for all 4 keys)
const oldReg = JSON.stringify(w.ROSE_SPRITES.regina);
const oldLupo = JSON.stringify(w.ROSE_SPRITES.lupo);
const oldDruido = JSON.stringify(w.ROSE_SPRITES.druido);
w.ROSE_SPRITES.cavaliere.anims = JSON.parse(fs.readFileSync(process.argv[2], 'utf8').replace(/^\uFEFF/, ''));
if (JSON.stringify(w.ROSE_SPRITES.regina) !== oldReg) throw new Error('regina changed!');
if (JSON.stringify(w.ROSE_SPRITES.lupo) !== oldLupo) throw new Error('lupo changed!');
if (JSON.stringify(w.ROSE_SPRITES.druido) !== oldDruido) throw new Error('druido changed!');
const header = '// GENERATO: [x, y, w, h, ancoraX, ancoraY] (regina, lupo, druido invariati; cavaliere supersampled HD)\n';
const out = header + 'const ROSE_SPRITES = ' + JSON.stringify(w.ROSE_SPRITES) + ';\nwindow.ROSE_SPRITES = ROSE_SPRITES;\n';
fs.writeFileSync(rsPath, out, 'utf8');
// Verify zero shadowing!
const verifyCtx = { window: {} };
new Function('window', out + '\nif (ROSE_SPRITES !== window.ROSE_SPRITES) throw new Error("shadowing bug!");')(verifyCtx.window);
const idleH = verifyCtx.window.ROSE_SPRITES.cavaliere.anims.idle.reduce((a, f) => a + f[5], 0) / 4;
console.log(`FINALIZED roseSprites.js (single non-shadowed declaration! cavaliere idleH=${idleH.toFixed(1)})`);
'@
$tmpPatch = Join-Path $env:TEMP 'patch_cav_final.js'
[System.IO.File]::WriteAllText($tmpPatch, $patchJs, (New-Object System.Text.UTF8Encoding $false))
node $tmpPatch $tmpJson
Remove-Item $tmpJson, $tmpPatch -Force
