param(
  [string]$Root = "d:\vhargoth"
)

$ErrorActionPreference = "Stop"

$cs = @"
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;

public class SpriteAuditFixer2 {
    public class ImgBuf {
        public int W, H;
        public byte[] B; // BGRA
        public ImgBuf(int w, int h) { W = w; H = h; B = new byte[w * h * 4]; }
        public int Idx(int x, int y) { return (y * W + x) * 4; }
    }

    static ImgBuf LoadImg(string path) {
        using (var src = new Bitmap(path)) {
            int w = src.Width, h = src.Height;
            var res = new ImgBuf(w, h);
            using (var bmp = new Bitmap(w, h, PixelFormat.Format32bppArgb)) {
                using (var g = Graphics.FromImage(bmp)) g.DrawImage(src, new Rectangle(0, 0, w, h));
                var data = bmp.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
                Marshal.Copy(data.Scan0, res.B, 0, res.B.Length);
                bmp.UnlockBits(data);
            }
            return res;
        }
    }

    static void SavePng(ImgBuf img, string path) {
        using (var bmp = new Bitmap(img.W, img.H, PixelFormat.Format32bppArgb)) {
            var data = bmp.LockBits(new Rectangle(0, 0, img.W, img.H), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
            Marshal.Copy(img.B, 0, data.Scan0, img.B.Length);
            bmp.UnlockBits(data);
            bmp.Save(path, ImageFormat.Png);
        }
    }

    static int Sat(byte[] b, int i) {
        int r = b[i + 2], g = b[i + 1], bl = b[i + 0];
        return Math.Max(r, Math.Max(g, bl)) - Math.Min(r, Math.Min(g, bl));
    }
    static double Lum(byte[] b, int i) {
        return 0.299 * b[i + 2] + 0.587 * b[i + 1] + 0.114 * b[i + 0];
    }

    // Isolate the primary central character silhouette on transparent-background boss/hero PNGs,
    // dropping floating annotation labels, inset detail boxes, thin guide lines, and edge-clipped neighbors.
    public static void CleanRefPortraitAlpha(string path) {
        var img = LoadImg(path);
        int w = img.W, h = img.H;
        // 1. Erase thin neutral guide/callout lines (<= 4px thick) with transparent air on both sides
        var fg = new bool[w * h];
        for (int p = 0; p < w * h; p++) fg[p] = img.B[p * 4 + 3] > 28;

        for (int y = 2; y < h - 2; y++) {
            for (int x = 0; x < w; x++) {
                int p = y * w + x; if (!fg[p]) continue;
                int i = p * 4;
                if (Lum(img.B, i) > 85 && Sat(img.B, i) < 26) {
                    if ((!fg[(y - 2) * w + x] || !fg[(y - 1) * w + x]) && (!fg[(y + 2) * w + x] || !fg[(y + 1) * w + x]))
                        fg[p] = false;
                }
            }
        }
        for (int y = 0; y < h; y++) {
            for (int x = 2; x < w - 2; x++) {
                int p = y * w + x; if (!fg[p]) continue;
                int i = p * 4;
                if (Lum(img.B, i) > 85 && Sat(img.B, i) < 26) {
                    if ((!fg[y * w + (x - 2)] || !fg[y * w + (x - 1)]) && (!fg[y * w + (x + 2)] || !fg[y * w + (x + 1)]))
                        fg[p] = false;
                }
            }
        }
        // 2. Also remove translucent anti-aliased edge dust and strip extreme-left/right thin connector stubs
        for (int p = 0; p < w * h; p++) {
            if (!fg[p]) continue;
            int i = p * 4;
            if (img.B[i + 3] < 110 && Lum(img.B, i) > 170 && Sat(img.B, i) < 22) fg[p] = false;
        }
        // 3. Connected-component analysis (strict 8-neighbor, radius 1 so inset boxes don't bridge!)
        var vis = new bool[w * h];
        var comps = new List<List<int>>();
        var meta = new List<double[]>(); // minX, maxX, minY, maxY, meanX, score
        for (int p0 = 0; p0 < w * h; p0++) {
            if (!fg[p0] || vis[p0]) continue;
            var comp = new List<int>(); var pq = new Queue<int>();
            vis[p0] = true; pq.Enqueue(p0);
            int minX = w, maxX = 0, minY = h, maxY = 0; double sumX = 0;
            while (pq.Count > 0) {
                int cur = pq.Dequeue(); comp.Add(cur);
                int cx = cur % w, cy = cur / w; sumX += cx;
                if (cx < minX) minX = cx; if (cx > maxX) maxX = cx;
                if (cy < minY) minY = cy; if (cy > maxY) maxY = cy;
                for (int dy = -1; dy <= 1; dy++) for (int dx = -1; dx <= 1; dx++) {
                    if (dx == 0 && dy == 0) continue;
                    int nx = cx + dx, ny = cy + dy;
                    if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
                    int np = ny * w + nx;
                    if (fg[np] && !vis[np]) { vis[np] = true; pq.Enqueue(np); }
                }
            }
            double meanX = sumX / comp.Count;
            double spanH = maxY - minY + 1;
            double distC = Math.Abs(meanX - w * 0.54) / (w * 0.5);
            double score = comp.Count * (spanH > h * 0.55 ? 2.6 : 0.4) * Math.Max(0.25, 1.0 - distC * 0.6);
            comps.Add(comp);
            meta.Add(new double[] { minX, maxX, minY, maxY, meanX, score });
        }

        if (comps.Count == 0) return;
        int best = 0;
        for (int k = 1; k < comps.Count; k++) if (meta[k][5] > meta[best][5]) best = k;

        var keep = new bool[w * h];
        foreach (var p in comps[best]) keep[p] = true;
        // Keep ONLY clearly attached tall parts (never inset boxes or right-edge clipped neighbors!)
        double bm = comps[best].Count;
        for (int k = 0; k < comps.Count; k++) {
            if (k == best) continue;
            var m = meta[k];
            int minX = (int)m[0], maxX = (int)m[1], minY = (int)m[2], maxY = (int)m[3];
            if (minX <= 8 || maxX >= w - 9) continue; // border inset boxes or neighbor silhouettes
            if (comps[k].Count < Math.Max(600, bm * 0.12)) continue;
            if ((minY <= 6 || maxY >= h - 7) && (maxY - minY) < 48) continue;
            if (Math.Abs(m[4] - meta[best][4]) < w * 0.22) foreach (var p in comps[k]) keep[p] = true;
        }

        var outImg = new ImgBuf(w, h);
        for (int p = 0; p < w * h; p++) {
            if (!keep[p]) continue;
            int i = p * 4;
            outImg.B[i + 0] = img.B[i + 0]; outImg.B[i + 1] = img.B[i + 1];
            outImg.B[i + 2] = img.B[i + 2]; outImg.B[i + 3] = img.B[i + 3];
        }

        int bx0 = w, bx1 = -1, by0 = h, by1 = -1;
        for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) {
            if (outImg.B[outImg.Idx(x, y) + 3] > 20) {
                if (x < bx0) bx0 = x; if (x > bx1) bx1 = x;
                if (y < by0) by0 = y; if (y > by1) by1 = y;
            }
        }
        if (bx1 < bx0) return;
        int pad = 2;
        int nw = (bx1 - bx0 + 1) + pad * 2, nh = (by1 - by0 + 1) + pad * 2;
        var res = new ImgBuf(nw, nh);
        for (int y = by0; y <= by1; y++) for (int x = bx0; x <= bx1; x++) {
            int si = outImg.Idx(x, y), di = res.Idx(x - bx0 + pad, y - by0 + pad);
            res.B[di + 0] = outImg.B[si + 0]; res.B[di + 1] = outImg.B[si + 1];
            res.B[di + 2] = outImg.B[si + 2]; res.B[di + 3] = outImg.B[si + 3];
        }
        SavePng(res, path);
        Console.WriteLine(string.Format("  ref {0,-28} {1}x{2} -> {3}x{4} (kept {5}/{6} comps)", Path.GetFileName(path), w, h, nw, nh, 1, comps.Count));
    }

    // Re-extract all 40 pristine tut_boss_*.png frames directly from boss_tutorial.jpg (1376x768)
    // Preserves 100% of dark-iron armor & loincloth tabard, strips stone-tile background & oval floor shadow,
    // outputs uniform 136px-tall torso-centered sprites aligned to bottom (padB = 0).
    public static void ExtractTutBossFromSheet(string root) {
        string srcPath = Path.Combine(root, "boss_tutorial.jpg");
        string dstDir = Path.Combine(root, "assets", "sprites");
        var sheet = LoadImg(srcPath);
        int W = sheet.W, H = sheet.H;

        // 4 rows x 2 halves (left/right), 5 cells each inside each half!
        // Measure directly from boss_tutorial.jpg (1376x768):
        // Row headers sit above each sprite band; sprite bands:
        //   Row 0 (wd / wu): y = 72..210
        //   Row 1 (wl / wr): y = 236..374
        //   Row 2 (ad / au): y = 456..598
        //   Row 3 (al / ar): y = 620..762
        // Left half x = 0..680 (5 cells of 136 px), Right half x = 696..1376 (5 cells of 136 px)
        var blocks = new[] {
            new { Prefix="wd", X0=10,  X1=674, Y0=68,  Y1=204 },
            new { Prefix="wu", X0=700, X1=1366,Y0=68,  Y1=204 },
            new { Prefix="wl", X0=10,  X1=674, Y0=232, Y1=368 },
            new { Prefix="wr", X0=700, X1=1366,Y0=232, Y1=368 },
            new { Prefix="ad", X0=10,  X1=674, Y0=444, Y1=588 },
            new { Prefix="au", X0=700, X1=1366,Y0=444, Y1=588 },
            new { Prefix="al", X0=10,  X1=674, Y0=608, Y1=752 },
            new { Prefix="ar", X0=700, X1=1366,Y0=608, Y1=752 }
        };

        int[] dx4 = { 1, -1, 0, 0 }, dy4 = { 0, 0, 1, -1 };

        foreach (var B in blocks) {
            double cellW = (B.X1 - B.X0) / 5.0;
            for (int f = 0; f < 5; f++) {
                int cx0 = (int)Math.Floor(B.X0 + f * cellW);
                int cx1 = (int)Math.Ceiling(B.X0 + (f + 1) * cellW);
                if (cx0 < 0) cx0 = 0; if (cx1 > W) cx1 = W;
                int cw = cx1 - cx0, ch = B.Y1 - B.Y0;

                // Estimate stone-tile background color from outer left/right top corners of cell
                var lumList = new List<double>();
                var rList = new List<int>(); var gList = new List<int>(); var bList = new List<int>();
                for (int y = 4; y < Math.Min(36, ch); y++) {
                    for (int x = 2; x < 16; x++) {
                        int i1 = sheet.Idx(cx0 + x, B.Y0 + y);
                        int i2 = sheet.Idx(cx1 - 1 - x, B.Y0 + y);
                        lumList.Add(Lum(sheet.B, i1)); lumList.Add(Lum(sheet.B, i2));
                        rList.Add(sheet.B[i1 + 2]); rList.Add(sheet.B[i2 + 2]);
                        gList.Add(sheet.B[i1 + 1]); gList.Add(sheet.B[i2 + 1]);
                        bList.Add(sheet.B[i1 + 0]); bList.Add(sheet.B[i2 + 0]);
                    }
                }
                lumList.Sort(); rList.Sort(); gList.Sort(); bList.Sort();
                double bgR = rList[rList.Count / 2], bgG = gList[gList.Count / 2], bgB = bList[bList.Count / 2];
                double bgLum = lumList[lumList.Count / 2];

                // Copy cell
                var crop = new ImgBuf(cw, ch);
                for (int y = 0; y < ch; y++) for (int x = 0; x < cw; x++) {
                    int si = sheet.Idx(cx0 + x, B.Y0 + y), di = crop.Idx(x, y);
                    crop.B[di + 0] = sheet.B[si + 0]; crop.B[di + 1] = sheet.B[si + 1];
                    crop.B[di + 2] = sheet.B[si + 2]; crop.B[di + 3] = 255;
                }

                // Stone tile bg is warm-grayish neutral (bgLum ~44..56, low saturation).
                // Dark knight armor has crisp near-black ink outline (Lum < 22) and cool-silver bevel highlights (Lum > 62)!
                var bgm = new bool[cw * ch];
                var q = new Queue<int>();
                Func<int, bool> isStoneBg = (p) => {
                    int i = p * 4;
                    double l = Lum(crop.B, i);
                    int s = Sat(crop.B, i);
                    double d = Math.Max(Math.Abs(crop.B[i + 2] - bgR), Math.Max(Math.Abs(crop.B[i + 1] - bgG), Math.Abs(crop.B[i + 0] - bgB)));
                    // Also treat vertical dark grid divider lines on extreme cell edges as bg
                    int x = p % cw, y = p / cw;
                    bool edgeLine = (x <= 1 || x >= cw - 2 || y <= 1 || y >= ch - 2) && s <= 12 && l <= 80;
                    // Stone wall texture has slight warm-olive tint & moderate lum (~32..68)
                    bool wallMatch = (d <= 15 && s <= 14 && l >= 28 && l <= 70);
                    return edgeLine || wallMatch;
                };

                for (int x = 0; x < cw; x++) {
                    int pt = x, pb = (ch - 1) * cw + x;
                    if (!bgm[pt] && isStoneBg(pt)) { bgm[pt] = true; q.Enqueue(pt); }
                    if (!bgm[pb] && isStoneBg(pb)) { bgm[pb] = true; q.Enqueue(pb); }
                }
                for (int y = 0; y < ch; y++) {
                    int pl = y * cw, pr = y * cw + (cw - 1);
                    if (!bgm[pl] && isStoneBg(pl)) { bgm[pl] = true; q.Enqueue(pl); }
                    if (!bgm[pr] && isStoneBg(pr)) { bgm[pr] = true; q.Enqueue(pr); }
                }
                while (q.Count > 0) {
                    int cur = q.Dequeue(), cx = cur % cw, cy = cur / cw;
                    for (int d = 0; d < 4; d++) {
                        int nx = cx + dx4[d], ny = cy + dy4[d];
                        if (nx < 0 || ny < 0 || nx >= cw || ny >= ch) continue;
                        int np = ny * cw + nx;
                        if (!bgm[np] && isStoneBg(np)) { bgm[np] = true; q.Enqueue(np); }
                    }
                }

                // Clear flat stone pockets trapped between sword/arms/legs (strictly warm-gray wall color matching bgR/G/B)
                var wvis = new bool[cw * ch];
                for (int p0 = 0; p0 < cw * ch; p0++) {
                    if (bgm[p0] || wvis[p0]) continue;
                    int i0 = p0 * 4;
                    double d0 = Math.Max(Math.Abs(crop.B[i0 + 2] - bgR), Math.Max(Math.Abs(crop.B[i0 + 1] - bgG), Math.Abs(crop.B[i0 + 0] - bgB)));
                    double l0 = Lum(crop.B, i0);
                    // Must match warm brownish-gray wall (R >= B + 3) tightly so cool-dark steel tabards stay 100% intact!
                    if (!(d0 <= 11 && crop.B[i0 + 2] >= crop.B[i0 + 0] + 2 && l0 >= bgLum - 14 && l0 <= bgLum + 14 && Sat(crop.B, i0) <= 12)) continue;
                    var comp = new List<int>(); var pq = new Queue<int>();
                    wvis[p0] = true; pq.Enqueue(p0);
                    while (pq.Count > 0) {
                        int cur = pq.Dequeue(); comp.Add(cur); int cx = cur % cw, cy = cur / cw;
                        for (int d = 0; d < 4; d++) {
                            int nx = cx + dx4[d], ny = cy + dy4[d];
                            if (nx < 0 || ny < 0 || nx >= cw || ny >= ch) continue;
                            int np = ny * cw + nx;
                            if (bgm[np] || wvis[np]) continue;
                            int ni = np * 4;
                            double nd = Math.Max(Math.Abs(crop.B[ni + 2] - bgR), Math.Max(Math.Abs(crop.B[ni + 1] - bgG), Math.Abs(crop.B[ni + 0] - bgB)));
                            double nl = Lum(crop.B, ni);
                            if (nd <= 12 && crop.B[ni + 2] >= crop.B[ni + 0] + 1 && nl >= bgLum - 15 && nl <= bgLum + 15 && Sat(crop.B, ni) <= 13) {
                                wvis[np] = true; pq.Enqueue(np);
                            }
                        }
                    }
                    if (comp.Count >= 45) foreach (var p in comp) bgm[p] = true;
                }

                // Clear stone background and thin mortar divider lines cleanly (leaves knight's solid dark armor intact!)
                for (int y = 0; y < ch; y++) for (int x = 0; x < cw; x++) {
                    if (y <= 5 || y >= ch - 5 || x <= 5 || x >= cw - 6) { bgm[y * cw + x] = true; }
                }
                // Remove flat uniform dark oval floor shadow beneath boots (y >= ch - 30, Lum <= 32, Sat <= 7, flat 5x5 neighborhood)
                for (int y = ch - 1; y >= Math.Max(0, ch - 30); y--) {
                    for (int x = 0; x < cw; x++) {
                        int p = y * cw + x; if (bgm[p]) continue;
                        int i = p * 4; double l = Lum(crop.B, i); int s = Sat(crop.B, i);
                        if (l <= 32 && s <= 7) {
                            double mnL = l, mxL = l;
                            for (int dy = -2; dy <= 2; dy++) for (int dx = -2; dx <= 2; dx++) {
                                int nx = x + dx, ny = y + dy;
                                if (nx >= 0 && ny >= 0 && nx < cw && ny < ch && !bgm[ny * cw + nx]) {
                                    double nl = Lum(crop.B, (ny * cw + nx) * 4);
                                    if (nl < mnL) mnL = nl; if (nl > mxL) mxL = nl;
                                }
                            }
                            if ((mxL - mnL) <= 12) bgm[p] = true;
                        }
                    }
                }

                // Keep ONLY the primary knight component (drops ALL detached mortar lines, specks, and frame borders!)
                var fg = new bool[cw * ch];
                for (int p = 0; p < cw * ch; p++) fg[p] = !bgm[p];
                var cvis = new bool[cw * ch];
                var bestComp = new List<int>();
                for (int p0 = 0; p0 < cw * ch; p0++) {
                    if (!fg[p0] || cvis[p0]) continue;
                    var comp = new List<int>(); var pq = new Queue<int>();
                    cvis[p0] = true; pq.Enqueue(p0);
                    while (pq.Count > 0) {
                        int cur = pq.Dequeue(); comp.Add(cur); int cx = cur % cw, cy = cur / cw;
                        for (int dy = -1; dy <= 1; dy++) for (int dx = -1; dx <= 1; dx++) {
                            if (dx == 0 && dy == 0) continue;
                            int nx = cx + dx, ny = cy + dy;
                            if (nx < 0 || ny < 0 || nx >= cw || ny >= ch) continue;
                            int np = ny * cw + nx;
                            if (fg[np] && !cvis[np]) { cvis[np] = true; pq.Enqueue(np); }
                        }
                    }
                    if (comp.Count > bestComp.Count) bestComp = comp;
                }
                var keep = new bool[cw * ch];
                foreach (var p in bestComp) keep[p] = true;

                // Set alpha + trim tight
                int bx0 = cw, bx1 = -1, by0 = ch, by1 = -1;
                for (int y = 0; y < ch; y++) for (int x = 0; x < cw; x++) {
                    int p = y * cw + x;
                    crop.B[p * 4 + 3] = keep[p] ? (byte)255 : (byte)0;
                    if (keep[p]) {
                        if (x < bx0) bx0 = x; if (x > bx1) bx1 = x;
                        if (y < by0) by0 = y; if (y > by1) by1 = y;
                    }
                }
                if (bx1 < bx0) continue;

                // Stable torso center X (rows 20%..60%)
                int ty0 = by0 + (int)((by1 - by0) * 0.20), ty1 = by0 + (int)((by1 - by0) * 0.62);
                var colMass = new double[cw];
                for (int y = ty0; y <= ty1; y++) for (int x = bx0; x <= bx1; x++) if (keep[y * cw + x]) colMass[x] += 1;
                int win = Math.Min(bx1 - bx0 + 1, 34);
                int bestX = bx0; double bestS = -1, curS = 0;
                for (int x = bx0; x < bx0 + win; x++) curS += colMass[x]; bestS = curS;
                for (int x = bx0 + 1; x + win <= bx1 + 1; x++) {
                    curS += colMass[x + win - 1] - colMass[x - 1];
                    if (curS > bestS) { bestS = curS; bestX = x; }
                }
                double ws = 0, wxs = 0;
                for (int x = bestX; x < bestX + win; x++) { ws += colMass[x]; wxs += colMass[x] * (x + 0.5); }
                double torsoX = ws > 0 ? wxs / ws : (bx0 + bx1) * 0.5;

                // Normalize onto symmetric torso-centered canvas, uniform height 136, boot soles aligned at y=135 (padB=0)
                int targetH = 136;
                int leftExt = (int)Math.Ceiling(torsoX - bx0) + 2;
                int rightExt = (int)Math.Ceiling(bx1 - torsoX) + 2;
                int halfW = Math.Max(leftExt, rightExt);
                int outW = Math.Max(1, halfW * 2);
                int offsetX = (int)Math.Round(halfW - torsoX);
                int offsetY = (targetH - 1) - by1;

                var res = new ImgBuf(outW, targetH);
                for (int y = by0; y <= by1; y++) {
                    int dy = y + offsetY;
                    if (dy < 0 || dy >= targetH) continue;
                    for (int x = bx0; x <= bx1; x++) {
                        int dx = x + offsetX;
                        if (dx < 0 || dx >= outW) continue;
                        int si = crop.Idx(x, y), di = res.Idx(dx, dy);
                        res.B[di + 0] = crop.B[si + 0]; res.B[di + 1] = crop.B[si + 1];
                        res.B[di + 2] = crop.B[si + 2]; res.B[di + 3] = crop.B[si + 3];
                    }
                }
                string outName = "tut_boss_" + B.Prefix + f + ".png";
                SavePng(res, Path.Combine(dstDir, outName));
                Console.WriteLine(string.Format("  {0,-18} {1}x{2} (bg={3:0})", outName, outW, targetH, bgLum));
            }
        }
    }
}
"@

Add-Type -TypeDefinition $cs -ReferencedAssemblies System.Drawing
$spDir = Join-Path $Root "assets\sprites"

Write-Host "=== 1. Skipping portrait loop (handled by finish_portraits.ps1) ==="
Write-Host "=== 2. Re-extracting all 40 clean tut_boss frames from boss_tutorial.jpg ==="
[SpriteAuditFixer2]::ExtractTutBossFromSheet($Root)
Write-Host "=== Done ==="
