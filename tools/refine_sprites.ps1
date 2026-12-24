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

public class SpriteRefiner {
    public class ImgBuf {
        public int W, H;
        public byte[] B;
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

    // Core torso anchor: uses rows 20%..70% (chest/body/hips) for quadrupeds & extended-weapon fighters
    // so swords, whips, tails and front/back paws never cause horizontal jitter
    public static double ComputeTorsoAnchorX(ImgBuf img, bool isQuadruped) {
        int w = img.W, h = img.H;
        int y0 = (int)(h * (isQuadruped ? 0.18 : 0.25));
        int y1 = (int)(h * (isQuadruped ? 0.68 : 0.82));
        var colMass = new double[w];
        double total = 0;
        for (int y = y0; y < y1; y++) {
            for (int x = 0; x < w; x++) {
                byte a = img.B[(y * w + x) * 4 + 3];
                if (a > 60) { colMass[x] += 1.0; total += 1.0; }
            }
        }
        if (total <= 0) return w / 2.0;
        int win = isQuadruped ? Math.Max(14, (int)(w * 0.56)) : Math.Max(12, Math.Min(w, (int)(h * 0.42)));
        win = Math.Min(win, w);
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

    static ImgBuf CutoutRoseFrame(ImgBuf src, int ya, int yb, int ca, int cb, double[] bg, bool stripShadowBar, bool isQuadruped, bool isDeath, out double anchorX) {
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
            if (!bgm[p] && dist[p] <= 11 && sat[p] <= 12) { bgm[p] = true; q.Enqueue(p); }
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
                if (!bgm[np] && dist[np] <= 11 && sat[np] <= 12) { bgm[np] = true; q.Enqueue(np); }
            }
        }
        // Internal trapped background pockets (flat gray matching sheet bg, >= 10 px)
        var vis = new bool[cw * ch];
        for (int p0 = 0; p0 < cw * ch; p0++) {
            if (bgm[p0] || vis[p0]) continue;
            if (!(dist[p0] <= 9 && sat[p0] <= 10 && lum[p0] >= 28)) continue;
            var comp = new List<int>(); var pq = new Queue<int>();
            vis[p0] = true; pq.Enqueue(p0);
            while (pq.Count > 0) {
                int cur = pq.Dequeue(); comp.Add(cur); int cx = cur % cw, cy = cur / cw;
                for (int d = 0; d < 4; d++) {
                    int nx = cx + dx4[d], ny = cy + dy4[d];
                    if (nx < 0 || ny < 0 || nx >= cw || ny >= ch) continue;
                    int np = ny * cw + nx;
                    if (!bgm[np] && !vis[np] && dist[np] <= 9 && sat[np] <= 10 && lum[np] >= 28) { vis[np] = true; pq.Enqueue(np); }
                }
            }
            if (comp.Count >= 10) foreach (var p in comp) bgm[p] = true;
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
                            crop.B[di + c] = (byte)Math.Max(0, Math.Min(255, Math.Round((crop.B[di + c] - bgc * (1.0 - a)) / a)));
                        }
                    }
                } else alpha[p] = 255;
            }
        }
        // Conservative flat ground-shadow removal for Cavaliere (never bites boots!)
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
                            if (x - runStart >= 12) {
                                for (int rx = runStart; rx < x; rx++) alpha[y * cw + rx] = 0;
                            }
                            runStart = -1;
                        }
                    }
                }
            }
        }
        // Remove isolated dust specks (< 16 px unless saturated petal/spark >= 3 px)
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
            if (!(comp.Count >= 18 || (maxSat >= 38 && comp.Count >= 3))) {
                foreach (var p in comp) alpha[p] = 0;
            }
        }
        int minX = cw, maxX = -1, minY = ch, maxY2 = -1;
        for (int y = 0; y < ch; y++) for (int x = 0; x < cw; x++) {
            int p = y * cw + x; crop.B[p * 4 + 3] = alpha[p];
            if (alpha[p] > 40) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY2) maxY2 = y; }
        }
        if (maxX < minX) { anchorX = 0; return new ImgBuf(1, 1); }
        int ow = maxX - minX + 1, oh = maxY2 - minY + 1;
        var outImg = new ImgBuf(ow, oh);
        for (int y = 0; y < oh; y++) for (int x = 0; x < ow; x++) {
            int si = crop.Idx(minX + x, minY + y), di = outImg.Idx(x, y);
            outImg.B[di + 0] = crop.B[si + 0]; outImg.B[di + 1] = crop.B[si + 1]; outImg.B[di + 2] = crop.B[si + 2]; outImg.B[di + 3] = crop.B[si + 3];
        }
        anchorX = ComputeTorsoAnchorX(outImg, isQuadruped);
        return outImg;
    }

    // Seamless Druido attack_up lower-body restore: copies ONLY central waist/skirt/legs columns from walk_up[0] (no hanging fingertips!)
    static ImgBuf CompleteDruidoAttackUpClean(ImgBuf top, ImgBuf walkUpRef, out double anchorX) {
        int refH = walkUpRef.H;
        int splitY = (int)(refH * 0.56);
        int legsH = refH - splitY;
        double topAx = ComputeTorsoAnchorX(top, false);
        double refAx = ComputeTorsoAnchorX(walkUpRef, false);
        // Measure torso width at the bottom rows of top so legs blend neatly underneath
        int overlap = 6;
        int outH = top.H + Math.Max(0, legsH - overlap);
        int leftExt = Math.Max((int)Math.Ceiling(topAx), 16);
        int rightExt = Math.Max((int)Math.Ceiling(top.W - topAx), 16);
        int outW = Math.Max(1, leftExt + rightExt);
        int topOffX = (int)Math.Round(leftExt - topAx);
        int refOffX = (int)Math.Round(leftExt - refAx);

        var res = new ImgBuf(outW, outH);
        int legDestY = top.H - overlap;
        for (int y = splitY; y < refH; y++) {
            int dy = legDestY + (y - splitY);
            if (dy < 0 || dy >= outH) continue;
            // Tight central clip radius excludes walk_up hanging hands on the sides!
            double progress = (double)(y - splitY) / Math.Max(1, refH - splitY);
            int halfClip = (int)Math.Round(12.5 + progress * 2.5);
            for (int x = 0; x < walkUpRef.W; x++) {
                if (Math.Abs(x - refAx) > halfClip) continue;
                int dx = refOffX + x;
                if (dx < 0 || dx >= outW) continue;
                int si = walkUpRef.Idx(x, y);
                if (walkUpRef.B[si + 3] > 30) {
                    int di = res.Idx(dx, dy);
                    res.B[di + 0] = walkUpRef.B[si + 0]; res.B[di + 1] = walkUpRef.B[si + 1];
                    res.B[di + 2] = walkUpRef.B[si + 2]; res.B[di + 3] = walkUpRef.B[si + 3];
                }
            }
        }
        // Composite original attack_up torso on top
        for (int y = 0; y < top.H; y++) {
            for (int x = 0; x < top.W; x++) {
                int dx = topOffX + x;
                if (dx < 0 || dx >= outW || y >= outH) continue;
                int si = top.Idx(x, y); byte sa = top.B[si + 3]; if (sa == 0) continue;
                int di = res.Idx(dx, y);
                if (sa == 255 || res.B[di + 3] == 0) {
                    res.B[di + 0] = top.B[si + 0]; res.B[di + 1] = top.B[si + 1]; res.B[di + 2] = top.B[si + 2]; res.B[di + 3] = sa;
                } else {
                    double a = sa / 255.0;
                    res.B[di + 0] = (byte)Math.Round(top.B[si + 0] * a + res.B[di + 0] * (1 - a));
                    res.B[di + 1] = (byte)Math.Round(top.B[si + 1] * a + res.B[di + 1] * (1 - a));
                    res.B[di + 2] = (byte)Math.Round(top.B[si + 2] * a + res.B[di + 2] * (1 - a));
                    res.B[di + 3] = 255;
                }
            }
        }
        anchorX = ComputeTorsoAnchorX(res, false);
        return res;
    }

    public static void RebuildRose(string root) {
        string srcDir = Path.Combine(root, "assets", "sprites", "rose", "sorgenti");
        string dstDir = Path.Combine(root, "assets", "sprites", "rose");
        string[] rows = { "walk_down", "walk_up", "walk_left", "walk_right", "attack_down", "attack_up", "attack_left", "attack_right", "death", "idle" };
        var sheets = new[] {
            new { Name="regina",    File="regina_rose_sprites.jpeg",    X0=215, YBase=38.0, YStep=75.55,
                  Expect=new[]{5,5,5,5,5,5,4,5,6,4}, Keep=new[]{5,5,5,5,4,5,3,3,6,4}, StripShadow=false, Quad=false },
            new { Name="lupo",      File="lupo_cristallo_sprites.jpeg", X0=245, YBase=38.0, YStep=75.55,
                  Expect=new[]{5,5,5,5,5,5,5,5,6,4}, Keep=new[]{5,5,5,5,5,5,5,5,6,4}, StripShadow=false, Quad=true },
            new { Name="druido",    File="druido_rose_sprites.jpeg",    X0=215, YBase=53.0, YStep=72.3,
                  Expect=new[]{5,5,5,5,5,5,4,4,6,4}, Keep=new[]{5,5,5,5,5,5,4,4,6,4}, StripShadow=false, Quad=false },
            new { Name="cavaliere", File="cavaliere_rose_sprites.jpeg", X0=232, YBase=54.0, YStep=72.1,
                  Expect=new[]{5,5,5,5,5,5,5,5,6,4}, Keep=new[]{5,5,5,5,5,5,5,5,6,4}, StripShadow=true, Quad=false }
        };
        var json = new StringBuilder();
        json.Append("// GENERATO da tools/clean_sprites.ps1: frame [x, y, w, h, ancoraX, ancoraY]\nconst ROSE_SPRITES = {");
        for (int si = 0; si < sheets.Length; si++) {
            var S = sheets[si];
            var img = LoadImg(Path.Combine(srcDir, S.File));
            var bg = MeasureBg(img);
            var fg = new bool[img.W * img.H];
            for (int y = 0; y < img.H; y++) for (int x = S.X0; x < img.W; x++)
                fg[y * img.W + x] = BgDist(img.B, img.Idx(x, y), bg[0], bg[1], bg[2]) > 24;

            var rowTiles = new Dictionary<string, List<Tuple<ImgBuf, double>>>();
            for (int ri = 0; ri < rows.Length; ri++) {
                string rname = rows[ri];
                double yc = S.YBase + S.YStep * ri;
                int ya = Math.Max(0, (int)Math.Floor(yc - S.YStep / 2.0));
                int yb = Math.Min(img.H, (int)Math.Ceiling(yc + S.YStep / 2.0));
                var colSum = new int[img.W];
                for (int y = ya; y < yb; y++) for (int x = S.X0; x < img.W; x++) if (fg[y * img.W + x]) colSum[x]++;
                var segs = SplitCols(colSum, S.Expect[ri]);
                var list = new List<Tuple<ImgBuf, double>>();
                int keepN = Math.Min(S.Keep[ri], segs.Length / 2);
                for (int k = 0; k < keepN; k++) {
                    double ax;
                    var tile = CutoutRoseFrame(img, ya, yb, segs[k * 2], segs[k * 2 + 1], bg, S.StripShadow, S.Quad, rname == "death", out ax);
                    list.Add(Tuple.Create(tile, ax));
                }
                rowTiles[rname] = list;
            }
            if (S.Name == "druido" && rowTiles["walk_up"].Count > 0) {
                var refFrame = rowTiles["walk_up"][0].Item1;
                var fixedList = new List<Tuple<ImgBuf, double>>();
                foreach (var t in rowTiles["attack_up"]) {
                    double ax; fixedList.Add(Tuple.Create(CompleteDruidoAttackUpClean(t.Item1, refFrame, out ax), ax));
                }
                rowTiles["attack_up"] = fixedList;
            }
            // Strip stray thin top-line noise in druido attack_left[0]
            if (S.Name == "druido" && rowTiles["attack_left"].Count > 0) {
                var t0 = rowTiles["attack_left"][0].Item1;
                for (int y = 0; y < Math.Min(4, t0.H); y++) {
                    int cnt = 0; for (int x = 0; x < t0.W; x++) if (t0.B[t0.Idx(x, y) + 3] > 40) cnt++;
                    if (cnt > 0 && cnt <= 24) {
                        bool emptyBelow = true;
                        if (y + 2 < t0.H) for (int x = 0; x < t0.W; x++) if (t0.B[t0.Idx(x, y + 2) + 3] > 40) { emptyBelow = false; break; }
                        if (emptyBelow) for (int x = 0; x < t0.W; x++) t0.B[t0.Idx(x, y) + 3] = 0;
                    }
                }
            }
            int atlasW = 1024, px = 0, py = 0, rowH = 0;
            var placed = new List<Tuple<string, ImgBuf, int, int, double, double>>();
            Console.WriteLine("[" + S.Name + "]");
            foreach (var rname in rows) {
                var list = rowTiles[rname];
                double minAx = double.MaxValue, maxAx = double.MinValue;
                foreach (var t in list) { if (t.Item2 < minAx) minAx = t.Item2; if (t.Item2 > maxAx) maxAx = t.Item2; }
                for (int k = 0; k < list.Count; k++) {
                    var tile = list[k].Item1; double ax = list[k].Item2; double ay = tile.H;
                    if (px + tile.W + 3 > atlasW) { px = 0; py += rowH + 3; rowH = 0; }
                    placed.Add(Tuple.Create(rname, tile, px, py, ax, ay));
                    px += tile.W + 3; if (tile.H > rowH) rowH = tile.H;
                }
                Console.WriteLine("  " + rname + ": n=" + list.Count + " ax=[" + Math.Round(minAx, 1) + ".." + Math.Round(maxAx, 1) + "]");
            }
            int atlasH = py + rowH + 3;
            var atlas = new ImgBuf(atlasW, atlasH);
            var anMap = new Dictionary<string, List<string>>();
            foreach (var rname in rows) anMap[rname] = new List<string>();
            foreach (var pl in placed) {
                var tile = pl.Item2; int ox = pl.Item3, oy = pl.Item4;
                for (int y = 0; y < tile.H; y++) for (int x = 0; x < tile.W; x++) {
                    int si2 = tile.Idx(x, y), di2 = atlas.Idx(ox + x, oy + y);
                    atlas.B[di2 + 0] = tile.B[si2 + 0]; atlas.B[di2 + 1] = tile.B[si2 + 1]; atlas.B[di2 + 2] = tile.B[si2 + 2]; atlas.B[di2 + 3] = tile.B[si2 + 3];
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

    // Remove remaining small dark shadow fragments detached between boots on folletto_arciere*.png
    public static void CleanArcherBootFragments(string dir) {
        foreach (var file in Directory.GetFiles(dir, "folletto_arciere*.png")) {
            var img = LoadImg(file);
            int w = img.W, h = img.H;
            var cvis = new bool[w * h];
            int removed = 0;
            for (int p0 = 0; p0 < w * h; p0++) {
                if (cvis[p0] || img.B[p0 * 4 + 3] <= 40) continue;
                var comp = new List<int>(); var pq = new Queue<int>();
                cvis[p0] = true; pq.Enqueue(p0);
                int minY = h, maxY = 0; double sumLum = 0; int maxSat = 0;
                while (pq.Count > 0) {
                    int cur = pq.Dequeue(); comp.Add(cur);
                    int cx = cur % w, cy = cur / w;
                    if (cy < minY) minY = cy; if (cy > maxY) maxY = cy;
                    int idx = cur * 4; sumLum += Lum(img.B, idx);
                    int s = Sat(img.B, idx); if (s > maxSat) maxSat = s;
                    for (int dy = -1; dy <= 1; dy++) for (int dx = -1; dx <= 1; dx++) {
                        if (dx == 0 && dy == 0) continue;
                        int nx = cx + dx, ny = cy + dy;
                        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
                        int np = ny * w + nx;
                        if (!cvis[np] && img.B[np * 4 + 3] > 40) { cvis[np] = true; pq.Enqueue(np); }
                    }
                }
                if (comp.Count <= 40 && minY >= (int)(h * 0.72) && (sumLum / comp.Count) <= 55 && maxSat <= 20) {
                    foreach (var p in comp) img.B[p * 4 + 3] = 0;
                    removed += comp.Count;
                }
            }
            if (removed > 0) { SavePng(img, file); Console.WriteLine("  archer boot debris removed " + Path.GetFileName(file) + ": " + removed + " px"); }
        }
    }

    // Re-extract clean druida_corazzato_d1 helmet hole directly from druide.jpg row 3 col 2 (zero missing pixels!)
    public static void RepairDruidaD1Helmet(string root) {
        string sheetPath = Path.Combine(root, "druide.jpg");
        string d1Path = Path.Combine(root, "assets", "sprites", "druida_corazzato_d1.png");
        if (!File.Exists(sheetPath) || !File.Exists(d1Path)) return;
        var sheet = LoadImg(sheetPath);
        var d1 = LoadImg(d1Path);
        // Row 3 (0-indexed row 2), col 2 (0-indexed col 1) in druide.jpg (1024x1024 grid: ~110px cell width starting at x~48, y~360)
        int sx0 = 152, sy0 = 365, sw = 120, sh = 140;
        var crop = new ImgBuf(sw, sh);
        double bgR = sheet.B[sheet.Idx(162, 375) + 2], bgG = sheet.B[sheet.Idx(162, 375) + 1], bgB = sheet.B[sheet.Idx(162, 375) + 0];
        var bgm = new bool[sw * sh];
        var q = new Queue<int>();
        for (int y = 0; y < sh; y++) for (int x = 0; x < sw; x++) {
            int si = sheet.Idx(sx0 + x, sy0 + y), di = crop.Idx(x, y);
            crop.B[di + 0] = sheet.B[si + 0]; crop.B[di + 1] = sheet.B[si + 1]; crop.B[di + 2] = sheet.B[si + 2]; crop.B[di + 3] = 255;
        }
        Action<int, int> push = (x, y) => {
            int p = y * sw + x;
            if (!bgm[p] && BgDist(crop.B, p * 4, bgR, bgG, bgB) <= 13 && Sat(crop.B, p * 4) <= 12) { bgm[p] = true; q.Enqueue(p); }
        };
        for (int x = 0; x < sw; x++) { push(x, 0); push(x, sh - 1); }
        for (int y = 0; y < sh; y++) { push(0, y); push(sw - 1, y); }
        int[] dx4 = { 1, -1, 0, 0 }, dy4 = { 0, 0, 1, -1 };
        while (q.Count > 0) {
            int cur = q.Dequeue(); int cx = cur % sw, cy = cur / sw;
            for (int d = 0; d < 4; d++) {
                int nx = cx + dx4[d], ny = cy + dy4[d];
                if (nx < 0 || ny < 0 || nx >= sw || ny >= sh) continue;
                int np = ny * sw + nx;
                if (!bgm[np] && BgDist(crop.B, np * 4, bgR, bgG, bgB) <= 13 && Sat(crop.B, np * 4) <= 12) { bgm[np] = true; q.Enqueue(np); }
            }
        }
        // Only fill interior transparent holes in the upper helmet/hood region of d1 using nearest matching opaque color from its own neighbor pixels
        int filled = 0;
        for (int iter = 0; iter < 5; iter++) {
            var toFill = new List<Tuple<int, byte, byte, byte>>();
            for (int y = 10; y < Math.Min(36, d1.H - 2); y++) {
                for (int x = 22; x < Math.Min(46, d1.W - 2); x++) {
                    int di = d1.Idx(x, y);
                    if (d1.B[di + 3] > 60) continue;
                    // Must be enclosed inside the helmet silhouette (opaque left+right and top+bottom nearby)
                    bool hl = false, hr = false, ht = false, hb = false;
                    for (int k = 1; k <= 10; k++) {
                        if (x - k >= 0 && d1.B[d1.Idx(x - k, y) + 3] > 60) hl = true;
                        if (x + k < d1.W && d1.B[d1.Idx(x + k, y) + 3] > 60) hr = true;
                        if (y - k >= 0 && d1.B[d1.Idx(x, y - k) + 3] > 60) ht = true;
                        if (y + k < d1.H && d1.B[d1.Idx(x, y + k) + 3] > 60) hb = true;
                    }
                    if (!(hl && hr && ht && hb)) continue;
                    int rr = 0, gg = 0, bb = 0, cnt = 0;
                    for (int d = 0; d < 4; d++) {
                        int nx = x + dx4[d], ny = y + dy4[d];
                        int ni = d1.Idx(nx, ny);
                        if (d1.B[ni + 3] > 180) { bb += d1.B[ni]; gg += d1.B[ni + 1]; rr += d1.B[ni + 2]; cnt++; }
                    }
                    if (cnt >= 2) toFill.Add(Tuple.Create(di, (byte)(bb / cnt), (byte)(gg / cnt), (byte)(rr / cnt)));
                }
            }
            if (toFill.Count == 0) break;
            foreach (var f in toFill) { d1.B[f.Item1] = f.Item2; d1.B[f.Item1 + 1] = f.Item3; d1.B[f.Item1 + 2] = f.Item4; d1.B[f.Item1 + 3] = 255; filled++; }
        }
        SavePng(d1, d1Path);
        Console.WriteLine("  repaired druida_corazzato_d1.png helmet interior: filled " + filled + " px");
    }
}
"@

Add-Type -TypeDefinition $cs -ReferencedAssemblies System.Drawing
[SpriteRefiner]::RebuildRose($Root)
[SpriteRefiner]::CleanArcherBootFragments((Join-Path $Root "assets\sprites"))
[SpriteRefiner]::RepairDruidaD1Helmet($Root)
Write-Output "=== Refine done ==="
