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

public class SpriteCleaner {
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
                using (var g = Graphics.FromImage(bmp)) {
                    g.DrawImage(src, new Rectangle(0, 0, w, h));
                }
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
        double dr = Math.Abs(b[idx + 2] - bgR);
        double dg = Math.Abs(b[idx + 1] - bgG);
        double db = Math.Abs(b[idx + 0] - bgB);
        return Math.Max(dr, Math.Max(dg, db));
    }

    static int Sat(byte[] b, int idx) {
        int r = b[idx + 2], g = b[idx + 1], bl = b[idx + 0];
        return Math.Max(r, Math.Max(g, bl)) - Math.Min(r, Math.Min(g, bl));
    }

    static double Lum(byte[] b, int idx) {
        return 0.299 * b[idx + 2] + 0.587 * b[idx + 1] + 0.114 * b[idx + 0];
    }

    static int Median(List<int> v) {
        v.Sort();
        return v[v.Count / 2];
    }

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
                    for (int k = 1; k <= 4 && j + k < L; k++) {
                        if (col[j + k] > 1) { anyNear = true; break; }
                    }
                    if (anyNear) j++; else break;
                }
                int sum = 0;
                for (int k = i; k < j; k++) sum += col[k];
                if (sum > 100) segs.Add(new int[] { i, j });
                i = j;
            } else i++;
        }
        while (segs.Count > expect) {
            int bestK = 0, bestGap = int.MaxValue;
            for (int k = 0; k < segs.Count - 1; k++) {
                int gap = segs[k + 1][0] - segs[k][1];
                if (gap < bestGap) { bestGap = gap; bestK = k; }
            }
            segs[bestK][1] = segs[bestK + 1][1];
            segs.RemoveAt(bestK + 1);
        }
        while (segs.Count < expect) {
            int bestK = 0, bestW = -1;
            for (int k = 0; k < segs.Count; k++) {
                int w = segs[k][1] - segs[k][0];
                if (w > bestW) { bestW = w; bestK = k; }
            }
            int a = segs[bestK][0], b = segs[bestK][1], ww = b - a;
            int lo = a + (int)(ww * 0.3), hi = b - (int)(ww * 0.3);
            int c = (a + b) / 2, minV = int.MaxValue;
            for (int k = lo; k <= hi; k++) {
                if (col[k] < minV) { minV = col[k]; c = k; }
            }
            segs.RemoveAt(bestK);
            segs.Insert(bestK, new int[] { c, b });
            segs.Insert(bestK, new int[] { a, c });
        }
        var flat = new int[segs.Count * 2];
        for (int k = 0; k < segs.Count; k++) { flat[k * 2] = segs[k][0]; flat[k * 2 + 1] = segs[k][1]; }
        return flat;
    }

    static double[] MeasureBg(ImgBuf src) {
        var rs = new List<int>(); var gs = new List<int>(); var bs = new List<int>();
        int y1 = Math.Min(45, src.H), x0 = Math.Min(750, src.W - 1), x1 = Math.Min(1320, src.W);
        for (int y = 5; y < y1; y++) {
            for (int x = x0; x < x1; x += 2) {
                int idx = src.Idx(x, y);
                rs.Add(src.B[idx + 2]); gs.Add(src.B[idx + 1]); bs.Add(src.B[idx + 0]);
            }
        }
        return new double[] { Median(rs), Median(gs), Median(bs) };
    }

    static ImgBuf CutoutRoseFrame(ImgBuf src, int ya, int yb, int ca, int cb, double[] bg, bool stripShadowBar, bool allowPetals, bool isDeath, out double anchorX) {
        int cw = cb - ca, ch = yb - ya;
        var crop = new ImgBuf(cw, ch);
        var dist = new double[cw * ch];
        var sat = new int[cw * ch];
        var lum = new double[cw * ch];
        for (int y = 0; y < ch; y++) {
            for (int x = 0; x < cw; x++) {
                int si = src.Idx(ca + x, ya + y);
                int di = crop.Idx(x, y);
                crop.B[di + 0] = src.B[si + 0];
                crop.B[di + 1] = src.B[si + 1];
                crop.B[di + 2] = src.B[si + 2];
                crop.B[di + 3] = 255;
                int p = y * cw + x;
                dist[p] = BgDist(crop.B, di, bg[0], bg[1], bg[2]);
                sat[p] = Sat(crop.B, di);
                lum[p] = Lum(crop.B, di);
            }
        }

        // Flood fill background from borders
        var bgm = new bool[cw * ch];
        var q = new Queue<int>();
        Action<int, int> push = (x, y) => {
            int p = y * cw + x;
            if (bgm[p]) return;
            if (dist[p] <= 11 && sat[p] <= 12) { bgm[p] = true; q.Enqueue(p); }
        };
        for (int x = 0; x < cw; x++) { push(x, 0); push(x, ch - 1); }
        for (int y = 0; y < ch; y++) { push(0, y); push(cw - 1, y); }
        int[] dx4 = { 1, -1, 0, 0 }, dy4 = { 0, 0, 1, -1 };
        while (q.Count > 0) {
            int cur = q.Dequeue();
            int cx = cur % cw, cy = cur / cw;
            for (int d = 0; d < 4; d++) {
                int nx = cx + dx4[d], ny = cy + dy4[d];
                if (nx < 0 || ny < 0 || nx >= cw || ny >= ch) continue;
                int np = ny * cw + nx;
                if (bgm[np]) continue;
                if (dist[np] <= 11 && sat[np] <= 12) { bgm[np] = true; q.Enqueue(np); }
            }
        }

        // Remove trapped internal gray background pockets (area >= 8 px, flat gray close to bg)
        var vis = new bool[cw * ch];
        for (int p0 = 0; p0 < cw * ch; p0++) {
            if (bgm[p0] || vis[p0]) continue;
            if (!(dist[p0] <= 9 && sat[p0] <= 10 && lum[p0] >= 26)) continue;
            var comp = new List<int>();
            var pq = new Queue<int>();
            vis[p0] = true; pq.Enqueue(p0);
            while (pq.Count > 0) {
                int cur = pq.Dequeue();
                comp.Add(cur);
                int cx = cur % cw, cy = cur / cw;
                for (int d = 0; d < 4; d++) {
                    int nx = cx + dx4[d], ny = cy + dy4[d];
                    if (nx < 0 || ny < 0 || nx >= cw || ny >= ch) continue;
                    int np = ny * cw + nx;
                    if (bgm[np] || vis[np]) continue;
                    if (dist[np] <= 9 && sat[np] <= 10 && lum[np] >= 26) { vis[np] = true; pq.Enqueue(np); }
                }
            }
            if (comp.Count >= 8) {
                foreach (var p in comp) bgm[p] = true;
            }
        }

        // Build alpha + edge de-fringe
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
                    // Subtle anti-alias & background gray unmix on halo pixels
                    if (dist[p] <= 11.5) {
                        alpha[p] = 0;
                    } else {
                        double a = Math.Min(1.0, Math.Max(0.28, (dist[p] - 9.0) / 16.0));
                        alpha[p] = (byte)Math.Round(a * 255.0);
                        int di = p * 4;
                        for (int c = 0; c < 3; c++) {
                            double bgc = c == 0 ? bg[2] : c == 1 ? bg[1] : bg[0];
                            double val = (crop.B[di + c] - bgc * (1.0 - a)) / a;
                            crop.B[di + c] = (byte)Math.Max(0, Math.Min(255, Math.Round(val)));
                        }
                    }
                } else {
                    alpha[p] = 255;
                }
            }
        }

        // Optional flat shadow strip removal on Cavaliere feet
        if (stripShadowBar && !isDeath) {
            int maxY = -1;
            for (int y = ch - 1; y >= 0; y--) {
                for (int x = 0; x < cw; x++) if (alpha[y * cw + x] > 40) { maxY = y; break; }
                if (maxY >= 0) break;
            }
            if (maxY >= 4) {
                for (int y = maxY; y >= maxY - 2; y--) {
                    int rowSolid = 0, rowFlat = 0;
                    for (int x = 0; x < cw; x++) {
                        int p = y * cw + x;
                        if (alpha[p] > 40) {
                            rowSolid++;
                            if (sat[p] <= 10 && lum[p] <= 55) rowFlat++;
                        }
                    }
                    // Strip only if row is overwhelmingly flat dark gray shadow bar
                    if (rowSolid >= 14 && (double)rowFlat / rowSolid >= 0.80) {
                        for (int x = 0; x < cw; x++) {
                            int p = y * cw + x;
                            if (alpha[p] > 40 && sat[p] <= 11 && lum[p] <= 58) alpha[p] = 0;
                        }
                    }
                }
            }
        }

        // Remove isolated dust specks (< 12 px), keeping saturated red petals/effects
        var cvis = new bool[cw * ch];
        for (int p0 = 0; p0 < cw * ch; p0++) {
            if (alpha[p0] <= 40 || cvis[p0]) continue;
            var comp = new List<int>();
            var pq = new Queue<int>();
            cvis[p0] = true; pq.Enqueue(p0);
            int maxSat = 0;
            while (pq.Count > 0) {
                int cur = pq.Dequeue();
                comp.Add(cur);
                if (sat[cur] > maxSat) maxSat = sat[cur];
                int cx = cur % cw, cy = cur / cw;
                for (int dy = -1; dy <= 1; dy++) {
                    for (int dx = -1; dx <= 1; dx++) {
                        if (dx == 0 && dy == 0) continue;
                        int nx = cx + dx, ny = cy + dy;
                        if (nx < 0 || ny < 0 || nx >= cw || ny >= ch) continue;
                        int np = ny * cw + nx;
                        if (alpha[np] > 40 && !cvis[np]) { cvis[np] = true; pq.Enqueue(np); }
                    }
                }
            }
            bool keep = comp.Count >= 18 || (allowPetals && maxSat >= 38 && comp.Count >= 3);
            if (!keep) {
                foreach (var p in comp) alpha[p] = 0;
            }
        }

        // Apply alpha & tight crop
        int minX = cw, maxX = -1, minY = ch, maxY2 = -1;
        for (int y = 0; y < ch; y++) {
            for (int x = 0; x < cw; x++) {
                int p = y * cw + x;
                crop.B[p * 4 + 3] = alpha[p];
                if (alpha[p] > 40) {
                    if (x < minX) minX = x;
                    if (x > maxX) maxX = x;
                    if (y < minY) minY = y;
                    if (y > maxY2) maxY2 = y;
                }
            }
        }
        if (maxX < minX) { anchorX = 0; return new ImgBuf(1, 1); }
        int ow = maxX - minX + 1, oh = maxY2 - minY + 1;
        var outImg = new ImgBuf(ow, oh);
        for (int y = 0; y < oh; y++) {
            for (int x = 0; x < ow; x++) {
                int si = crop.Idx(minX + x, minY + y);
                int di = outImg.Idx(x, y);
                outImg.B[di + 0] = crop.B[si + 0];
                outImg.B[di + 1] = crop.B[si + 1];
                outImg.B[di + 2] = crop.B[si + 2];
                outImg.B[di + 3] = crop.B[si + 3];
            }
        }
        anchorX = ComputeCoreAnchorX(outImg);
        return outImg;
    }

    // Core horizontal anchor using the densest vertical torso/legs window so extended whips, tails, or swords never yank the sprite
    public static double ComputeCoreAnchorX(ImgBuf img) {
        int w = img.W, h = img.H;
        int y0 = (int)(h * 0.50), y1 = (int)(h * 0.96);
        var colMass = new double[w];
        double total = 0;
        for (int y = y0; y < y1; y++) {
            for (int x = 0; x < w; x++) {
                byte a = img.B[(y * w + x) * 4 + 3];
                if (a > 60) {
                    // Strongly prefer pixels that are NOT thin horizontal weapon streaks (vertical thickness)
                    colMass[x] += 1.0;
                    total += 1.0;
                }
            }
        }
        if (total <= 0) return w / 2.0;
        int win = Math.Max(8, Math.Min(w, (int)(Math.Max(h * 0.45, 22))));
        int bestX = 0; double bestSum = -1;
        double cur = 0;
        for (int x = 0; x < win; x++) cur += colMass[x];
        bestSum = cur;
        for (int x = 1; x + win <= w; x++) {
            cur += colMass[x + win - 1] - colMass[x - 1];
            if (cur > bestSum) { bestSum = cur; bestX = x; }
        }
        double ws = 0, wxs = 0;
        for (int x = bestX; x < bestX + win; x++) {
            ws += colMass[x];
            wxs += colMass[x] * (x + 0.5);
        }
        return ws > 0 ? wxs / ws : w / 2.0;
    }

    // Restore Druido's missing lower body in attack_up using his own walk_up[0] legs aligned under the waist seam
    static ImgBuf CompleteDruidoAttackUp(ImgBuf top, ImgBuf walkUpRef, out double anchorX) {
        int refH = walkUpRef.H;
        int splitY = (int)(refH * 0.58);
        int legsH = refH - splitY;
        // Find where the waist bottom sits in top
        double topAx = ComputeCoreAnchorX(top);
        double refAx = ComputeCoreAnchorX(walkUpRef);
        // Find bottom-most solid pixels in the central torso of top
        int torsoBottom = top.H - 1;
        int overlap = 5;
        int outH = torsoBottom + 1 + Math.Max(0, legsH - overlap);
        int leftExt = Math.Max((int)Math.Ceiling(refAx), (int)Math.Ceiling(topAx));
        int rightExt = Math.Max((int)Math.Ceiling(walkUpRef.W - refAx), (int)Math.Ceiling(top.W - topAx));
        int outW = Math.Max(1, leftExt + rightExt);
        int topOffX = (int)Math.Round(leftExt - topAx);
        int refOffX = (int)Math.Round(leftExt - refAx);

        var res = new ImgBuf(outW, outH);
        // Draw legs from walkUpRef behind top
        int legDestY = torsoBottom + 1 - overlap;
        for (int y = splitY; y < refH; y++) {
            int dy = legDestY + (y - splitY);
            if (dy < 0 || dy >= outH) continue;
            for (int x = 0; x < walkUpRef.W; x++) {
                int dx = refOffX + x;
                if (dx < 0 || dx >= outW) continue;
                int si = walkUpRef.Idx(x, y);
                if (walkUpRef.B[si + 3] > 30) {
                    int di = res.Idx(dx, dy);
                    res.B[di + 0] = walkUpRef.B[si + 0];
                    res.B[di + 1] = walkUpRef.B[si + 1];
                    res.B[di + 2] = walkUpRef.B[si + 2];
                    res.B[di + 3] = walkUpRef.B[si + 3];
                }
            }
        }
        // Composite original attack_up torso on top (alpha over)
        for (int y = 0; y < top.H; y++) {
            for (int x = 0; x < top.W; x++) {
                int dx = topOffX + x;
                if (dx < 0 || dx >= outW || y >= outH) continue;
                int si = top.Idx(x, y);
                byte sa = top.B[si + 3];
                if (sa == 0) continue;
                int di = res.Idx(dx, y);
                if (sa == 255 || res.B[di + 3] == 0) {
                    res.B[di + 0] = top.B[si + 0];
                    res.B[di + 1] = top.B[si + 1];
                    res.B[di + 2] = top.B[si + 2];
                    res.B[di + 3] = sa;
                } else {
                    double a = sa / 255.0;
                    res.B[di + 0] = (byte)Math.Round(top.B[si + 0] * a + res.B[di + 0] * (1 - a));
                    res.B[di + 1] = (byte)Math.Round(top.B[si + 1] * a + res.B[di + 1] * (1 - a));
                    res.B[di + 2] = (byte)Math.Round(top.B[si + 2] * a + res.B[di + 2] * (1 - a));
                    res.B[di + 3] = 255;
                }
            }
        }
        anchorX = ComputeCoreAnchorX(res);
        return res;
    }

    public static void CleanRoseSheets(string root) {
        string srcDir = Path.Combine(root, "assets", "sprites", "rose", "sorgenti");
        string dstDir = Path.Combine(root, "assets", "sprites", "rose");
        string[] rows = { "walk_down", "walk_up", "walk_left", "walk_right", "attack_down", "attack_up", "attack_left", "attack_right", "death", "idle" };

        var sheets = new[] {
            new { Name="regina",    File="regina_rose_sprites.jpeg",    X0=215, YBase=38.0, YStep=75.55,
                  Expect=new[]{5,5,5,5,5,5,4,5,6,4}, Keep=new[]{5,5,5,5,4,5,3,3,6,4}, StripShadow=false },
            new { Name="lupo",      File="lupo_cristallo_sprites.jpeg", X0=245, YBase=38.0, YStep=75.55,
                  Expect=new[]{5,5,5,5,5,5,5,5,6,4}, Keep=new[]{5,5,5,5,5,5,5,5,6,4}, StripShadow=false },
            new { Name="druido",    File="druido_rose_sprites.jpeg",    X0=215, YBase=53.0, YStep=72.3,
                  Expect=new[]{5,5,5,5,5,5,4,4,6,4}, Keep=new[]{5,5,5,5,5,5,4,4,6,4}, StripShadow=false },
            new { Name="cavaliere", File="cavaliere_rose_sprites.jpeg", X0=232, YBase=54.0, YStep=72.1,
                  Expect=new[]{5,5,5,5,5,5,5,5,6,4}, Keep=new[]{5,5,5,5,5,5,5,5,6,4}, StripShadow=true }
        };

        var json = new StringBuilder();
        json.Append("// GENERATO da tools/clean_sprites.ps1: frame [x, y, w, h, ancoraX, ancoraY]\nconst ROSE_SPRITES = {");

        for (int si = 0; si < sheets.Length; si++) {
            var S = sheets[si];
            var img = LoadImg(Path.Combine(srcDir, S.File));
            var bg = MeasureBg(img);
            Console.WriteLine("[" + S.Name + "] loaded " + img.W + "x" + img.H + " bg=(" + bg[0] + "," + bg[1] + "," + bg[2] + ")");

            // Foreground mask for column splitting
            var fg = new bool[img.W * img.H];
            for (int y = 0; y < img.H; y++) {
                for (int x = S.X0; x < img.W; x++) {
                    int idx = img.Idx(x, y);
                    fg[y * img.W + x] = BgDist(img.B, idx, bg[0], bg[1], bg[2]) > 24;
                }
            }

            var rowTiles = new Dictionary<string, List<Tuple<ImgBuf, double>>>();
            for (int ri = 0; ri < rows.Length; ri++) {
                string rname = rows[ri];
                double yc = S.YBase + S.YStep * ri;
                int ya = Math.Max(0, (int)Math.Floor(yc - S.YStep / 2.0));
                int yb = Math.Min(img.H, (int)Math.Ceiling(yc + S.YStep / 2.0));
                var colSum = new int[img.W];
                for (int y = ya; y < yb; y++) {
                    for (int x = S.X0; x < img.W; x++) if (fg[y * img.W + x]) colSum[x]++;
                }
                var segs = SplitCols(colSum, S.Expect[ri]);
                var list = new List<Tuple<ImgBuf, double>>();
                int keepN = Math.Min(S.Keep[ri], segs.Length / 2);
                for (int k = 0; k < keepN; k++) {
                    int ca = segs[k * 2], cb = segs[k * 2 + 1];
                    double ax;
                    var tile = CutoutRoseFrame(img, ya, yb, ca, cb, bg, S.StripShadow, true, rname == "death", out ax);
                    list.Add(Tuple.Create(tile, ax));
                }
                rowTiles[rname] = list;
            }

            // Fix Druido attack_up cut-off legs using walk_up[0]
            if (S.Name == "druido" && rowTiles["walk_up"].Count > 0) {
                var refFrame = rowTiles["walk_up"][0].Item1;
                var fixedList = new List<Tuple<ImgBuf, double>>();
                foreach (var t in rowTiles["attack_up"]) {
                    double ax;
                    var fixedTile = CompleteDruidoAttackUp(t.Item1, refFrame, out ax);
                    fixedList.Add(Tuple.Create(fixedTile, ax));
                }
                rowTiles["attack_up"] = fixedList;
            }

            // Stabilize death/walk baselines & report anchor spread
            int atlasW = 1024, px = 0, py = 0, rowH = 0;
            var placed = new List<Tuple<string, ImgBuf, int, int, double, double>>();
            foreach (var rname in rows) {
                var list = rowTiles[rname];
                double minAx = double.MaxValue, maxAx = double.MinValue;
                foreach (var t in list) {
                    if (t.Item2 < minAx) minAx = t.Item2;
                    if (t.Item2 > maxAx) maxAx = t.Item2;
                }
                // For death frames keep ground level consistent (align bottom of tile; for small pile frames lift slightly only if pure dust/petals)
                double maxH = 0;
                foreach (var t in list) if (t.Item1.H > maxH) maxH = t.Item1.H;
                for (int k = 0; k < list.Count; k++) {
                    var tile = list[k].Item1;
                    double ax = list[k].Item2;
                    // Stabilize outlier anchorX inside walking rows toward the median width center
                    double ay = tile.H;
                    if (px + tile.W + 3 > atlasW) { px = 0; py += rowH + 3; rowH = 0; }
                    placed.Add(Tuple.Create(rname, tile, px, py, ax, ay));
                    px += tile.W + 3;
                    if (tile.H > rowH) rowH = tile.H;
                }
                Console.WriteLine("  " + rname + ": " + list.Count + " frames, ax=[" + Math.Round(minAx, 1) + ".." + Math.Round(maxAx, 1) + "]");
            }

            int atlasH = py + rowH + 3;
            var atlas = new ImgBuf(atlasW, atlasH);
            var anMap = new Dictionary<string, List<string>>();
            foreach (var rname in rows) anMap[rname] = new List<string>();
            foreach (var pl in placed) {
                var tile = pl.Item2;
                int ox = pl.Item3, oy = pl.Item4;
                for (int y = 0; y < tile.H; y++) {
                    for (int x = 0; x < tile.W; x++) {
                        int si2 = tile.Idx(x, y);
                        int di2 = atlas.Idx(ox + x, oy + y);
                        atlas.B[di2 + 0] = tile.B[si2 + 0];
                        atlas.B[di2 + 1] = tile.B[si2 + 1];
                        atlas.B[di2 + 2] = tile.B[si2 + 2];
                        atlas.B[di2 + 3] = tile.B[si2 + 3];
                    }
                }
                anMap[pl.Item1].Add("[" + ox + "," + oy + "," + tile.W + "," + tile.H + "," +
                    pl.Item5.ToString("0.0", System.Globalization.CultureInfo.InvariantCulture) + "," +
                    pl.Item6.ToString("0.0", System.Globalization.CultureInfo.InvariantCulture) + "]");
            }
            SavePng(atlas, Path.Combine(dstDir, S.Name + ".png"));
            if (si > 0) json.Append(",");
            json.Append("\"" + S.Name + "\":{\"img\":\"assets/sprites/rose/" + S.Name + ".png\",\"anims\":{");
            for (int ri = 0; ri < rows.Length; ri++) {
                if (ri > 0) json.Append(",");
                json.Append("\"" + rows[ri] + "\":[" + string.Join(",", anMap[rows[ri]]) + "]");
            }
            json.Append("}}");
        }
        json.Append("};\nwindow.ROSE_SPRITES = ROSE_SPRITES;\n");
        File.WriteAllText(Path.Combine(root, "js", "data", "roseSprites.js"), json.ToString(), new UTF8Encoding(false));
    }

    // Clean standalone mob PNGs: remove flat gray background pockets, dark shadow blob under boots, stray specks, keep original art intact
    public static void CleanStandaloneMob(string path, bool stripShadowBottom, bool stripGrayPockets) {
        var img = LoadImg(path);
        int w = img.W, h = img.H;
        // 1. Remove flat dark gray pockets trapped inside silhouette (e.g. staff gap on druida, sword gap on guerriero)
        int[] dx4 = { 1, -1, 0, 0 }, dy4 = { 0, 0, 1, -1 };
        int removedPockets = 0, removedSpecks = 0, removedShadow = 0;

        if (stripGrayPockets) {
            var vis = new bool[w * h];
            for (int p0 = 0; p0 < w * h; p0++) {
                if (vis[p0]) continue;
                int i0 = p0 * 4;
                if (img.B[i0 + 3] <= 40) continue;
                double lum = Lum(img.B, i0);
                int sat = Sat(img.B, i0);
                // The trapped tile bg on druida/guerriero/arciere is a very flat neutral gray (~34-48 lum, sat <= 9)
                if (!(lum >= 30 && lum <= 52 && sat <= 8)) continue;
                var comp = new List<int>();
                var pq = new Queue<int>();
                vis[p0] = true; pq.Enqueue(p0);
                bool touchesBorder = false;
                while (pq.Count > 0) {
                    int cur = pq.Dequeue();
                    comp.Add(cur);
                    int cx = cur % w, cy = cur / w;
                    for (int d = 0; d < 4; d++) {
                        int nx = cx + dx4[d], ny = cy + dy4[d];
                        if (nx < 0 || ny < 0 || nx >= w || ny >= h) { touchesBorder = true; continue; }
                        int np = ny * w + nx;
                        int ni = np * 4;
                        if (img.B[ni + 3] <= 40) { touchesBorder = true; continue; }
                        if (vis[np]) continue;
                        double nl = Lum(img.B, ni);
                        int ns = Sat(img.B, ni);
                        if (nl >= 28 && nl <= 54 && ns <= 9) { vis[np] = true; pq.Enqueue(np); }
                    }
                }
                // Remove only sizable flat gray background blocks that touch transparent air (never tiny armor midtones!)
                if (comp.Count >= 18 && touchesBorder) {
                    foreach (var p in comp) img.B[p * 4 + 3] = 0;
                    removedPockets += comp.Count;
                }
            }
        }

        // 2. Strip flat dark gray ground-shadow slab between/under boots on arciere / tut_boss
        if (stripShadowBottom) {
            int yStart = (int)(h * 0.78);
            for (int y = h - 1; y >= yStart; y--) {
                int rowSolid = 0, rowFlat = 0;
                for (int x = 0; x < w; x++) {
                    int i0 = img.Idx(x, y);
                    if (img.B[i0 + 3] > 40) {
                        rowSolid++;
                        if (Sat(img.B, i0) <= 10 && Lum(img.B, i0) <= 44) rowFlat++;
                    }
                }
                if (rowSolid > 0 && rowFlat >= 6) {
                    for (int x = 0; x < w; x++) {
                        int i0 = img.Idx(x, y);
                        if (img.B[i0 + 3] > 40 && Sat(img.B, i0) <= 9 && Lum(img.B, i0) <= 40) {
                            // Only remove if not strongly surrounded by warm brown/green boot pixels
                            int warm = 0;
                            for (int d = 0; d < 4; d++) {
                                int nx = x + dx4[d], ny = y + dy4[d];
                                if (nx >= 0 && ny >= 0 && nx < w && ny < h) {
                                    int ni = img.Idx(nx, ny);
                                    if (img.B[ni + 3] > 40 && Sat(img.B, ni) >= 14) warm++;
                                }
                            }
                            if (warm == 0) { img.B[i0 + 3] = 0; removedShadow++; }
                        }
                    }
                }
            }
        }

        // 3. Remove tiny isolated floating specks (< 7 px)
        var cvis = new bool[w * h];
        for (int p0 = 0; p0 < w * h; p0++) {
            if (cvis[p0] || img.B[p0 * 4 + 3] <= 40) continue;
            var comp = new List<int>();
            var pq = new Queue<int>();
            cvis[p0] = true; pq.Enqueue(p0);
            while (pq.Count > 0) {
                int cur = pq.Dequeue();
                comp.Add(cur);
                int cx = cur % w, cy = cur / w;
                for (int dy = -1; dy <= 1; dy++) {
                    for (int dx = -1; dx <= 1; dx++) {
                        if (dx == 0 && dy == 0) continue;
                        int nx = cx + dx, ny = cy + dy;
                        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
                        int np = ny * w + nx;
                        if (!cvis[np] && img.B[np * 4 + 3] > 40) { cvis[np] = true; pq.Enqueue(np); }
                    }
                }
            }
            if (comp.Count < 7) {
                foreach (var p in comp) img.B[p * 4 + 3] = 0;
                removedSpecks += comp.Count;
            }
        }

        // 4. Trim tight with 1px transparent padding
        int minX = w, maxX = -1, minY = h, maxY = -1;
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                if (img.B[img.Idx(x, y) + 3] > 30) {
                    if (x < minX) minX = x; if (x > maxX) maxX = x;
                    if (y < minY) minY = y; if (y > maxY) maxY = y;
                }
            }
        }
        if (maxX >= minX) {
            int pad = 1;
            minX = Math.Max(0, minX - pad); minY = Math.Max(0, minY - pad);
            maxX = Math.Min(w - 1, maxX + pad); maxY = Math.Min(h - 1, maxY + pad);
            int nw = maxX - minX + 1, nh = maxY - minY + 1;
            var outImg = new ImgBuf(nw, nh);
            for (int y = 0; y < nh; y++) {
                for (int x = 0; x < nw; x++) {
                    int si2 = img.Idx(minX + x, minY + y);
                    int di2 = outImg.Idx(x, y);
                    outImg.B[di2 + 0] = img.B[si2 + 0];
                    outImg.B[di2 + 1] = img.B[si2 + 1];
                    outImg.B[di2 + 2] = img.B[si2 + 2];
                    outImg.B[di2 + 3] = img.B[si2 + 3];
                }
            }
            SavePng(outImg, path);
            Console.WriteLine("  cleaned " + Path.GetFileName(path) + ": " + w + "x" + h + " -> " + nw + "x" + nh +
                " pockets=" + removedPockets + " shadow=" + removedShadow + " specks=" + removedSpecks);
        }
    }

    // Repair folletto_arciere_d0.png hood hole by copying the intact hood region from folletto_arciere.png
    public static void RepairArcherD0(string dir) {
        string d0Path = Path.Combine(dir, "folletto_arciere_d0.png");
        string srcPath = Path.Combine(dir, "folletto_arciere.png");
        var d0 = LoadImg(d0Path);
        var src = LoadImg(srcPath);
        int filled = 0;
        // Fill ONLY transparent holes strictly inside the upper hood/head area (rows 0..38, cols 14..42)
        // where folletto_arciere has opaque hood pixels aligned horizontally
        int dxOff = (int)Math.Round(ComputeCoreAnchorX(src) - ComputeCoreAnchorX(d0));
        for (int y = 3; y < Math.Min(36, d0.H - 2); y++) {
            for (int x = 14; x < Math.Min(42, d0.W - 2); x++) {
                int di = d0.Idx(x, y);
                if (d0.B[di + 3] > 60) continue;
                // Check if hole is bounded left/right/top/bottom by opaque d0 pixels
                bool hasL = false, hasR = false, hasT = false, hasB = false;
                for (int k = 1; k <= 12; k++) {
                    if (x - k >= 0 && d0.B[d0.Idx(x - k, y) + 3] > 60) hasL = true;
                    if (x + k < d0.W && d0.B[d0.Idx(x + k, y) + 3] > 60) hasR = true;
                    if (y - k >= 0 && d0.B[d0.Idx(x, y - k) + 3] > 60) hasT = true;
                    if (y + k < d0.H && d0.B[d0.Idx(x, y + k) + 3] > 60) hasB = true;
                }
                if (!(hasL && hasR && hasT && hasB)) continue;
                int sx = x + dxOff, sy = y;
                if (sx >= 0 && sx < src.W && sy >= 0 && sy < src.H) {
                    int si = src.Idx(sx, sy);
                    if (src.B[si + 3] > 180) {
                        d0.B[di + 0] = src.B[si + 0];
                        d0.B[di + 1] = src.B[si + 1];
                        d0.B[di + 2] = src.B[si + 2];
                        d0.B[di + 3] = 255;
                        filled++;
                    }
                }
            }
        }
        SavePng(d0, d0Path);
        Console.WriteLine("  repaired folletto_arciere_d0.png hood hole: filled " + filled + " px");
    }
}
"@

Add-Type -TypeDefinition $cs -ReferencedAssemblies System.Drawing

Write-Output "=== Cleaning Rose sprite sheets ==="
[SpriteCleaner]::CleanRoseSheets($Root)

Write-Output "=== Cleaning standalone mob sprites ==="
$spDir = Join-Path $Root "assets\sprites"
[SpriteCleaner]::RepairArcherD0($spDir)

$druids = Get-ChildItem $spDir -Filter "druida_corazzato*.png" | Sort-Object Name
foreach ($f in $druids) { [SpriteCleaner]::CleanStandaloneMob($f.FullName, $false, $true) }

$warriors = Get-ChildItem $spDir -Filter "folletto_guerriero*.png" | Sort-Object Name
foreach ($f in $warriors) { [SpriteCleaner]::CleanStandaloneMob($f.FullName, $false, $true) }

$archers = Get-ChildItem $spDir -Filter "folletto_arciere*.png" | Sort-Object Name
foreach ($f in $archers) { [SpriteCleaner]::CleanStandaloneMob($f.FullName, $true, $true) }

Write-Output "=== Done ==="
