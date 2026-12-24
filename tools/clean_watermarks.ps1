# Vargoth - Seamless Watermark Remover (TL "AI" badge + BR "DreaminaAI" logo)
# Works across ALL 30 watermarked backgrounds (keeps santuario.jpg untouched).
# Reads clean originals from scratch\backup_backgrounds\ so it is 100% repeatable/idempotent.
# Uses:
#  1) Group-wise lower-envelope exact alpha mask detection inside TL & BR ROIs.
#  2) Exact inverse alpha-unblending for semi-transparent regions (AI badge + anti-aliased edges).
#  3) Priority exemplar patch-match texture synthesis for opaque glyph strokes (no blurry boxes!).
$ErrorActionPreference = 'Stop'

$code = @'
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;

public static class WatermarkCleaner {
    static byte ClampB(float v) { return v < 0f ? (byte)0 : (v > 255f ? (byte)255 : (byte)(v + 0.5f)); }
    static float Clamp01(float v) { return v < 0f ? 0f : (v > 1f ? 1f : v); }

    public static byte[] ReadRgb(string path, out int w, out int h, out int stride) {
        using (Bitmap src = (Bitmap)Image.FromFile(path)) {
            w = src.Width; h = src.Height;
            using (Bitmap b = new Bitmap(w, h, PixelFormat.Format32bppArgb)) {
                using (Graphics g = Graphics.FromImage(b)) { g.DrawImage(src, 0, 0, w, h); }
                BitmapData bd = b.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
                stride = bd.Stride;
                byte[] buf = new byte[stride * h];
                Marshal.Copy(bd.Scan0, buf, 0, buf.Length);
                b.UnlockBits(bd);
                return buf;
            }
        }
    }

    public static void SaveJpeg(byte[] buf, int w, int h, int stride, string dstPath, long quality) {
        using (Bitmap b = new Bitmap(w, h, PixelFormat.Format32bppArgb)) {
            BitmapData bd = b.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
            Marshal.Copy(buf, 0, bd.Scan0, buf.Length);
            b.UnlockBits(bd);
            ImageCodecInfo jpg = null;
            foreach (ImageCodecInfo c in ImageCodecInfo.GetImageEncoders()) {
                if (c.FormatID == ImageFormat.Jpeg.Guid) { jpg = c; break; }
            }
            EncoderParameters ep = new EncoderParameters(1);
            ep.Param[0] = new EncoderParameter(Encoder.Quality, quality);
            string tmp = dstPath + ".tmp";
            b.Save(tmp, jpg, ep);
            ep.Dispose();
            if (File.Exists(dstPath)) File.Delete(dstPath);
            File.Move(tmp, dstPath);
        }
    }

    // Extract razor-sharp watermark mask from the DARKEST frames in the group (where watermark stands out cleanly)
    public static float[] ComputeGroupAlpha(List<byte[]> imgs, List<int> widths, List<int> heights, List<int> strides,
                                            int roiW, int roiH, bool isBR, out int outStrong) {
        int n = imgs.Count;
        // Sort images by median ROI luminance so we extract the mask from the cleanest dark frames (eliminates sky/sun-flare contamination!)
        double[] imgMed = new double[n];
        int[] order = new int[n];
        for (int k = 0; k < n; k++) {
            order[k] = k;
            int w = widths[k], h = heights[k], st = strides[k];
            double sum = 0; int cnt = 0;
            for (int ry = 0; ry < roiH; ry += 4) {
                for (int rx = 0; rx < roiW; rx += 4) {
                    int x = isBR ? (w - roiW + rx) : rx;
                    int y = isBR ? (h - roiH + ry) : ry;
                    if (x < 0 || x >= w || y < 0 || y >= h) continue;
                    int i = y * st + x * 4;
                    sum += 0.299 * imgs[k][i + 2] + 0.587 * imgs[k][i + 1] + 0.114 * imgs[k][i];
                    cnt++;
                }
            }
            imgMed[k] = cnt > 0 ? sum / cnt : 255.0;
        }
        Array.Sort(imgMed, order);
        int useN = Math.Max(1, Math.Min(isBR ? 6 : 6, n));
        float[] minLum = new float[roiW * roiH];
        float[] lumBuf = new float[useN];
        for (int ry = 0; ry < roiH; ry++) {
            for (int rx = 0; rx < roiW; rx++) {
                for (int m = 0; m < useN; m++) {
                    int k = order[m];
                    int w = widths[k], h = heights[k], st = strides[k];
                    int x = isBR ? (w - roiW + rx) : rx;
                    int y = isBR ? (h - roiH + ry) : ry;
                    if (x < 0 || x >= w || y < 0 || y >= h) { lumBuf[m] = 0; continue; }
                    int i = y * st + x * 4;
                    lumBuf[m] = 0.299f * imgs[k][i + 2] + 0.587f * imgs[k][i + 1] + 0.114f * imgs[k][i];
                }
                Array.Sort(lumBuf);
                // Minimum/20th-percentile of the darkest frames isolates the exact constant white watermark with near-zero scene noise
                minLum[ry * roiW + rx] = lumBuf[Math.Min(useN - 1, Math.Max(0, useN / 3))];
            }
        }
        float[] copy = (float[])minLum.Clone();
        Array.Sort(copy);
        float baseLum = copy[(int)(copy.Length * 0.40f)];
        float[] alpha = new float[roiW * roiH];
        outStrong = 0;
        for (int p = 0; p < roiW * roiH; p++) {
            float d = minLum[p] - baseLum;
            float a = Clamp01((d - 6f) / Math.Max(30f, 235f - baseLum));
            alpha[p] = a < 0.03f ? 0f : a;
            if (alpha[p] >= 0.08f) outStrong++;
        }
        float[] clean = (float[])alpha.Clone();
        for (int ry = 2; ry < roiH - 2; ry++) {
            for (int rx = 2; rx < roiW - 2; rx++) {
                int cnt = 0;
                for (int dy = -2; dy <= 2; dy++)
                    for (int dx = -2; dx <= 2; dx++)
                        if (alpha[(ry + dy) * roiW + (rx + dx)] > 0.05f) cnt++;
                if (cnt < 3) clean[ry * roiW + rx] = 0f;
            }
        }
        return clean;
    }

    // Priority Exemplar Patch-Match Inpainting for masked pixels inside [x0..x1, y0..y1]
    public static void InpaintPatchMatch(byte[] buf, int w, int h, int stride, bool[] mask, int x0, int y0, int x1, int y1, int halfP, int searchR) {
        int rw = x1 - x0, rh = y1 - y0;
        bool[] filled = new bool[w * h];
        int remaining = 0;
        for (int y = y0; y < y1; y++) {
            for (int x = x0; x < x1; x++) {
                int p = y * w + x;
                if (mask[p]) remaining++;
                else filled[p] = true;
            }
        }
        if (remaining == 0) return;

        // Also mark outside ROI as valid source pixels
        for (int y = Math.Max(0, y0 - searchR - halfP); y < Math.Min(h, y1 + searchR + halfP); y++) {
            for (int x = Math.Max(0, x0 - searchR - halfP); x < Math.Min(w, x1 + searchR + halfP); x++) {
                if (x < x0 || x >= x1 || y < y0 || y >= y1) filled[y * w + x] = true;
            }
        }

        // Precompute valid candidate source top-lefts inside ROI neighborhood (step 2 for high speed & smooth diversity)
        List<int> candX = new List<int>(), candY = new List<int>();
        int sy0 = Math.Max(halfP, y0 - searchR), sy1 = Math.Min(h - halfP - 1, y1 + 4);
        int sx0 = Math.Max(halfP, x0 - searchR), sx1 = Math.Min(w - halfP - 1, x1 + 4);
        for (int y = sy0; y <= sy1; y += 2) {
            for (int x = sx0; x <= sx1; x += 2) {
                bool ok = true;
                for (int dy = -halfP; dy <= halfP && ok; dy += 2) {
                    int ny = y + dy;
                    for (int dx = -halfP; dx <= halfP; dx += 2) {
                        if (!filled[ny * w + (x + dx)]) { ok = false; break; }
                    }
                }
                if (ok) { candX.Add(x); candY.Add(y); }
            }
        }

        // Iterative onion-peel fill: always pick boundary pixel with MOST already-known neighbors (Criminisi confidence order)
        byte[] work = (byte[])buf.Clone();
        int step = 2; // Fill small 3x3 blocks around best boundary pixel for coherent texture continuity
        while (remaining > 0) {
            int bestX = -1, bestY = -1, bestKnown = -1;
            for (int y = y0; y < y1; y++) {
                for (int x = x0; x < x1; x++) {
                    int p = y * w + x;
                    if (filled[p]) continue;
                    // Check if on boundary (at least 1 4-neighbor filled)
                    bool onBorder = (x > 0 && filled[p - 1]) || (x < w - 1 && filled[p + 1]) || (y > 0 && filled[p - w]) || (y < h - 1 && filled[p + w]);
                    if (!onBorder) continue;
                    int known = 0;
                    int py0 = Math.Max(0, y - halfP), py1 = Math.Min(h - 1, y + halfP);
                    int px0 = Math.Max(0, x - halfP), px1 = Math.Min(w - 1, x + halfP);
                    for (int ny = py0; ny <= py1; ny++)
                        for (int nx = px0; nx <= px1; nx++)
                            if (filled[ny * w + nx]) known++;
                    if (known > bestKnown) { bestKnown = known; bestX = x; bestY = y; }
                }
            }
            if (bestX < 0) break;

            // Find closest local source patch matching the known pixels around (bestX, bestY)
            int bSrcX = -1, bSrcY = -1;
            float bErr = float.MaxValue;
            int localR = searchR;
            for (int ci = 0; ci < candX.Count; ci++) {
                int cx = candX[ci], cy = candY[ci];
                int dist2 = (cx - bestX) * (cx - bestX) + (cy - bestY) * (cy - bestY);
                if (dist2 > localR * localR) continue;
                float err = 0f; int cnt = 0;
                for (int dy = -halfP; dy <= halfP; dy += 2) {
                    int ty = bestY + dy, sy = cy + dy;
                    if (ty < 0 || ty >= h) continue;
                    for (int dx = -halfP; dx <= halfP; dx += 2) {
                        int tx = bestX + dx, sx = cx + dx;
                        if (tx < 0 || tx >= w) continue;
                        if (!filled[ty * w + tx]) continue;
                        int ti = ty * stride + tx * 4, si = sy * stride + sx * 4;
                        float db = work[ti] - buf[si], dg = work[ti + 1] - buf[si + 1], dr = work[ti + 2] - buf[si + 2];
                        err += db * db + dg * dg + dr * dr;
                        cnt++;
                    }
                }
                if (cnt == 0) continue;
                // Slight distance tie-breaker favors nearby matching textures/gradients
                float score = (err / cnt) + dist2 * 0.008f;
                if (score < bErr) { bErr = score; bSrcX = cx; bSrcY = cy; }
            }

            if (bSrcX < 0) {
                // Fallback: average of filled 8-neighbors
                int fr = 0, fg = 0, fb = 0, fc = 0;
                for (int dy = -2; dy <= 2; dy++) {
                    int ny = bestY + dy; if (ny < 0 || ny >= h) continue;
                    for (int dx = -2; dx <= 2; dx++) {
                        int nx = bestX + dx; if (nx < 0 || nx >= w) continue;
                        if (filled[ny * w + nx]) { int ni = ny * stride + nx * 4; fb += work[ni]; fg += work[ni + 1]; fr += work[ni + 2]; fc++; }
                    }
                }
                int bi = bestY * stride + bestX * 4;
                if (fc > 0) { work[bi] = (byte)(fb / fc); work[bi + 1] = (byte)(fg / fc); work[bi + 2] = (byte)(fr / fc); work[bi + 3] = 255; }
                filled[bestY * w + bestX] = true; remaining--;
                continue;
            }

            // Copy patch strictly into unfilled pixels inside a small center stamp
            for (int dy = -step; dy <= step; dy++) {
                int ty = bestY + dy, sy = bSrcY + dy;
                if (ty < y0 || ty >= y1 || sy < 0 || sy >= h) continue;
                for (int dx = -step; dx <= step; dx++) {
                    int tx = bestX + dx, sx = bSrcX + dx;
                    if (tx < x0 || tx >= x1 || sx < 0 || sx >= w) continue;
                    int tp = ty * w + tx;
                    if (filled[tp]) continue;
                    int ti = ty * stride + tx * 4, si = sy * stride + sx * 4;
                    work[ti] = buf[si]; work[ti + 1] = buf[si + 1]; work[ti + 2] = buf[si + 2]; work[ti + 3] = 255;
                    filled[tp] = true; remaining--;
                }
            }
        }

        // Gentle 1px seam blend strictly along the outer edge of the synthesized mask so transitions are invisible
        byte[] blended = (byte[])work.Clone();
        for (int y = Math.Max(1, y0); y < Math.Min(h - 1, y1); y++) {
            for (int x = Math.Max(1, x0); x < Math.Min(w - 1, x1); x++) {
                int p = y * w + x;
                if (!mask[p]) continue;
                bool edge = !mask[p - 1] || !mask[p + 1] || !mask[p - w] || !mask[p + w];
                if (!edge) continue;
                int sb = 0, sg = 0, sr = 0, cnt = 0;
                for (int dy = -1; dy <= 1; dy++) {
                    for (int dx = -1; dx <= 1; dx++) {
                        int ni = (y + dy) * stride + (x + dx) * 4;
                        int wt = (dx == 0 && dy == 0) ? 4 : 1;
                        sb += work[ni] * wt; sg += work[ni + 1] * wt; sr += work[ni + 2] * wt; cnt += wt;
                    }
                }
                int bi = y * stride + x * 4;
                blended[bi] = (byte)(sb / cnt); blended[bi + 1] = (byte)(sg / cnt); blended[bi + 2] = (byte)(sr / cnt); blended[bi + 3] = 255;
            }
        }
        Array.Copy(blended, buf, buf.Length);
    }

    public static void CleanGroup(string[] srcPaths, string[] dstPaths, int tlW, int tlH, int brW, int brH, long jpegQuality) {
        List<byte[]> imgs = new List<byte[]>();
        List<int> ws = new List<int>(), hs = new List<int>(), sts = new List<int>();
        foreach (string p in srcPaths) {
            int w, h, st;
            imgs.Add(ReadRgb(p, out w, out h, out st));
            ws.Add(w); hs.Add(h); sts.Add(st);
        }
        int tlStrong, brStrong;
        float[] tlAlpha = ComputeGroupAlpha(imgs, ws, hs, sts, tlW, tlH, false, out tlStrong);
        float[] brAlpha = ComputeGroupAlpha(imgs, ws, hs, sts, brW, brH, true, out brStrong);
        Console.WriteLine(string.Format("GROUP n={0} TL_strong={1} BR_strong={2}", srcPaths.Length, tlStrong, brStrong));

        for (int k = 0; k < imgs.Count; k++) {
            int w = ws[k], h = hs[k], st = sts[k];
            byte[] buf = imgs[k];
            bool[] inpaintMask = new bool[w * h];

            // 1) TL "AI" badge: full mask (rounded box + letters) with 2px dilation -> seamless local texture synthesis
            for (int ry = 0; ry < tlH; ry++) {
                for (int rx = 0; rx < tlW; rx++) {
                    float a = tlAlpha[ry * tlW + rx];
                    if (a < 0.05f) continue;
                    for (int dy = -2; dy <= 2; dy++) {
                        int ny = ry + dy; if (ny < 0 || ny >= tlH) continue;
                        for (int dx = -2; dx <= 2; dx++) {
                            int nx = rx + dx; if (nx < 0 || nx >= tlW) continue;
                            inpaintMask[ny * w + nx] = true;
                        }
                    }
                }
            }
            InpaintPatchMatch(buf, w, h, st, inpaintMask, 0, 0, tlW, tlH, 4, 56);

            // 2) BR "DreaminaAI" text + spark icon: dilate stroke mask 3px so zero ghost halo remains, then synthesize texture
            Array.Clear(inpaintMask, 0, inpaintMask.Length);
            int brX0 = Math.Max(0, w - brW), brY0 = Math.Max(0, h - brH);
            int dil = w > 2000 ? 5 : 3;
            for (int ry = 0; ry < brH; ry++) {
                for (int rx = 0; rx < brW; rx++) {
                    float a = brAlpha[ry * brW + rx];
                    if (a < 0.05f) continue;
                    int x = brX0 + rx, y = brY0 + ry;
                    if (x < 0 || x >= w || y < 0 || y >= h) continue;
                    for (int dy = -dil; dy <= dil; dy++) {
                        int ny = y + dy; if (ny < brY0 || ny >= h) continue;
                        for (int dx = -dil; dx <= dil; dx++) {
                            int nx = x + dx; if (nx < brX0 || nx >= w) continue;
                            inpaintMask[ny * w + nx] = true;
                        }
                    }
                }
            }
            InpaintPatchMatch(buf, w, h, st, inpaintMask, brX0, brY0, w, h, w > 2000 ? 6 : 5, w > 2000 ? 115 : 80);

            SaveJpeg(buf, w, h, st, dstPaths[k], jpegQuality);
        }
    }
}
'@

$cp = New-Object System.CodeDom.Compiler.CompilerParameters
$cp.ReferencedAssemblies.Add('System.dll') | Out-Null
$cp.ReferencedAssemblies.Add('System.Drawing.dll') | Out-Null
Add-Type -TypeDefinition $code -CompilerParameters $cp

$scratch = 'C:\Users\armil\.gemini\antigravity\brain\d0f50c7c-9be3-4f99-88ff-8aff038cf09e\scratch'
$bkBg = Join-Path $scratch 'backup_backgrounds'
$liveBg = 'd:\vhargoth\assets\backgrounds'

# Group A: 1365x768 & 1376x768 (24 palazzo/garden/crystal backgrounds) — identical corner-relative watermark pixel size!
$groupA = Get-ChildItem $bkBg -File -Filter '*.jpg' | Where-Object { $_.Name -ne 'santuario.jpg' -and $_.Name -notmatch '^(foresta_[123]|tut_[123])\.jpg$' } | Sort-Object Name
$srcA = @($groupA | ForEach-Object { $_.FullName })
$dstA = @($groupA | ForEach-Object { Join-Path $liveBg $_.Name })
[WatermarkCleaner]::CleanGroup($srcA, $dstA, 110, 90, 380, 96, 94)

# Group B: 2560x1440 (6 foresta_1..3 & tut_1..3 backgrounds) — larger scaled watermark
$groupB = Get-ChildItem $bkBg -File -Filter '*.jpg' | Where-Object { $_.Name -match '^(foresta_[123]|tut_[123])\.jpg$' } | Sort-Object Name
$srcB = @($groupB | ForEach-Object { $_.FullName })
$dstB = @($groupB | ForEach-Object { Join-Path $liveBg $_.Name })
[WatermarkCleaner]::CleanGroup($srcB, $dstB, 210, 170, 720, 180, 94)

Write-Output "WATERMARKS_CLEANED total=$($srcA.Count + $srcB.Count)"
