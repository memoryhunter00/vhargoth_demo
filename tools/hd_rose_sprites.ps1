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
using System.Text;

public class RoseHDRemaster {
    public class ImgBuf {
        public int W, H;
        public byte[] B; // BGRA
        public ImgBuf(int w, int h) { W = w; H = h; B = new byte[w * h * 4]; }
        public int Idx(int x, int y) { return (y * W + x) * 4; }
    }

    public static ImgBuf LoadImg(string path) {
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

    public static void SavePng(ImgBuf img, string path) {
        using (var bmp = new Bitmap(img.W, img.H, PixelFormat.Format32bppArgb)) {
            var data = bmp.LockBits(new Rectangle(0, 0, img.W, img.H), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
            Marshal.Copy(img.B, 0, data.Scan0, img.B.Length);
            bmp.UnlockBits(data);
            bmp.Save(path, ImageFormat.Png);
        }
    }

    static double BgDist(byte[] b, int idx, double bgR, double bgG, double bgB) {
        return Math.Max(Math.Abs(b[idx + 2] - bgR), Math.Max(Math.Abs(b[idx + 1] - bgG), Math.Abs(b[idx + 0] - bgB)));
    }
    static int Sat(byte[] b, int idx) {
        int r = b[idx + 2], g = b[idx + 1], bl = b[idx + 0];
        return Math.Max(r, Math.Max(g, bl)) - Math.Min(r, Math.Min(g, bl));
    }
    static double Lum(byte[] b, int idx) {
        return 0.299 * b[idx + 2] + 0.587 * b[idx + 1] + 0.114 * b[idx + 0];
    }
    static int Median(List<int> v) { v.Sort(); return v[v.Count / 2]; }
    static byte ClampB(double v) { return (byte)Math.Max(0, Math.Min(255, Math.Round(v))); }

    static int[] SplitCols(int[] col, int expect) {
        int L = col.Length;
        var segs = new List<int[]>();
        int i = 0;
        while (i < L) {
            if (col[i] > 1) {
                int j = i;
                while (j < L) {
                    if (col[j] > 1) { j++; continue; }
                    bool anyNear = false;
                    for (int k = 1; k <= 4 && j + k < L; k++) if (col[j + k] > 1) { anyNear = true; break; }
                    if (anyNear) j++; else break;
                }
                int sum = 0; for (int k = i; k < j; k++) sum += col[k];
                if (sum > 100) segs.Add(new int[] { i, j });
                i = j;
            } else i++;
        }
        while (segs.Count > expect) {
            int bestK = 0, bestGap = int.MaxValue;
            for (int k = 0; k < segs.Count - 1; k++) { int gap = segs[k + 1][0] - segs[k][1]; if (gap < bestGap) { bestGap = gap; bestK = k; } }
            segs[bestK][1] = segs[bestK + 1][1]; segs.RemoveAt(bestK + 1);
        }
        while (segs.Count < expect) {
            int bestK = 0, bestW = -1;
            for (int k = 0; k < segs.Count; k++) { int w = segs[k][1] - segs[k][0]; if (w > bestW) { bestW = w; bestK = k; } }
            int a = segs[bestK][0], b = segs[bestK][1], ww = b - a;
            int lo = a + (int)(ww * 0.3), hi = b - (int)(ww * 0.3);
            int c = (a + b) / 2, minV = int.MaxValue;
            for (int k = lo; k <= hi; k++) if (col[k] < minV) { minV = col[k]; c = k; }
            segs.RemoveAt(bestK); segs.Insert(bestK, new int[] { c, b }); segs.Insert(bestK, new int[] { a, c });
        }
        var flat = new int[segs.Count * 2];
        for (int k = 0; k < segs.Count; k++) { flat[k * 2] = segs[k][0]; flat[k * 2 + 1] = segs[k][1]; }
        return flat;
    }

    static double[] MeasureBg(ImgBuf src) {
        var rs = new List<int>(); var gs = new List<int>(); var bs = new List<int>();
        for (int y = 5; y < Math.Min(45, src.H); y++) {
            for (int x = Math.Min(750, src.W - 1); x < Math.Min(1320, src.W); x += 2) {
                int idx = src.Idx(x, y);
                rs.Add(src.B[idx + 2]); gs.Add(src.B[idx + 1]); bs.Add(src.B[idx + 0]);
            }
        }
        return new double[] { Median(rs), Median(gs), Median(bs) };
    }

    public static double ComputeTorsoAnchorX(ImgBuf img) {
        int w = img.W, h = img.H;
        int y0 = (int)(h * 0.25), y1 = (int)(h * 0.82);
        var colMass = new double[w];
        double total = 0;
        for (int y = y0; y < y1; y++) {
            for (int x = 0; x < w; x++) {
                byte a = img.B[(y * w + x) * 4 + 3];
                if (a > 60) { colMass[x] += 1.0; total += 1.0; }
            }
        }
        if (total <= 0) return w / 2.0;
        int win = Math.Min(w, Math.Max(12, (int)(h * 0.42)));
        int bestX = 0; double bestSum = -1, cur = 0;
        for (int x = 0; x < win; x++) cur += colMass[x];
        bestSum = cur;
        for (int x = 1; x + win <= w; x++) {
            cur += colMass[x + win - 1] - colMass[x - 1];
            if (cur > bestSum) { bestSum = cur; bestX = x; }
        }
        double ws = 0, wxs = 0;
        for (int x = bestX; x < bestX + win; x++) { ws += colMass[x]; wxs += colMass[x] * (x + 0.5); }
        return ws > 0 ? wxs / ws : w / 2.0;
    }

    static ImgBuf CutoutRoseFrame(ImgBuf src, int ya, int yb, int ca, int cb, double[] bg, bool stripShadowBar, bool isDeath) {
        int cw = cb - ca, ch = yb - ya;
        var crop = new ImgBuf(cw, ch);
        var dist = new double[cw * ch];
        var sat = new int[cw * ch];
        var lum = new double[cw * ch];
        for (int y = 0; y < ch; y++) {
            for (int x = 0; x < cw; x++) {
                int si = src.Idx(ca + x, ya + y), di = crop.Idx(x, y);
                crop.B[di + 0] = src.B[si + 0]; crop.B[di + 1] = src.B[si + 1]; crop.B[di + 2] = src.B[si + 2]; crop.B[di + 3] = 255;
                int p = y * cw + x;
                dist[p] = BgDist(crop.B, di, bg[0], bg[1], bg[2]);
                sat[p] = Sat(crop.B, di);
                lum[p] = Lum(crop.B, di);
            }
        }
        var bgm = new bool[cw * ch];
        var q = new Queue<int>();
        Action<int, int> push = (x, y) => {
            int p = y * cw + x;
            if (!bgm[p] && dist[p] <= 7.5 && sat[p] <= 8) { bgm[p] = true; q.Enqueue(p); }
        };
        for (int x = 0; x < cw; x++) { push(x, 0); push(x, ch - 1); }
        for (int y = 0; y < ch; y++) { push(0, y); push(cw - 1, y); }
        int[] dx4 = { 1, -1, 0, 0 }, dy4 = { 0, 0, 1, -1 };
        while (q.Count > 0) {
            int cur = q.Dequeue(); int cx = cur % cw, cy = cur / cw;
            for (int d = 0; d < 4; d++) {
                int nx = cx + dx4[d], ny = cy + dy4[d];
                if (nx < 0 || ny < 0 || nx >= cw || ny >= ch) continue;
                int np = ny * cw + nx;
                if (!bgm[np] && dist[np] <= 7.5 && sat[np] <= 8) { bgm[np] = true; q.Enqueue(np); }
            }
        }
        var vis = new bool[cw * ch];
        for (int p0 = 0; p0 < cw * ch; p0++) {
            if (bgm[p0] || vis[p0]) continue;
            // Tight neutral-gray pocket filter: never eats warm brown-gray shaded skin/neck!
            int r0 = crop.B[p0 * 4 + 2], b0 = crop.B[p0 * 4 + 0];
            if (!(dist[p0] <= 5.5 && sat[p0] <= 5 && Math.Abs(r0 - b0) <= 4 && lum[p0] >= 32 && lum[p0] <= 46)) continue;
            var comp = new List<int>(); var pq = new Queue<int>();
            vis[p0] = true; pq.Enqueue(p0);
            while (pq.Count > 0) {
                int cur = pq.Dequeue(); comp.Add(cur); int cx = cur % cw, cy = cur / cw;
                for (int d = 0; d < 4; d++) {
                    int nx = cx + dx4[d], ny = cy + dy4[d];
                    if (nx < 0 || ny < 0 || nx >= cw || ny >= ch) continue;
                    int np = ny * cw + nx;
                    int rn = crop.B[np * 4 + 2], bn = crop.B[np * 4 + 0];
                    if (!bgm[np] && !vis[np] && dist[np] <= 6.0 && sat[np] <= 6 && Math.Abs(rn - bn) <= 5 && lum[np] >= 30 && lum[np] <= 48) { vis[np] = true; pq.Enqueue(np); }
                }
            }
            if (comp.Count >= 22) foreach (var p in comp) bgm[p] = true;
        }
        var alpha = new byte[cw * ch];
        for (int y = 0; y < ch; y++) {
            for (int x = 0; x < cw; x++) {
                int p = y * cw + x;
                if (bgm[p]) { alpha[p] = 0; continue; }
                bool touchesBg = false;
                for (int d = 0; d < 4; d++) {
                    int nx = x + dx4[d], ny = y + dy4[d];
                    if (nx >= 0 && ny >= 0 && nx < cw && ny < ch && bgm[ny * cw + nx]) { touchesBg = true; break; }
                }
                if (touchesBg && dist[p] < 24 && sat[p] <= 16) {
                    if (dist[p] <= 11.5) alpha[p] = 0;
                    else {
                        double a = Math.Min(1.0, Math.Max(0.30, (dist[p] - 9.0) / 16.0));
                        alpha[p] = (byte)Math.Round(a * 255.0);
                        int di = p * 4;
                        for (int c = 0; c < 3; c++) {
                            double bgc = c == 0 ? bg[2] : c == 1 ? bg[1] : bg[0];
                            crop.B[di + c] = ClampB((crop.B[di + c] - bgc * (1.0 - a)) / a);
                        }
                    }
                } else alpha[p] = 255;
            }
        }
        if (stripShadowBar && !isDeath) {
            int maxY = -1;
            for (int y = ch - 1; y >= 0; y--) {
                for (int x = 0; x < cw; x++) if (alpha[y * cw + x] > 40) { maxY = y; break; }
                if (maxY >= 0) break;
            }
            if (maxY >= 4) {
                for (int y = maxY; y >= maxY - 1; y--) {
                    int runStart = -1;
                    for (int x = 0; x <= cw; x++) {
                        bool flat = (x < cw) && alpha[y * cw + x] > 40 && sat[y * cw + x] <= 7 && lum[y * cw + x] <= 46;
                        if (flat && runStart < 0) runStart = x;
                        else if (!flat && runStart >= 0) {
                            if (x - runStart >= 12) for (int rx = runStart; rx < x; rx++) alpha[y * cw + rx] = 0;
                            runStart = -1;
                        }
                    }
                }
            }
        }
        var cvis = new bool[cw * ch];
        for (int p0 = 0; p0 < cw * ch; p0++) {
            if (alpha[p0] <= 40 || cvis[p0]) continue;
            var comp = new List<int>(); var pq = new Queue<int>();
            cvis[p0] = true; pq.Enqueue(p0); int maxSat = 0;
            while (pq.Count > 0) {
                int cur = pq.Dequeue(); comp.Add(cur);
                if (sat[cur] > maxSat) maxSat = sat[cur];
                int cx = cur % cw, cy = cur / cw;
                for (int dy = -1; dy <= 1; dy++) for (int dx = -1; dx <= 1; dx++) {
                    if (dx == 0 && dy == 0) continue;
                    int nx = cx + dx, ny = cy + dy;
                    if (nx < 0 || ny < 0 || nx >= cw || ny >= ch) continue;
                    int np = ny * cw + nx;
                    if (alpha[np] > 40 && !cvis[np]) { cvis[np] = true; pq.Enqueue(np); }
                }
            }
            if (!(comp.Count >= 18 || (maxSat >= 38 && comp.Count >= 3))) foreach (var p in comp) alpha[p] = 0;
        }
        int minX = cw, maxX = -1, minY = ch, maxY2 = -1;
        for (int y = 0; y < ch; y++) for (int x = 0; x < cw; x++) {
            int p = y * cw + x; crop.B[p * 4 + 3] = alpha[p];
            if (alpha[p] > 40) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY2) maxY2 = y; }
        }
        if (maxX < minX) return new ImgBuf(1, 1);
        int ow = maxX - minX + 1, oh = maxY2 - minY + 1;
        var outImg = new ImgBuf(ow, oh);
        for (int y = 0; y < oh; y++) for (int x = 0; x < ow; x++) {
            int si = crop.Idx(minX + x, minY + y), di = outImg.Idx(x, y);
            outImg.B[di + 0] = crop.B[si + 0]; outImg.B[di + 1] = crop.B[si + 1]; outImg.B[di + 2] = crop.B[si + 2]; outImg.B[di + 3] = crop.B[si + 3];
        }
        return outImg;
    }

    // Check color similarity for Scale3x edge-directed interpolation
    static bool Sim(ImgBuf src, int x0, int y0, int x1, int y1) {
        x0 = Math.Max(0, Math.Min(src.W - 1, x0)); y0 = Math.Max(0, Math.Min(src.H - 1, y0));
        x1 = Math.Max(0, Math.Min(src.W - 1, x1)); y1 = Math.Max(0, Math.Min(src.H - 1, y1));
        int i0 = src.Idx(x0, y0), i1 = src.Idx(x1, y1);
        if (Math.Abs(src.B[i0 + 3] - src.B[i1 + 3]) > 80) return false;
        if (src.B[i0 + 3] < 30 && src.B[i1 + 3] < 30) return true;
        int dr = Math.Abs(src.B[i0 + 2] - src.B[i1 + 2]);
        int dg = Math.Abs(src.B[i0 + 1] - src.B[i1 + 1]);
        int db = Math.Abs(src.B[i0 + 0] - src.B[i1 + 0]);
        return (dr + dg + db) < 42;
    }

    // Premultiplied Catmull-Rom cubic sample helper
    static double CubicW(double t) {
        double a = Math.Abs(t);
        if (a <= 1.0) return 1.5 * a * a * a - 2.5 * a * a + 1.0;
        if (a < 2.0) return -0.5 * a * a * a + 2.5 * a * a - 4.0 * a + 2.0;
        return 0.0;
    }

    static double[] SamplePremulCubic(ImgBuf src, double sx, double sy) {
        int ix = (int)Math.Floor(sx), iy = (int)Math.Floor(sy);
        double fx = sx - ix, fy = sy - iy;
        double accB = 0, accG = 0, accR = 0, accA = 0, wsum = 0;
        for (int dy = -1; dy <= 2; dy++) {
            double wy = CubicW(dy - fy);
            int yy = Math.Max(0, Math.Min(src.H - 1, iy + dy));
            for (int dx = -1; dx <= 2; dx++) {
                double w = wy * CubicW(dx - fx);
                int xx = Math.Max(0, Math.Min(src.W - 1, ix + dx));
                int i = src.Idx(xx, yy);
                double a = src.B[i + 3] / 255.0;
                accB += src.B[i + 0] * a * w;
                accG += src.B[i + 1] * a * w;
                accR += src.B[i + 2] * a * w;
                accA += a * w;
                wsum += w;
            }
        }
        if (Math.Abs(wsum) > 1e-6) { accB /= wsum; accG /= wsum; accR /= wsum; accA /= wsum; }
        accA = Math.Max(0.0, Math.Min(1.0, accA));
        if (accA < 0.01) return new double[] { 0, 0, 0, 0 };
        return new double[] {
            Math.Max(0, Math.Min(255, accB / accA)),
            Math.Max(0, Math.Min(255, accG / accA)),
            Math.Max(0, Math.Min(255, accR / accA)),
            accA * 255.0
        };
    }

    // 3x Edge-Directed Remaster: Scale3x diagonal reconstruction + Catmull-Rom shading + crisp ink contours + material micro-detail
    static ImgBuf Remaster3x(ImgBuf src, bool isRegina) {
        int sw = src.W, sh = src.H;
        // Pad 1px transparent border so silhouette edges upscale cleanly without clipping
        var pad = new ImgBuf(sw + 2, sh + 2);
        for (int y = 0; y < sh; y++) {
            for (int x = 0; x < sw; x++) {
                int si = src.Idx(x, y), di = pad.Idx(x + 1, y + 1);
                pad.B[di + 0] = src.B[si + 0]; pad.B[di + 1] = src.B[si + 1];
                pad.B[di + 2] = src.B[si + 2]; pad.B[di + 3] = src.B[si + 3];
            }
        }
        int pw = pad.W, ph = pad.H;
        int dw = pw * 3, dh = ph * 3;
        var s3x = new ImgBuf(dw, dh);
        // Step A: Scale3x (EPX/AdvMAME3x) for razor-sharp diagonal lines on crowns, blades, capes & rose vines
        for (int y = 0; y < ph; y++) {
            for (int x = 0; x < pw; x++) {
                int eIdx = pad.Idx(x, y);
                bool eqB_H = Sim(pad, x, y - 1, x, y + 1);
                bool eqD_F = Sim(pad, x - 1, y, x + 1, y);
                int[] p0 = { x, y }, p1 = { x, y }, p2 = { x, y }, p3 = { x, y }, p4 = { x, y }, p5 = { x, y }, p6 = { x, y }, p7 = { x, y }, p8 = { x, y };
                if (!eqB_H && !eqD_F) {
                    bool eqD_B = Sim(pad, x - 1, y, x, y - 1);
                    bool eqB_F = Sim(pad, x, y - 1, x + 1, y);
                    bool eqD_H = Sim(pad, x - 1, y, x, y + 1);
                    bool eqH_F = Sim(pad, x, y + 1, x + 1, y);
                    bool eqE_A = Sim(pad, x, y, x - 1, y - 1);
                    bool eqE_C = Sim(pad, x, y, x + 1, y - 1);
                    bool eqE_G = Sim(pad, x, y, x - 1, y + 1);
                    bool eqE_I = Sim(pad, x, y, x + 1, y + 1);
                    if (eqD_B) p0 = new[] { x - 1, y };
                    if ((eqD_B && !eqE_C) || (eqB_F && !eqE_A)) p1 = new[] { x, y - 1 };
                    if (eqB_F) p2 = new[] { x + 1, y };
                    if ((eqD_B && !eqE_G) || (eqD_H && !eqE_A)) p3 = new[] { x - 1, y };
                    if ((eqB_F && !eqE_I) || (eqH_F && !eqE_C)) p5 = new[] { x + 1, y };
                    if (eqD_H) p6 = new[] { x - 1, y };
                    if ((eqD_H && !eqE_I) || (eqH_F && !eqE_G)) p7 = new[] { x, y + 1 };
                    if (eqH_F) p8 = new[] { x + 1, y };
                }
                int[][] map = { p0, p1, p2, p3, p4, p5, p6, p7, p8 };
                for (int sy = 0; sy < 3; sy++) {
                    for (int sx = 0; sx < 3; sx++) {
                        int[] sp = map[sy * 3 + sx];
                        int mx = Math.Max(0, Math.Min(pw - 1, sp[0])), my = Math.Max(0, Math.Min(ph - 1, sp[1]));
                        int si = pad.Idx(mx, my), di = s3x.Idx(x * 3 + sx, y * 3 + sy);
                        s3x.B[di + 0] = pad.B[si + 0]; s3x.B[di + 1] = pad.B[si + 1];
                        s3x.B[di + 2] = pad.B[si + 2]; s3x.B[di + 3] = pad.B[si + 3];
                    }
                }
            }
        }

        // Step B: Blend Scale3x (sharp contours) with Catmull-Rom cubic (smooth velvet/metal shading)
        var blended = new ImgBuf(dw, dh);
        for (int y = 0; y < dh; y++) {
            double fy = (y + 0.5) / 3.0 - 0.5;
            for (int x = 0; x < dw; x++) {
                double fx = (x + 0.5) / 3.0 - 0.5;
                int di = blended.Idx(x, y);
                double[] cub = SamplePremulCubic(pad, fx, fy);
                double sA = s3x.B[di + 3];
                double outA = sA * 0.62 + cub[3] * 0.38;
                if (outA < 26) { blended.B[di + 3] = 0; continue; }
                // Crisp alpha ramp for clean anti-aliased silhouette with no fuzzy border
                double sharpA = Math.Max(0.0, Math.Min(1.0, (outA - 52.0) / 145.0));
                double wb = (sA > 120) ? 0.52 : 0.25;
                double wc = 1.0 - wb;
                for (int c = 0; c < 3; c++) {
                    double col = s3x.B[di + c] * wb + cub[c] * wc;
                    blended.B[di + c] = ClampB(col);
                }
                blended.B[di + 3] = ClampB(sharpA * 255.0);
            }
        }

        // Step C: Material-aware crispness + unsharp mask + subtle dark-ink contour reinforcement
        var outImg = new ImgBuf(dw, dh);
        for (int y = 0; y < dh; y++) {
            for (int x = 0; x < dw; x++) {
                int i = blended.Idx(x, y);
                byte a = blended.B[i + 3];
                if (a == 0) continue;
                double r = blended.B[i + 2], g = blended.B[i + 1], b = blended.B[i + 0];
                // 3x3 weighted blur for unsharp micro-detail
                double br = 0, bg = 0, bb = 0, bw = 0;
                double maxLumDiff = 0;
                double lumC = 0.299 * r + 0.587 * g + 0.114 * b;
                bool touchesTrans = false;
                for (int dy = -1; dy <= 1; dy++) {
                    int yy = Math.Max(0, Math.Min(dh - 1, y + dy));
                    for (int dx = -1; dx <= 1; dx++) {
                        int xx = Math.Max(0, Math.Min(dw - 1, x + dx));
                        int ni = blended.Idx(xx, yy);
                        byte na = blended.B[ni + 3];
                        if (na < 110) touchesTrans = true;
                        if (na > 30) {
                            double w = (dx == 0 && dy == 0) ? 4 : (dx == 0 || dy == 0) ? 2 : 1;
                            br += blended.B[ni + 2] * w; bg += blended.B[ni + 1] * w; bb += blended.B[ni + 0] * w; bw += w;
                            double nl = 0.299 * blended.B[ni + 2] + 0.587 * blended.B[ni + 1] + 0.114 * blended.B[ni + 0];
                            if (Math.Abs(nl - lumC) > maxLumDiff) maxLumDiff = Math.Abs(nl - lumC);
                        }
                    }
                }
                if (bw > 0) { br /= bw; bg /= bw; bb /= bw; }
                // Unsharp mask amount tailored to material
                double sat = Math.Max(r, Math.Max(g, b)) - Math.Min(r, Math.Min(g, b));
                double sharpAmt = isRegina ? 1.15 : (sat < 36 ? 1.38 : 1.05); // steel armor gets extra crispness!
                r = r + (r - br) * sharpAmt;
                g = g + (g - bg) * sharpAmt;
                b = b + (b - bb) * sharpAmt;

                if (isRegina) {
                    // Enhance crimson velvet richness, ivory collar/skin clarity, and gold crown glint
                    if (r > g * 1.4 && r > b * 1.3 && r > 60) {
                        double boost = 1.10;
                        r = r * boost; g = g * 0.94; b = b * 0.95;
                    } else if (lumC > 165 && sat < 45) {
                        r *= 1.06; g *= 1.05; b *= 1.04;
                    } else if (r > 135 && g > 105 && b < 95) {
                        r *= 1.08; g *= 1.06;
                    }
                } else {
                    // Cavaliere: crisp metallic bevel highlight + deepened crimson cape/emblem
                    if (sat < 34 && lumC > 85) {
                        double sheen = Math.Min(18.0, (lumC - 85.0) * 0.16);
                        r += sheen * 0.95; g += sheen * 0.98; b += sheen * 1.04;
                    } else if (r > g * 1.35 && r > 65) {
                        r *= 1.12; g *= 0.94; b *= 0.95;
                    }
                }

                // Subtle dark-ink contour reinforcement on outer silhouette
                if (touchesTrans && lumC < 120) {
                    double k = isRegina ? 0.72 : 0.68;
                    r = r * k + 18 * (1 - k);
                    g = g * k + 10 * (1 - k);
                    b = b * k + 14 * (1 - k);
                }

                outImg.B[i + 2] = ClampB(r);
                outImg.B[i + 1] = ClampB(g);
                outImg.B[i + 0] = ClampB(b);
                outImg.B[i + 3] = a;
            }
        }

        // Trim tight keeping 1px clean border
        int minX = dw, maxX = -1, minY = dh, maxY = -1;
        for (int y = 0; y < dh; y++) for (int x = 0; x < dw; x++) {
            if (outImg.B[outImg.Idx(x, y) + 3] > 24) {
                if (x < minX) minX = x; if (x > maxX) maxX = x;
                if (y < minY) minY = y; if (y > maxY) maxY = y;
            }
        }
        if (maxX < minX) return new ImgBuf(1, 1);
        int ow = maxX - minX + 1, oh = maxY - minY + 1;
        var trimmed = new ImgBuf(ow, oh);
        for (int y = 0; y < oh; y++) for (int x = 0; x < ow; x++) {
            int si = outImg.Idx(minX + x, minY + y), di = trimmed.Idx(x, y);
            trimmed.B[di + 0] = outImg.B[si + 0]; trimmed.B[di + 1] = outImg.B[si + 1];
            trimmed.B[di + 2] = outImg.B[si + 2]; trimmed.B[di + 3] = outImg.B[si + 3];
        }
        return trimmed;
    }

    public static void BuildHD(string root, string key, string srcName, int x0, double yBase, double yStep, int[] expect, int[] keep, bool stripShadow, int maxW, out string jsonEntry) {
        string[] names = { "walk_down", "walk_up", "walk_left", "walk_right", "attack_down", "attack_up", "attack_left", "attack_right", "death", "idle" };
        var src = LoadImg(Path.Combine(root, "assets", "sprites", "rose", "sorgenti", srcName));
        var bg = MeasureBg(src);

        var fg = new bool[src.W * src.H];
        for (int y = 0; y < src.H; y++) for (int x = x0; x < src.W; x++)
            fg[y * src.W + x] = BgDist(src.B, src.Idx(x, y), bg[0], bg[1], bg[2]) > 24;

        bool isRegina = (key == "regina");
        var allAnims = new List<KeyValuePair<string, List<ImgBuf>>>();
        var allAnchors = new List<List<double>>();

        for (int rIdx = 0; rIdx < 10; rIdx++) {
            string an = names[rIdx];
            double yc = yBase + yStep * rIdx;
            int ya = Math.Max(0, (int)Math.Floor(yc - yStep / 2.0));
            int yb = Math.Min(src.H, (int)Math.Ceiling(yc + yStep / 2.0));
            var colSum = new int[src.W];
            for (int y = ya; y < yb; y++) for (int x = x0; x < src.W; x++) if (fg[y * src.W + x]) colSum[x]++;
            var segs = SplitCols(colSum, expect[rIdx]);
            int keepN = Math.Min(keep[rIdx], segs.Length / 2);

            var frames = new List<ImgBuf>();
            var anchors = new List<double>();
            for (int f = 0; f < keepN; f++) {
                int ca = Math.Max(x0 - 4, segs[f * 2] - 2);
                int cb = Math.Min(src.W, segs[f * 2 + 1] + 2);
                var raw = CutoutRoseFrame(src, ya, yb, ca, cb, bg, stripShadow, an == "death");
                var hd = Remaster3x(raw, isRegina);
                frames.Add(hd);
                anchors.Add(ComputeTorsoAnchorX(hd));
            }
            allAnims.Add(new KeyValuePair<string, List<ImgBuf>>(an, frames));
            allAnchors.Add(anchors);
        }

        // Pack into atlas
        int gap = 6, cx = 0, cy = 0, rowH = 0;
        var placements = new List<int[]>();
        foreach (var kv in allAnims) {
            foreach (var fr in kv.Value) {
                if (cx > 0 && cx + fr.W > maxW) { cx = 0; cy += rowH + gap; rowH = 0; }
                placements.Add(new int[] { cx, cy, fr.W, fr.H });
                cx += fr.W + gap; if (fr.H > rowH) rowH = fr.H;
            }
        }
        int atlasH = cy + rowH;
        var atlas = new ImgBuf(maxW, atlasH);
        int pi = 0;
        var sb = new StringBuilder();
        sb.Append("\"" + key + "\":{\"img\":\"assets/sprites/rose/" + key + ".png\",\"anims\":{");
        for (int a = 0; a < allAnims.Count; a++) {
            if (a > 0) sb.Append(",");
            sb.Append("\"" + allAnims[a].Key + "\":[");
            var frs = allAnims[a].Value;
            var axs = allAnchors[a];
            for (int f = 0; f < frs.Count; f++) {
                var fr = frs[f]; var pl = placements[pi++];
                for (int y = 0; y < fr.H; y++) {
                    for (int x = 0; x < fr.W; x++) {
                        int si = fr.Idx(x, y), di = atlas.Idx(pl[0] + x, pl[1] + y);
                        atlas.B[di + 0] = fr.B[si + 0]; atlas.B[di + 1] = fr.B[si + 1];
                        atlas.B[di + 2] = fr.B[si + 2]; atlas.B[di + 3] = fr.B[si + 3];
                    }
                }
                if (f > 0) sb.Append(",");
                sb.AppendFormat(System.Globalization.CultureInfo.InvariantCulture, "[{0},{1},{2},{3},{4:0.0},{5:0.0}]",
                    pl[0], pl[1], pl[2], pl[3], axs[f], (double)pl[3]);
            }
            sb.Append("]");
        }
        sb.Append("}}");
        string outPng = Path.Combine(root, "assets", "sprites", "rose", key + ".png");
        SavePng(atlas, outPng);
        long kb = new FileInfo(outPng).Length / 1024;
        Console.WriteLine(key + " HD atlas: " + maxW + "x" + atlasH + " (" + kb + " KB), " + pi + " frames");
        jsonEntry = sb.ToString();
    }
}
"@

Add-Type -TypeDefinition $cs -ReferencedAssemblies System.Drawing

$regJson = ""
$cavJson = ""
[RoseHDRemaster]::BuildHD($Root, "regina", "regina_rose_sprites.jpeg", 215, 38.0, 75.55, [int[]]@(5,5,5,5,5,5,4,5,6,4), [int[]]@(5,5,5,5,4,5,3,3,6,4), $false, 2048, [ref]$regJson)
[RoseHDRemaster]::BuildHD($Root, "cavaliere", "cavaliere_rose_sprites.jpeg", 232, 54.0, 72.1, [int[]]@(5,5,5,5,5,5,5,5,6,4), [int[]]@(5,5,5,5,5,5,5,5,6,4), $true, 2048, [ref]$cavJson)

# Patch ONLY regina and cavaliere entries inside js/data/roseSprites.js (leaving lupo and druido untouched!)
$jsPath = Join-Path $Root "js\data\roseSprites.js"
$nodePatch = @"
const fs = require('fs'), vm = require('vm');
const p = process.argv[1];
const regStr = fs.readFileSync(process.argv[2], 'utf8');
const cavStr = fs.readFileSync(process.argv[3], 'utf8');
const sb = { window: {} }; vm.createContext(sb);
vm.runInContext(fs.readFileSync(p, 'utf8'), sb);
const rs = vm.runInContext('ROSE_SPRITES', sb);
const reg = JSON.parse('{' + regStr + '}');
const cav = JSON.parse('{' + cavStr + '}');
rs.regina = reg.regina;
rs.cavaliere = cav.cavaliere;
const out = '// GENERATO da tools/clean_sprites.ps1 + tools/hd_rose_sprites.ps1 (regina & cavaliere 3x HD): [x, y, w, h, ancoraX, ancoraY]\nconst ROSE_SPRITES = ' + JSON.stringify(rs) + ';\nwindow.ROSE_SPRITES = ROSE_SPRITES;\n';
fs.writeFileSync(p, out, 'utf8');
console.log('Patched roseSprites.js: regina atk=' + rs.regina.anims.attack_down.length + '/' + rs.regina.anims.attack_left.length + '/' + rs.regina.anims.attack_right.length + ', h0=' + rs.regina.anims.idle[0][3] + 'px; cavaliere h0=' + rs.cavaliere.anims.idle[0][3] + 'px');
"@
$tmpReg = Join-Path $Root "tools\_tmp_reg.json"
$tmpCav = Join-Path $Root "tools\_tmp_cav.json"
[System.IO.File]::WriteAllText($tmpReg, $regJson, (New-Object System.Text.UTF8Encoding($false)))
[System.IO.File]::WriteAllText($tmpCav, $cavJson, (New-Object System.Text.UTF8Encoding($false)))
node -e $nodePatch $jsPath $tmpReg $tmpCav
Remove-Item $tmpReg, $tmpCav -Force
Write-Host "HD Rose remaster DONE!"
