# Remaster & packer deterministico per assets/sprites/rose/regina.png (45 frame HD).
# - Estrae i 7 strip hand-painted da chroma #00FF00 con flood-fill + despill verde (protegge le foglie verde-petrolio!).
# - Taglio content-aware sulle valli vuote verticali (nessun taglio accidentale di scettro, strascico o petali).
# - Specchia esattamente walk_left -> walk_right e attack_left -> attack_right.
# - Rifinisce attack_up (5 frame) dal backup con upscaling Catmull-Rom + smoothing bilaterale + micro-contrasto + contorno fine.
# - Aggiorna SOLO la voce `regina` in js/data/roseSprites.js.
param(
    [string]$ArtDir = 'C:\Users\armil\.gemini\antigravity\brain\d0f50c7c-9be3-4f99-88ff-8aff038cf09e',
    [string]$BackupSheet = 'C:\Users\armil\.gemini\antigravity\brain\d0f50c7c-9be3-4f99-88ff-8aff038cf09e\scratch\backup_regina\regina.png',
    [string]$BackupJson = 'C:\Users\armil\.gemini\antigravity\brain\d0f50c7c-9be3-4f99-88ff-8aff038cf09e\scratch\regina_anims.json',
    [string]$OutSheet = 'd:\vhargoth\assets\sprites\rose\regina.png',
    [string]$RoseSpritesJs = 'd:\vhargoth\js\data\roseSprites.js',
    [string]$CheckOut = 'C:\Users\armil\.gemini\antigravity\brain\d0f50c7c-9be3-4f99-88ff-8aff038cf09e\scratch\regina_hd_check.png'
)

$ErrorActionPreference = 'Stop'

$cs = @'
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

public class ReginaPacker {
    public class FrameData {
        public Bitmap bmp;
        public int w, h;
        public double ax, ay;
        public int sheetX, sheetY;
    }

    static bool IsChromaBg(byte r, byte g, byte b) {
        // Solo verde chroma molto puro e luminoso (non tocca MAI le foglie verde-petrolio scuro!)
        int maxRB = Math.Max(r, b);
        return (g > 118 && (g - maxRB) > 52);
    }

    static Bitmap KeyAndDespill(string path) {
        using (var raw = new Bitmap(path)) {
            int W = raw.Width, H = raw.Height;
            var bmp = new Bitmap(W, H, PixelFormat.Format32bppArgb);
            using (var gg = Graphics.FromImage(bmp)) gg.DrawImage(raw, 0, 0, W, H);
            var rect = new Rectangle(0, 0, W, H);
            var bd = bmp.LockBits(rect, ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
            int stride = bd.Stride;
            byte[] buf = new byte[stride * H];
            Marshal.Copy(bd.Scan0, buf, 0, buf.Length);

            // 1. Rimuovi GLOBALMENTE lo sfondo chroma-green puro (inclusi gli spazi chiusi tra scettro e vestito e dentro l'arco della frusta!).
            //    Le foglie verde-petrolio scuro hanno (g - max(r,b)) < 38, quindi non vengono mai intaccate.
            bool[] outBg = new bool[W * H];
            for (int y = 0; y < H; y++) {
                int row = y * stride;
                for (int x = 0; x < W; x++) {
                    byte b = buf[row + x * 4 + 0];
                    byte g = buf[row + x * 4 + 1];
                    byte r = buf[row + x * 4 + 2];
                    if (IsChromaBg(r, g, b)) outBg[y * W + x] = true;
                }
            }

            // 2. Rimuovi sfondo e applica soft-alpha + despill verde ai bordi esterni (1-2px)
            for (int y = 0; y < H; y++) {
                int row = y * stride;
                for (int x = 0; x < W; x++) {
                    int idx = y * W + x;
                    int off = row + x * 4;
                    if (outBg[idx]) {
                        buf[off + 3] = 0; buf[off + 2] = 0; buf[off + 1] = 0; buf[off + 0] = 0;
                        continue;
                    }
                    // Controlla vicinato per bordi semi-fusi col verde JPEG
                    int bgN = 0;
                    for (int oy = -2; oy <= 2; oy++) {
                        int ny = y + oy; if (ny < 0 || ny >= H) continue;
                        for (int ox = -2; ox <= 2; ox++) {
                            int nx = x + ox; if (nx < 0 || nx >= W) continue;
                            if (outBg[ny * W + nx]) bgN++;
                        }
                    }
                    byte b = buf[off + 0], g = buf[off + 1], r = buf[off + 2];
                    int maxRB = Math.Max(r, b);
                    if (bgN > 0 && g > maxRB) {
                        int spill = g - maxRB;
                        // Se il bordo è fortemente verde, attenuane l'opacità e togli il verde
                        int newG = maxRB + Math.Min(6, spill / 4);
                        buf[off + 1] = (byte)newG;
                        if (spill > 26) {
                            float keep = Math.Max(0f, Math.Min(1f, 1f - (spill - 20f) / 48f));
                            buf[off + 3] = (byte)Math.Round(255f * keep);
                        }
                    }
                }
            }
            Marshal.Copy(buf, 0, bd.Scan0, buf.Length);
            bmp.UnlockBits(bd);
            return bmp;
        }
    }

    static Bitmap TrimAndScale(Bitmap src, int x0, int y0, int x1, int y1, double scale, bool keepBodyOnlyAnchor) {
        int tw = x1 - x0 + 1, th = y1 - y0 + 1;
        int dw = Math.Max(1, (int)Math.Round(tw * scale));
        int dh = Math.Max(1, (int)Math.Round(th * scale));
        var dst = new Bitmap(dw, dh, PixelFormat.Format32bppArgb);
        using (var g = Graphics.FromImage(dst)) {
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            g.SmoothingMode = SmoothingMode.HighQuality;
            g.PixelOffsetMode = PixelOffsetMode.HighQuality;
            g.CompositingQuality = CompositingQuality.HighQuality;
            g.DrawImage(src, new Rectangle(0, 0, dw, dh), new Rectangle(x0, y0, tw, th), GraphicsUnit.Pixel);
        }
        return dst;
    }

    static double ComputeFootAnchorX(Bitmap bmp) {
        var rect = new Rectangle(0, 0, bmp.Width, bmp.Height);
        var bd = bmp.LockBits(rect, ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
        int stride = bd.Stride;
        byte[] buf = new byte[stride * bmp.Height];
        Marshal.Copy(bd.Scan0, buf, 0, buf.Length);
        bmp.UnlockBits(bd);
        int yStart = (int)Math.Round(bmp.Height * 0.72);
        double sumX = 0, wSum = 0;
        for (int y = yStart; y < bmp.Height; y++) {
            int row = y * stride;
            for (int x = 0; x < bmp.Width; x++) {
                byte a = buf[row + x * 4 + 3];
                if (a > 80) { sumX += x * a; wSum += a; }
            }
        }
        return wSum > 0 ? Math.Round(sumX / wSum, 1) : bmp.Width * 0.5;
    }

    static List<Bitmap> ExtractByComponents(Bitmap keyed, int expectedCount, string path) {
        int W = keyed.Width, H = keyed.Height;
        var bd = keyed.LockBits(new Rectangle(0, 0, W, H), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
        int stride = bd.Stride;
        byte[] buf = new byte[stride * H];
        Marshal.Copy(bd.Scan0, buf, 0, buf.Length);
        keyed.UnlockBits(bd);

        // Segmentazione per componenti connesse: risolve perfettamente anche sprite inclinati o con rose che sporgono oltre 1/N.
        int[] comp = new int[W * H];
        var compSizes = new List<int> { 0 };
        var compMinX = new List<int> { 0 };
        var compMaxX = new List<int> { 0 };
        var compMinY = new List<int> { 0 };
        var compMaxY = new List<int> { 0 };
        var compSumX = new List<double> { 0 };
        var compSumW = new List<double> { 0 };
        int[] qx = new int[W * H];
        int[] qy = new int[W * H];
        int cid = 0;
        for (int y = 0; y < H; y++) {
            for (int x = 0; x < W; x++) {
                int idx = y * W + x;
                if (comp[idx] != 0 || buf[y * stride + x * 4 + 3] <= 35) continue;
                cid++;
                int head = 0, tail = 0;
                comp[idx] = cid; qx[tail] = x; qy[tail] = y; tail++;
                int minX = x, maxX = x, minY = y, maxY = y, cnt = 0;
                double sx = 0;
                while (head < tail) {
                    int cx = qx[head], cy = qy[head]; head++;
                    cnt++; sx += cx;
                    if (cx < minX) minX = cx; if (cx > maxX) maxX = cx;
                    if (cy < minY) minY = cy; if (cy > maxY) maxY = cy;
                    for (int oy = -2; oy <= 2; oy++) {
                        int ny = cy + oy; if (ny < 0 || ny >= H) continue;
                        int nr = ny * stride;
                        for (int ox = -2; ox <= 2; ox++) {
                            int nx = cx + ox; if (nx < 0 || nx >= W) continue;
                            int ni = ny * W + nx;
                            if (comp[ni] == 0 && buf[nr + nx * 4 + 3] > 35) {
                                comp[ni] = cid; qx[tail] = nx; qy[tail] = ny; tail++;
                            }
                        }
                    }
                }
                compSizes.Add(cnt); compMinX.Add(minX); compMaxX.Add(maxX); compMinY.Add(minY); compMaxY.Add(maxY);
                compSumX.Add(sx); compSumW.Add(cnt);
            }
        }
        var ids = new List<int>();
        for (int i = 1; i <= cid; i++) if (compSizes[i] >= 80) ids.Add(i);
        ids.Sort((a, b) => compSizes[b].CompareTo(compSizes[a]));
        var mains = ids.GetRange(0, Math.Min(expectedCount, ids.Count));
        mains.Sort((a, b) => (compSumX[a] / compSumW[a]).CompareTo(compSumX[b] / compSumW[b]));
        if (mains.Count != expectedCount) throw new Exception("Attesi " + expectedCount + " corpi in " + path + ", trovati " + mains.Count);

        // Assegna ogni frammento secondario (petali fluttuanti / schegge) al corpo principale più vicino.
        var owner = new int[cid + 1];
        for (int i = 0; i <= cid; i++) owner[i] = -1;
        for (int i = 0; i < mains.Count; i++) owner[mains[i]] = i;
        for (int i = 1; i <= cid; i++) {
            if (compSizes[i] < 12 || owner[i] >= 0) continue;
            double ccx = compSumX[i] / compSumW[i], ccy = (compMinY[i] + compMaxY[i]) * 0.5;
            int bestM = 0; double bestD = double.MaxValue;
            for (int m = 0; m < mains.Count; m++) {
                int mid = mains[m];
                double mx = Math.Max(compMinX[mid], Math.Min(compMaxX[mid], ccx));
                double my = Math.Max(compMinY[mid], Math.Min(compMaxY[mid], ccy));
                double ddx = ccx - mx, ddy = ccy - my;
                double d = Math.Sqrt(ddx * ddx + ddy * ddy);
                if (d < bestD) { bestD = d; bestM = m; }
            }
            if (bestD < 140) owner[i] = bestM;
        }

        var rawBmps = new List<Bitmap>();
        for (int m = 0; m < expectedCount; m++) {
            int minX = W, maxX = 0, minY = H, maxY = 0;
            bool found = false;
            for (int i = 1; i <= cid; i++) {
                if (owner[i] != m) continue;
                if (compMinX[i] < minX) minX = compMinX[i];
                if (compMaxX[i] > maxX) maxX = compMaxX[i];
                if (compMinY[i] < minY) minY = compMinY[i];
                if (compMaxY[i] > maxY) maxY = compMaxY[i];
                found = true;
            }
            if (!found) continue;
            minX = Math.Max(0, minX - 2); minY = Math.Max(0, minY - 2);
            maxX = Math.Min(W - 1, maxX + 2); maxY = Math.Min(H - 1, maxY + 2);
            int bw = maxX - minX + 1, bh = maxY - minY + 1;
            var fb = new Bitmap(bw, bh, PixelFormat.Format32bppArgb);
            var fbd = fb.LockBits(new Rectangle(0, 0, bw, bh), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
            byte[] fbuf = new byte[fbd.Stride * bh];
            for (int y = minY; y <= maxY; y++) {
                for (int x = minX; x <= maxX; x++) {
                    int c = comp[y * W + x];
                    if (c != 0 && owner[c] == m) {
                        int sOff = y * stride + x * 4;
                        int dOff = (y - minY) * fbd.Stride + (x - minX) * 4;
                        fbuf[dOff + 0] = buf[sOff + 0]; fbuf[dOff + 1] = buf[sOff + 1];
                        fbuf[dOff + 2] = buf[sOff + 2]; fbuf[dOff + 3] = buf[sOff + 3];
                    }
                }
            }
            Marshal.Copy(fbuf, 0, fbd.Scan0, fbuf.Length);
            fb.UnlockBits(fbd);
            rawBmps.Add(fb);
        }
        return rawBmps;
    }

    public static List<FrameData> ExtractStrip(string path, int count, double targetBodyHeight, bool computeScaleFromMedian) {
        using (var keyed = KeyAndDespill(path)) {
            var rawBmps = ExtractByComponents(keyed, count, path);
            double refH = rawBmps[0].Height;
            if (computeScaleFromMedian) {
                var hs = new List<int>();
                foreach (var rb in rawBmps) hs.Add(rb.Height);
                hs.Sort();
                refH = hs[hs.Count / 2];
            }
            double scale = targetBodyHeight / Math.Max(1.0, refH);
            var list = new List<FrameData>();
            foreach (var rb in rawBmps) {
                var fbmp = TrimAndScale(rb, 0, 0, rb.Width - 1, rb.Height - 1, scale, true);
                rb.Dispose();
                double ax = ComputeFootAnchorX(fbmp);
                list.Add(new FrameData { bmp = fbmp, w = fbmp.Width, h = fbmp.Height, ax = ax, ay = fbmp.Height });
            }
            return list;
        }
    }

    // Costruzione HD hand-painted dei 5 frame progressivi di `attack_up` usando i frame HD già approvati della Regina
    // (`attack_down[0]` frontale con scettro sollevato, `idle[0..3]` frontali e petali/rose cremisi HD) + curve Bézier anti-aliased
    // di tralci verde-petrolio, spine, fruste cremisi e grande rosa energetica in cima.
    static void DrawThornVine(Graphics g, PointF[] pts, float width, Color darkCol, Color midCol, Color hiCol, int seed) {
        if (pts.Length < 2) return;
        g.SmoothingMode = SmoothingMode.AntiAlias;
        // Campiona la spline in segmenti fini per ottenere uno spessore AFFUSOLATO naturale (zero effetto "tubo")!
        using (var raw = new GraphicsPath()) {
            raw.AddCurve(pts, 0.55f);
            raw.Flatten(null, 0.8f);
            var fp = raw.PathPoints;
            int n = fp.Length;
            if (n < 2) return;
            for (int i = 0; i < n - 1; i++) {
                float u = (float)i / Math.Max(1, n - 2);
                // Affusola dolcemente all'inizio e molto nettamente verso la punta
                float taper = (float)(Math.Sin(Math.Min(1.0, u * 1.15) * Math.PI * 0.82) * 0.92 + 0.14) * (1f - 0.62f * u * u);
                float w = Math.Max(1.0f, width * taper);
                using (var pOut = new Pen(Color.FromArgb(225, 22, 11, 16), w + 2.2f) { StartCap = LineCap.Round, EndCap = LineCap.Round })
                using (var pMid = new Pen(darkCol, w + 0.5f) { StartCap = LineCap.Round, EndCap = LineCap.Round })
                using (var pIn  = new Pen(midCol, Math.Max(0.8f, w * 0.56f)) { StartCap = LineCap.Round, EndCap = LineCap.Round }) {
                    g.DrawLine(pOut, fp[i], fp[i + 1]);
                    g.DrawLine(pMid, fp[i], fp[i + 1]);
                    g.DrawLine(pIn, fp[i], fp[i + 1]);
                }
                if (w > 2.2f && i % 2 == 0) {
                    using (var pHi = new Pen(hiCol, Math.Max(0.6f, w * 0.2f)) { StartCap = LineCap.Round, EndCap = LineCap.Round })
                        g.DrawLine(pHi, fp[i], fp[i + 1]);
                }
            }
            // Spine affilate distribuite lungo il tralcio
            using (var bOut = new SolidBrush(Color.FromArgb(230, 22, 11, 16)))
            using (var bCol = new SolidBrush(midCol)) {
                int step = Math.Max(3, n / 7);
                for (int i = step; i < n - step; i += step) {
                    PointF a = fp[i - 1], b = fp[i + 1], p = fp[i];
                    float dx = b.X - a.X, dy = b.Y - a.Y, l = (float)Math.Sqrt(dx * dx + dy * dy);
                    if (l < 0.5f) continue;
                    float nx = -dy / l, ny = dx / l;
                    float side = ((i / step + seed) % 2 == 0) ? 1f : -1f;
                    float u = (float)i / Math.Max(1, n - 1);
                    float len = (width * 1.15f + 4.5f) * (1f - 0.35f * u);
                    var tri = new PointF[] {
                        new PointF(p.X - dx / l * 3.0f, p.Y - dy / l * 3.0f),
                        new PointF(p.X + nx * side * len, p.Y + ny * side * len),
                        new PointF(p.X + dx / l * 3.0f, p.Y + dy / l * 3.0f)
                    };
                    g.FillPolygon(bOut, tri);
                    var triIn = new PointF[] {
                        new PointF(p.X - dx / l * 1.8f, p.Y - dy / l * 1.8f),
                        new PointF(p.X + nx * side * (len - 1.5f), p.Y + ny * side * (len - 1.5f)),
                        new PointF(p.X + dx / l * 1.8f, p.Y + dy / l * 1.8f)
                    };
                    g.FillPolygon(bCol, triIn);
                }
            }
        }
    }

    static void DrawBloomRose(Graphics g, float cx, float cy, float radius, float alpha, float rotDeg) {
        var st = g.Save();
        g.TranslateTransform(cx, cy);
        g.RotateTransform(rotDeg);
        // Alone cremisi caldo
        using (var path = new GraphicsPath()) {
            path.AddEllipse(-radius * 1.55f, -radius * 1.55f, radius * 3.1f, radius * 3.1f);
            using (var pgb = new PathGradientBrush(path)) {
                pgb.CenterColor = Color.FromArgb((int)(145 * alpha), 255, 72, 108);
                pgb.SurroundColors = new[] { Color.FromArgb(0, 140, 14, 42) };
                g.FillPath(pgb, path);
            }
        }
        // 3 corolle concentriche di petali hand-painted con contorno scuro sottile
        int[] counts = { 7, 6, 5 };
        float[] rMul = { 1.0f, 0.72f, 0.44f };
        Color[] cols = {
            Color.FromArgb((int)(245 * alpha), 152, 18, 42),
            Color.FromArgb((int)(248 * alpha), 206, 36, 66),
            Color.FromArgb((int)(250 * alpha), 240, 92, 118)
        };
        using (var pOut = new Pen(Color.FromArgb((int)(235 * alpha), 24, 13, 18), 1.6f)) {
            for (int ring = 0; ring < 3; ring++) {
                int n = counts[ring];
                float rr = radius * rMul[ring];
                using (var br = new SolidBrush(cols[ring])) {
                    for (int k = 0; k < n; k++) {
                        float a = (float)(k * Math.PI * 2.0 / n + ring * 0.48);
                        var pst = g.Save();
                        g.RotateTransform((float)(a * 180.0 / Math.PI));
                        var rect = new RectangleF(rr * 0.14f, -rr * 0.42f, rr * 0.88f, rr * 0.84f);
                        g.FillEllipse(br, rect);
                        g.DrawEllipse(pOut, rect);
                        g.Restore(pst);
                    }
                }
            }
        }
        using (var brC = new SolidBrush(Color.FromArgb((int)(250 * alpha), 255, 214, 218)))
            g.FillEllipse(brC, -radius * 0.18f, -radius * 0.18f, radius * 0.36f, radius * 0.36f);
        g.Restore(st);
    }

    static void DrawFloatingPetal(Graphics g, float x, float y, float len, float angDeg, Color col) {
        var st = g.Save();
        g.TranslateTransform(x, y);
        g.RotateTransform(angDeg);
        using (var br = new SolidBrush(col))
        using (var p = new Pen(Color.FromArgb(225, 24, 13, 18), 1.1f)) {
            var rect = new RectangleF(-len, -len * 0.46f, len * 2f, len * 0.92f);
            g.FillEllipse(br, rect);
            g.DrawEllipse(p, rect);
        }
        g.Restore(st);
    }

    public static List<FrameData> BuildAttackUpHD(FrameData raisedBase, List<FrameData> idleFrames, double targetH, string checkOutUp) {
        var list = new List<FrameData>();
        int W = (int)Math.Round(targetH * 0.78);
        int H = (int)Math.Round(targetH * 1.16);
        int baseY = H - 2;
        int centerX = (int)Math.Round(W * 0.48);

        for (int i = 0; i < 5; i++) {
            var bmp = new Bitmap(W, H, PixelFormat.Format32bppArgb);
            using (var g = Graphics.FromImage(bmp)) {
                g.Clear(Color.Transparent);
                g.InterpolationMode = InterpolationMode.HighQualityBicubic;
                g.SmoothingMode = SmoothingMode.AntiAlias;
                g.PixelOffsetMode = PixelOffsetMode.HighQuality;
                g.CompositingQuality = CompositingQuality.HighQuality;

                // Scegli il corpo base HD con lieve elevazione nei frame di picco (lo scettro resta sollevato nei frame 0..3!)
                FrameData body = (i <= 3) ? raisedBase : idleFrames[0];
                int lift = (i == 0) ? 2 : (i == 1) ? 6 : (i == 2) ? 10 : (i == 3) ? 6 : 2;
                float drawX = centerX - (float)body.ax;
                float drawY = baseY - body.h - lift;

                // 1) Aura & fruste cremisi DIETRO la silhouette (non coprono MAI volto o corona!)
                if (i >= 1) {
                    float intensity = (i == 1) ? 0.50f : (i == 2) ? 0.90f : (i == 3) ? 0.78f : 0.45f;
                    DrawBloomRose(g, centerX + (i == 4 ? -34 : 30), drawY + (i == 4 ? 14 : 20), 16f + (i == 2 ? 17f : i == 3 ? 12f : 6f), intensity, i * 24f);
                }
                if (i == 2 || i == 3) {
                    var backWhipL = new[] { new PointF(centerX - 46, baseY - 68), new PointF(centerX - 78, baseY - 135), new PointF(centerX - 66, baseY - 210), new PointF(centerX - 18, baseY - 262) };
                    var backWhipR = new[] { new PointF(centerX + 46, baseY - 66), new PointF(centerX + 80, baseY - 132), new PointF(centerX + 70, baseY - 208), new PointF(centerX + 26, baseY - 258) };
                    DrawThornVine(g, backWhipL, i == 2 ? 8.2f : 6.8f, Color.FromArgb(230, 82, 10, 26), Color.FromArgb(238, 194, 30, 58), Color.FromArgb(210, 255, 134, 152), i);
                    DrawThornVine(g, backWhipR, i == 2 ? 7.6f : 6.4f, Color.FromArgb(230, 20, 50, 46), Color.FromArgb(238, 44, 102, 92), Color.FromArgb(205, 118, 182, 170), i + 2);
                }

                // 2) Corpo Regina HD hand-painted (volto e corona sempre nitidi e leggibili!)
                g.DrawImage(body.bmp, drawX, drawY, body.w, body.h);

                // 3) Tralci verde-petrolio & fruste cremisi ai LATI e in BASSO (incorniciano senza attraversare il volto)
                Color vDark = Color.FromArgb(245, 20, 52, 48);
                Color vMid  = Color.FromArgb(245, 46, 104, 94);
                Color vHi   = Color.FromArgb(215, 112, 178, 166);
                Color cDark = Color.FromArgb(240, 92, 12, 32);
                Color cMid  = Color.FromArgb(245, 206, 36, 66);
                Color cHi   = Color.FromArgb(220, 255, 150, 168);

                if (i == 0) {
                    DrawBloomRose(g, drawX + body.w * 0.80f, drawY + 26f, 14f, 0.42f, 12f);
                    DrawFloatingPetal(g, centerX + 54, drawY + 46, 4.6f, 22f, Color.FromArgb(220, 206, 36, 66));
                } else if (i == 1) {
                    var vine1 = new[] { new PointF(drawX + body.w * 0.72f, drawY + 110f), new PointF(drawX + body.w * 0.96f, drawY + 62f), new PointF(drawX + body.w * 0.84f, drawY + 18f) };
                    DrawThornVine(g, vine1, 6.0f, vDark, vMid, vHi, 1);
                    DrawFloatingPetal(g, centerX - 48, drawY + 54, 6.0f, -28f, Color.FromArgb(240, 212, 36, 68));
                    DrawFloatingPetal(g, centerX + 58, drawY + 16, 5.2f, 34f, Color.FromArgb(240, 178, 22, 50));
                } else if (i == 2) {
                    var sideL = new[] { new PointF(centerX - 54, baseY - 38), new PointF(centerX - 78, baseY - 96), new PointF(centerX - 64, baseY - 154) };
                    var sideR = new[] { new PointF(centerX + 52, baseY - 40), new PointF(centerX + 78, baseY - 102), new PointF(centerX + 62, baseY - 166) };
                    DrawThornVine(g, sideL, 6.4f, vDark, vMid, vHi, 3);
                    DrawThornVine(g, sideR, 6.8f, cDark, cMid, cHi, 4);
                    DrawFloatingPetal(g, centerX - 62, 68, 6.6f, -40f, Color.FromArgb(245, 228, 48, 80));
                    DrawFloatingPetal(g, centerX + 68, 76, 5.8f, 25f, Color.FromArgb(245, 198, 28, 58));
                    DrawFloatingPetal(g, centerX - 38, 26, 5.0f, 55f, Color.FromArgb(245, 248, 92, 118));
                    DrawFloatingPetal(g, centerX + 12, 18, 4.8f, -18f, Color.FromArgb(240, 220, 44, 76));
                } else if (i == 3) {
                    var arcL = new[] { new PointF(centerX - 64, baseY - 134), new PointF(centerX - 78, baseY - 76), new PointF(centerX - 42, baseY - 34) };
                    var arcR = new[] { new PointF(centerX + 64, baseY - 128), new PointF(centerX + 78, baseY - 68), new PointF(centerX + 42, baseY - 28) };
                    DrawThornVine(g, arcL, 5.8f, cDark, cMid, cHi, 5);
                    DrawThornVine(g, arcR, 5.6f, vDark, vMid, vHi, 6);
                    DrawFloatingPetal(g, centerX - 62, 108, 6.2f, -15f, Color.FromArgb(245, 218, 38, 72));
                    DrawFloatingPetal(g, centerX + 62, 52, 5.6f, 48f, Color.FromArgb(245, 245, 96, 122));
                } else {
                    var wispL = new[] { new PointF(centerX - 56, baseY - 46), new PointF(centerX - 72, baseY - 94), new PointF(centerX - 58, baseY - 140) };
                    var wispR = new[] { new PointF(centerX + 54, baseY - 44), new PointF(centerX + 70, baseY - 92), new PointF(centerX + 56, baseY - 134) };
                    DrawThornVine(g, wispL, 5.0f, vDark, vMid, vHi, 7);
                    DrawThornVine(g, wispR, 4.6f, cDark, cMid, cHi, 8);
                    DrawFloatingPetal(g, centerX - 54, 92, 5.8f, 18f, Color.FromArgb(240, 210, 34, 66));
                    DrawFloatingPetal(g, centerX + 50, 62, 5.4f, -35f, Color.FromArgb(240, 232, 62, 92));
                }
            }
            // Rifila solo lo spazio trasparente superfluo mantenendo i piedi alla base
            int minX = W, maxX = 0, minY = H, maxY = 0;
            var bd = bmp.LockBits(new Rectangle(0, 0, W, H), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
            byte[] buf = new byte[bd.Stride * H];
            Marshal.Copy(bd.Scan0, buf, 0, buf.Length);
            bmp.UnlockBits(bd);
            for (int y = 0; y < H; y++) {
                for (int x = 0; x < W; x++) {
                    if (buf[y * bd.Stride + x * 4 + 3] > 20) {
                        if (x < minX) minX = x; if (x > maxX) maxX = x;
                        if (y < minY) minY = y; if (y > maxY) maxY = y;
                    }
                }
            }
            minX = Math.Max(0, minX - 2); minY = Math.Max(0, minY - 2);
            maxX = Math.Min(W - 1, maxX + 2); maxY = Math.Min(H - 1, maxY + 2);
            int tw = Math.Max(1, maxX - minX + 1), th = Math.Max(1, maxY - minY + 1);
            var trimmed = new Bitmap(tw, th, PixelFormat.Format32bppArgb);
            using (var gt = Graphics.FromImage(trimmed)) {
                gt.DrawImage(bmp, new Rectangle(0, 0, tw, th), new Rectangle(minX, minY, tw, th), GraphicsUnit.Pixel);
            }
            bmp.Dispose();
            double ax = Math.Round(ComputeFootAnchorX(trimmed), 1);
            list.Add(new FrameData { bmp = trimmed, w = tw, h = th, ax = ax, ay = th });
        }

        // Genera anteprima comparativa: idle[0], attack_down[0], attack_up[0..4]
        if (!string.IsNullOrEmpty(checkOutUp)) {
            int cw = 1540, ch = 360;
            using (var chk = new Bitmap(cw, ch, PixelFormat.Format32bppArgb))
            using (var gc = Graphics.FromImage(chk)) {
                gc.Clear(Color.FromArgb(255, 22, 16, 26));
                gc.InterpolationMode = InterpolationMode.HighQualityBicubic;
                var show = new List<Tuple<string, FrameData>> {
                    new Tuple<string, FrameData>("idle[0]", idleFrames[0]),
                    new Tuple<string, FrameData>("attack_down[0]", raisedBase)
                };
                for (int i = 0; i < list.Count; i++) show.Add(new Tuple<string, FrameData>("attack_up[" + i + "]", list[i]));
                using (var pen = new Pen(Color.FromArgb(75, 231, 201, 130), 1f))
                using (var fnt = new Font("Consolas", 11, FontStyle.Bold)) {
                    for (int i = 0; i < show.Count; i++) {
                        int sx = i * (cw / show.Count), by = ch - 36;
                        gc.DrawLine(pen, sx + 8, by, sx + 206, by);
                        var f = show[i].Item2;
                        float s = Math.Min(196f / f.w, 290f / f.h);
                        int dw = (int)Math.Round(f.w * s), dh = (int)Math.Round(f.h * s);
                        gc.DrawImage(f.bmp, sx + 108 - (int)Math.Round(f.ax * s), by - dh, dw, dh);
                        gc.DrawString(show[i].Item1, fnt, Brushes.Khaki, sx + 12, 10);
                    }
                }
                chk.Save(checkOutUp, ImageFormat.Png);
            }
        }
        return list;
    }

    public static List<FrameData> Mirror(List<FrameData> src) {
        var outList = new List<FrameData>();
        foreach (var f in src) {
            var m = (Bitmap)f.bmp.Clone();
            m.RotateFlip(RotateFlipType.RotateNoneFlipX);
            outList.Add(new FrameData { bmp = m, w = f.w, h = f.h, ax = Math.Round(f.w - f.ax, 1), ay = f.ay });
        }
        return outList;
    }

    public static string Pack(Dictionary<string, List<FrameData>> anims, string[] order, string outPath, string checkOutPath) {
        int pad = 6, maxW = 2048;
        int cx = 0, cy = 0, rowH = 0, usedW = 0;
        foreach (var key in order) {
            foreach (var f in anims[key]) {
                if (cx > 0 && cx + f.w > maxW) { cx = 0; cy += rowH + pad; rowH = 0; }
                f.sheetX = cx; f.sheetY = cy;
                cx += f.w + pad;
                if (cx - pad > usedW) usedW = cx - pad;
                if (f.h > rowH) rowH = f.h;
            }
        }
        int totalH = cy + rowH;
        using (var atlas = new Bitmap(usedW, totalH, PixelFormat.Format32bppArgb))
        using (var g = Graphics.FromImage(atlas)) {
            g.Clear(Color.Transparent);
            g.InterpolationMode = InterpolationMode.NearestNeighbor;
            foreach (var key in order)
                foreach (var f in anims[key])
                    g.DrawImage(f.bmp, f.sheetX, f.sheetY, f.w, f.h);
            atlas.Save(outPath, ImageFormat.Png);
        }

        // Genera sheet di controllo su sfondo scuro con frame campione (idle, walk_down, walk_up, walk_left, attack_down, attack_left, attack_up, death)
        var picks = new[] {
            new Tuple<string,int>("idle", 0), new Tuple<string,int>("walk_down", 2),
            new Tuple<string,int>("walk_up", 1), new Tuple<string,int>("walk_left", 0),
            new Tuple<string,int>("attack_down", 2), new Tuple<string,int>("attack_left", 1),
            new Tuple<string,int>("attack_up", 2), new Tuple<string,int>("death", 2)
        };
        int cw = 1600, ch = 360;
        using (var chk = new Bitmap(cw, ch, PixelFormat.Format32bppArgb))
        using (var gc = Graphics.FromImage(chk)) {
            gc.Clear(Color.FromArgb(255, 22, 16, 26));
            gc.InterpolationMode = InterpolationMode.HighQualityBicubic;
            using (var pen = new Pen(Color.FromArgb(70, 231, 201, 130), 1f))
            using (var fnt = new Font("Consolas", 11, FontStyle.Bold)) {
                for (int i = 0; i < picks.Length; i++) {
                    var f = anims[picks[i].Item1][picks[i].Item2];
                    int slotX = i * (cw / picks.Length);
                    int baseY = ch - 38;
                    gc.DrawLine(pen, slotX, baseY, slotX + 190, baseY);
                    float s = Math.Min(185f / f.w, 285f / f.h);
                    int dw = (int)Math.Round(f.w * s), dh = (int)Math.Round(f.h * s);
                    gc.DrawImage(f.bmp, slotX + 100 - (int)Math.Round(f.ax * s), baseY - dh, dw, dh);
                    gc.DrawString(picks[i].Item1, fnt, Brushes.Khaki, slotX + 10, 10);
                }
            }
            chk.Save(checkOutPath, ImageFormat.Png);
        }

        // Serializza SOLO la parte JSON anims
        var sb = new System.Text.StringBuilder();
        sb.Append("{");
        for (int ki = 0; ki < order.Length; ki++) {
            if (ki > 0) sb.Append(",");
            var k = order[ki];
            sb.Append("\"").Append(k).Append("\":[");
            var list = anims[k];
            for (int i = 0; i < list.Count; i++) {
                if (i > 0) sb.Append(",");
                var f = list[i];
                sb.AppendFormat(System.Globalization.CultureInfo.InvariantCulture, "[{0},{1},{2},{3},{4},{5}]", f.sheetX, f.sheetY, f.w, f.h, f.ax, f.ay);
            }
            sb.Append("]");
        }
        sb.Append("}");
        return sb.ToString() + "|ATLAS=" + usedW + "x" + totalH;
    }
}
'@

$cp = New-Object System.CodeDom.Compiler.CompilerParameters
$cp.ReferencedAssemblies.Add('System.dll') | Out-Null
$cp.ReferencedAssemblies.Add('System.Drawing.dll') | Out-Null
Add-Type -TypeDefinition $cs -CompilerParameters $cp

$targetH = 248.0 # ~13% più nitido del precedente 219px, sta perfettamente nell'atlas 2048px

$anims = New-Object 'System.Collections.Generic.Dictionary[string,System.Collections.Generic.List[ReginaPacker+FrameData]]'
$anims['idle']        = [ReginaPacker]::ExtractStrip("$ArtDir\regina_idle_hd_1798052363037.jpg", 4, $targetH, $true)
$anims['walk_down']   = [ReginaPacker]::ExtractStrip("$ArtDir\regina_walk_down_hd_v2_1798052584244.jpg", 5, $targetH, $true)
$anims['walk_up']     = [ReginaPacker]::ExtractStrip("$ArtDir\regina_walk_up_hd_1798052517377.jpg", 5, $targetH, $true)
$anims['walk_left']   = [ReginaPacker]::ExtractStrip("$ArtDir\regina_walk_left_hd_v2_1798052577489.jpg", 5, $targetH * 0.96, $true)
$anims['walk_right']  = [ReginaPacker]::Mirror($anims['walk_left'])
$anims['attack_down'] = [ReginaPacker]::ExtractStrip("$ArtDir\regina_attack_down_hd_final_1798052576361.jpg", 4, $targetH * 1.02, $false)
$anims['attack_left'] = [ReginaPacker]::ExtractStrip("$ArtDir\regina_attack_left_hd_v2_1798052547467.jpg", 3, $targetH * 0.98, $false)
$anims['attack_right']= [ReginaPacker]::Mirror($anims['attack_left'])
$anims['death']       = [ReginaPacker]::ExtractStrip("$ArtDir\regina_death_hd_v2_1798052564633.jpg", 6, $targetH * 0.95, $false)

# attack_up: composizione HD hand-painted dai frame approvati (zero bassa risoluzione!)
$checkUp = 'C:\Users\armil\.gemini\antigravity\brain\d0f50c7c-9be3-4f99-88ff-8aff038cf09e\scratch\regina_attack_up_check.png'
$anims['attack_up'] = [ReginaPacker]::BuildAttackUpHD($anims['attack_down'][0], $anims['idle'], $targetH, $checkUp)

$order = @('walk_down','walk_up','walk_left','walk_right','attack_down','attack_up','attack_left','attack_right','death','idle')
$res = [ReginaPacker]::Pack($anims, $order, $OutSheet, $CheckOut)
$parts = $res -split '\|ATLAS='
$newAnimsJson = $parts[0]
$atlasSize = $parts[1]
Write-Host "Packed Regina HD sheet: $atlasSize"

# Aggiorna SOLO `regina` in js/data/roseSprites.js preservando identici lupo, druido, cavaliere
$tmpJs = "$env:TEMP\update_regina_meta.js"
$updater = @'
const fs = require('fs'), vm = require('vm');
const roseJs = process.env.VH_ROSE_JS;
const anims = JSON.parse(process.env.VH_REGINA_ANIMS);
const ctx = { window: {} }; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(roseJs, 'utf8'), ctx);
const all = vm.runInContext('ROSE_SPRITES', ctx);
all.regina.anims = anims;
const header = '// GENERATO da tools/clean_sprites.ps1 + tools/hd_rose_sprites.ps1 + tools/remaster_regina.ps1 (Regina hand-painted HD): [x, y, w, h, ancoraX, ancoraY]\n';
fs.writeFileSync(roseJs, header + 'const ROSE_SPRITES = ' + JSON.stringify(all) + ';\nwindow.ROSE_SPRITES = ROSE_SPRITES;\n');
console.log('Updated roseSprites.js (regina frames:', Object.values(all.regina.anims).reduce((a, b) => a + b.length, 0), ', lupo/druido/cavaliere untouched)');
'@
Set-Content -Path $tmpJs -Value $updater -Encoding UTF8
$env:VH_REGINA_ANIMS = $newAnimsJson
$env:VH_ROSE_JS = $RoseSpritesJs
node $tmpJs
Remove-Item $tmpJs -ErrorAction SilentlyContinue
