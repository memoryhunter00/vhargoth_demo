# Vargoth - Cavaliere delle Rose 1.6x Crisp HD Visual Enhancement
# Enhances visual clarity, ink-edge smoothness, armor/crimson micro-contrast, and resolution
# WITHOUT altering proportions, cutouts, silhouettes, displayed scale (~92.4px idle), or hitboxes.
# Reads strictly from scratch backup cavaliere_v2_clean.png + original v2 rects,
# updates ONLY ROSE_SPRITES.cavaliere in js/data/roseSprites.js (single non-shadowed declaration).
param(
    [string]$BackupPng = 'C:\Users\armil\.gemini\antigravity\brain\d0f50c7c-9be3-4f99-88ff-8aff038cf09e\scratch\backup_cavaliere\cavaliere_v2_clean.png',
    [string]$V2AnimsJson = 'C:\Users\armil\.gemini\antigravity\brain\d0f50c7c-9be3-4f99-88ff-8aff038cf09e\scratch\backup_cavaliere\cavaliere_v2_anims.json',
    [string]$OutPng = 'd:\vhargoth\assets\sprites\rose\cavaliere.png',
    [string]$ComparePng = 'C:\Users\armil\.gemini\antigravity\brain\d0f50c7c-9be3-4f99-88ff-8aff038cf09e\scratch\cavaliere_hd_polish_compare.png',
    [string]$All50Png = 'C:\Users\armil\.gemini\antigravity\brain\d0f50c7c-9be3-4f99-88ff-8aff038cf09e\scratch\cavaliere_hd_polish_all50_light.png',
    [double]$Scale = 1.6
)
$ErrorActionPreference = 'Stop'

$cs = @'
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;

public class CavHdFrame {
    public string Anim;
    public int Index;
    public int SrcX, SrcY, SrcW, SrcH;
    public double OldAx, OldAy;
    public Bitmap SrcBmp;
    public Bitmap OutBmp;
    public int OutX, OutY, OutW, OutH;
    public double NewAx, NewAy;
}

public static class CavHdEnhancer {
    static double Clamp01(double v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
    static byte ClampB(double v) { return v <= 0 ? (byte)0 : (v >= 255 ? (byte)255 : (byte)Math.Round(v)); }

    // Premultiplied-alpha HighQualityBicubic resize to eliminate dark/white edge bleeding
    static Bitmap UpsamplePremul(Bitmap src, double scale) {
        int sw = src.Width, sh = src.Height;
        int dw = Math.Max(4, (int)Math.Round(sw * scale));
        int dh = Math.Max(4, (int)Math.Round(sh * scale));

        // Convert to premultiplied buffer
        Bitmap psrc = new Bitmap(sw, sh, PixelFormat.Format32bppPArgb);
        using (Graphics g = Graphics.FromImage(psrc)) {
            g.Clear(Color.Transparent);
            g.CompositingMode = CompositingMode.SourceCopy;
            g.DrawImage(src, 0, 0, sw, sh);
        }

        Bitmap pdst = new Bitmap(dw, dh, PixelFormat.Format32bppPArgb);
        using (Graphics g = Graphics.FromImage(pdst)) {
            g.Clear(Color.Transparent);
            g.CompositingQuality = CompositingQuality.HighQuality;
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            g.SmoothingMode = SmoothingMode.HighQuality;
            g.PixelOffsetMode = PixelOffsetMode.HighQuality;
            using (ImageAttributes ia = new ImageAttributes()) {
                ia.SetWrapMode(WrapMode.TileFlipXY);
                g.DrawImage(psrc, new Rectangle(0, 0, dw, dh), 0, 0, sw, sh, GraphicsUnit.Pixel, ia);
            }
        }
        psrc.Dispose();

        // Unpremultiply cleanly into straight ARGB
        Bitmap dst = new Bitmap(dw, dh, PixelFormat.Format32bppArgb);
        using (Graphics g = Graphics.FromImage(dst)) {
            g.Clear(Color.Transparent);
            g.CompositingMode = CompositingMode.SourceCopy;
            g.DrawImage(pdst, 0, 0, dw, dh);
        }
        pdst.Dispose();
        return dst;
    }

    // Alpha-aware bilateral filter to smooth crunchy pixel-step noise while keeping ink edges razor sharp
    static void BilateralDenoise(double[] r, double[] g, double[] b, double[] a, int w, int h,
                                 out double[] ro, out double[] go, out double[] bo, int rad, double sigmaS, double sigmaR) {
        int n = w * h;
        ro = new double[n]; go = new double[n]; bo = new double[n];
        double invS2 = 1.0 / (2.0 * sigmaS * sigmaS);
        double invR2 = 1.0 / (2.0 * sigmaR * sigmaR);
        double[] swTab = new double[(rad * 2 + 1) * (rad * 2 + 1)];
        for (int dy = -rad; dy <= rad; dy++)
            for (int dx = -rad; dx <= rad; dx++)
                swTab[(dy + rad) * (rad * 2 + 1) + (dx + rad)] = Math.Exp(-(dx * dx + dy * dy) * invS2);

        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int idx = y * w + x;
                if (a[idx] < 0.02) { ro[idx] = r[idx]; go[idx] = g[idx]; bo[idx] = b[idx]; continue; }
                double cr = r[idx], cg = g[idx], cb = b[idx];
                double sr = 0, sg = 0, sb = 0, wsum = 0;
                int y0 = Math.Max(0, y - rad), y1 = Math.Min(h - 1, y + rad);
                int x0 = Math.Max(0, x - rad), x1 = Math.Min(w - 1, x + rad);
                for (int ny = y0; ny <= y1; ny++) {
                    int row = ny * w;
                    int syOff = (ny - y + rad) * (rad * 2 + 1);
                    for (int nx = x0; nx <= x1; nx++) {
                        int nidx = row + nx;
                        double na = a[nidx];
                        if (na < 0.25) continue;
                        double dr = r[nidx] - cr, dg = g[nidx] - cg, db = b[nidx] - cb;
                        double d2 = dr * dr + dg * dg + db * db;
                        double wt = swTab[syOff + (nx - x + rad)] * Math.Exp(-d2 * invR2) * na;
                        sr += r[nidx] * wt; sg += g[nidx] * wt; sb += b[nidx] * wt; wsum += wt;
                    }
                }
                if (wsum > 1e-6) { ro[idx] = sr / wsum; go[idx] = sg / wsum; bo[idx] = sb / wsum; }
                else { ro[idx] = cr; go[idx] = cg; bo[idx] = cb; }
            }
        }
    }

    // Separable Gaussian blur for multi-radius unsharp clarity (premultiplied alpha weighted)
    static void BoxBlurWeighted(double[] src, double[] a, int w, int h, int rad, out double[] dst) {
        int n = w * h;
        double[] tmp = new double[n];
        double[] ta = new double[n];
        for (int y = 0; y < h; y++) {
            int row = y * w;
            for (int x = 0; x < w; x++) {
                double sv = 0, sw = 0;
                int x0 = Math.Max(0, x - rad), x1 = Math.Min(w - 1, x + rad);
                for (int nx = x0; nx <= x1; nx++) {
                    double aw = a[row + nx];
                    sv += src[row + nx] * aw;
                    sw += aw;
                }
                tmp[row + x] = sw > 1e-6 ? sv / sw : src[row + x];
                ta[row + x] = sw / (x1 - x0 + 1);
            }
        }
        dst = new double[n];
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                double sv = 0, sw = 0;
                int y0 = Math.Max(0, y - rad), y1 = Math.Min(h - 1, y + rad);
                for (int ny = y0; ny <= y1; ny++) {
                    int idx = ny * w + x;
                    double aw = ta[idx];
                    sv += tmp[idx] * aw;
                    sw += aw;
                }
                dst[y * w + x] = sw > 1e-6 ? sv / sw : tmp[y * w + x];
            }
        }
    }

    // Smooth silhouette alpha slightly with a tiny 3x3 weighted filter + crisp dark-ink S-curve ramp
    // Eliminates jagged stair-steps while keeping edge tightness and zero white halos.
    static void RefineAlphaAndContour(double[] r, double[] g, double[] b, double[] a, int w, int h,
                                      out double[] aOut) {
        int n = w * h;
        aOut = new double[n];
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int idx = y * w + x;
                double sum = a[idx] * 4.0, wsum = 4.0;
                for (int dy = -1; dy <= 1; dy++) {
                    int ny = y + dy;
                    if (ny < 0 || ny >= h) continue;
                    for (int dx = -1; dx <= 1; dx++) {
                        int nx = x + dx;
                        if (nx < 0 || nx >= w || (dx == 0 && dy == 0)) continue;
                        double wt = (dx == 0 || dy == 0) ? 1.35 : 0.7;
                        sum += a[ny * w + nx] * wt;
                        wsum += wt;
                    }
                }
                double sm = sum / wsum;
                // Gentle crisp ramp around 0.44..0.60 so silhouette edge is razor clean & anti-aliased
                double av;
                if (a[idx] > 0.96 && sm > 0.85) av = 1.0;
                else if (sm < 0.08 && a[idx] < 0.14) av = 0.0;
                else {
                    // Blend lightly with smoothed alpha, then tighten transition
                    double m = a[idx] * 0.45 + sm * 0.55;
                    av = Clamp01((m - 0.18) / 0.58);
                    // Smoothstep
                    av = av * av * (3.0 - 2.0 * av);
                    if (av < 0.06) av = 0.0;
                    else if (av > 0.97) av = 1.0;
                }
                aOut[idx] = av;
            }
        }
    }

    static Bitmap EnhanceFrame(Bitmap raw, double scale, out int cropMinX, out int cropMinY, out int cropBw, out int cropBh) {
        Bitmap up = UpsamplePremul(raw, scale);
        int w = up.Width, h = up.Height, n = w * h;
        BitmapData bd = up.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
        int st = bd.Stride;
        byte[] buf = new byte[st * h];
        Marshal.Copy(bd.Scan0, buf, 0, buf.Length);

        double[] r = new double[n], g = new double[n], b = new double[n], a = new double[n];
        for (int y = 0; y < h; y++) {
            int row = y * w;
            for (int x = 0; x < w; x++) {
                int i = y * st + x * 4;
                b[row + x] = buf[i];
                g[row + x] = buf[i + 1];
                r[row + x] = buf[i + 2];
                a[row + x] = buf[i + 3] / 255.0;
            }
        }

        // 1) Gentle edge-preserving bilateral denoise to smooth jagged upsample noise while preserving armor rivets/texture
        double[] dr, dg, db;
        BilateralDenoise(r, g, b, a, w, h, out dr, out dg, out db, 1, 1.1, 16.0);
        // Keep ~45% denoised + 55% original to retain crisp fine steel/thorn texture without oil-smear
        for (int i = 0; i < n; i++) {
            if (a[i] > 0.02) {
                r[i] = dr[i] * 0.45 + r[i] * 0.55;
                g[i] = dg[i] * 0.45 + g[i] * 0.55;
                b[i] = db[i] * 0.45 + b[i] * 0.55;
            }
        }

        // 2) Alpha-weighted luminance for multi-radius unsharp clarity (prevents hue shifting!)
        double[] luma = new double[n];
        for (int i = 0; i < n; i++) luma[i] = 0.2126 * r[i] + 0.7152 * g[i] + 0.0722 * b[i];

        double[] blur1, blur3;
        BoxBlurWeighted(luma, a, w, h, 1, out blur1); // Fine edge/bevel crispness
        BoxBlurWeighted(luma, a, w, h, 3, out blur3); // Local armor/cape form micro-contrast

        // 3) Smooth silhouette alpha
        double[] aRef;
        RefineAlphaAndContour(r, g, b, a, w, h, out aRef);

        // 4) Find interior distance-like mask (1px inside alpha boundary) for crisp dark-ink #140a0f contour
        bool[] nearEdge = new bool[n];
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int idx = y * w + x;
                if (aRef[idx] <= 0.08) continue;
                bool edge = false;
                if (x == 0 || y == 0 || x == w - 1 || y == h - 1) edge = true;
                else if (aRef[idx - 1] < 0.25 || aRef[idx + 1] < 0.25 || aRef[idx - w] < 0.25 || aRef[idx + w] < 0.25) edge = true;
                nearEdge[idx] = edge;
            }
        }

        // 5) Composite final crisp dark-fantasy steel + velvet crimson + ink contour
        int minX = w, maxX = -1, minY = h, maxY = -1;
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int idx = y * w + x;
                int i = y * st + x * 4;
                double av = aRef[idx];
                if (av <= 0.01) {
                    buf[i] = buf[i + 1] = buf[i + 2] = buf[i + 3] = 0;
                    continue;
                }

                double cr = r[idx], cg = g[idx], cb = b[idx];
                double lm = luma[idx];

                // Unsharp clarity with soft coring (avoid amplifying tiny noise or posterizing highlights)
                double hf = lm - blur1[idx];
                if (Math.Abs(hf) < 2.0) hf = 0;
                double mf = lm - blur3[idx];
                // Attenuate sharpening right on semi-transparent boundary to prevent bright/dark halos
                double interior = Clamp01((av - 0.55) / 0.45);
                double delta = (hf * 0.68 + mf * 0.28) * interior;
                // Soft clamp delta to avoid ringing or chalky highlights
                if (delta > 22) delta = 22; else if (delta < -22) delta = -22;

                // Apply luminance delta proportionally while protecting dark ink
                cr += delta; cg += delta; cb += delta;

                // Subtle dark-fantasy material grading (preserving original hues & identity!)
                double isRed = Clamp01(((cr - Math.Max(cg, cb)) - 18.0) / 38.0);
                double isSteel = (1.0 - isRed) * Clamp01((lm - 45.0) / 90.0);

                if (isRed > 0.05) {
                    // Richer gothic ruby-crimson velvet & rose clarity
                    double rMid = (cr + cg + cb) / 3.0;
                    double satBoost = 1.0 + 0.16 * isRed;
                    cr = rMid + (cr - rMid) * satBoost + 4.0 * isRed;
                    cg = rMid + (cg - rMid) * (1.0 - 0.04 * isRed);
                    cb = rMid + (cb - rMid) * (1.0 - 0.02 * isRed);
                }

                if (isSteel > 0.05) {
                    // Crisp blackened-silver steel highlight roll-off (smooth metallic sheen, no chalkiness)
                    double nl = 0.2126 * cr + 0.7152 * cg + 0.0722 * cb;
                    if (nl > 142.0) {
                        double spec = (nl - 142.0) / 113.0;
                        double boost = spec * 8.5 * isSteel;
                        cr += boost * 0.94;
                        cg += boost * 0.98;
                        cb += boost * 1.07;
                    } else if (nl < 58.0) {
                        // Deepen recessed iron creases cleanly
                        double crush = (58.0 - nl) / 58.0 * 5.5 * isSteel;
                        cr -= crush; cg -= crush; cb -= crush * 0.92;
                    }
                }

                // Crisp 1px anti-aliased #140a0f dark-fantasy ink contour on silhouette edges
                if (nearEdge[idx]) {
                    double curL = 0.2126 * cr + 0.7152 * cg + 0.0722 * cb;
                    // Preserve gleaming steel boot/blade tips while keeping silhouettes silky clean
                    double inkStr = curL > 180 ? 0.14 : (curL > 120 ? 0.34 : 0.56);
                    if (av < 0.85) inkStr = Math.Max(inkStr, 0.58);
                    cr = cr * (1.0 - inkStr) + 20.0 * inkStr;
                    cg = cg * (1.0 - inkStr) + 10.0 * inkStr;
                    cb = cb * (1.0 - inkStr) + 15.0 * inkStr;
                } else if (av < 0.85) {
                    // Extra safety against any pale halo pixel
                    cr = cr * 0.52 + 20.0 * 0.48;
                    cg = cg * 0.52 + 10.0 * 0.48;
                    cb = cb * 0.52 + 15.0 * 0.48;
                }

                buf[i] = ClampB(cb);
                buf[i + 1] = ClampB(cg);
                buf[i + 2] = ClampB(cr);
                buf[i + 3] = ClampB(av * 255.0);

                if (x < minX) minX = x; if (x > maxX) maxX = x;
                if (y < minY) minY = y; if (y > maxY) maxY = y;
            }
        }

        Marshal.Copy(buf, 0, bd.Scan0, buf.Length);
        up.UnlockBits(bd);

        if (maxX < minX || maxY < minY) {
            cropMinX = 0; cropMinY = 0; cropBw = up.Width; cropBh = up.Height;
            return up;
        }
        cropMinX = minX; cropMinY = minY;
        cropBw = maxX - minX + 1; cropBh = maxY - minY + 1;
        return up;
    }

    static void DrawChecker(Graphics g, int x, int y, int w, int h, int sq, Color c1, Color c2) {
        using (SolidBrush b1 = new SolidBrush(c1))
        using (SolidBrush b2 = new SolidBrush(c2)) {
            for (int yy = 0; yy < h; yy += sq) {
                for (int xx = 0; xx < w; xx += sq) {
                    int cw = Math.Min(sq, w - xx);
                    int ch = Math.Min(sq, h - yy);
                    g.FillRectangle((((xx / sq) + (yy / sq)) & 1) == 0 ? b1 : b2, x + xx, y + yy, cw, ch);
                }
            }
        }
    }

    public static void Run(string backupPath, string outPath, string comparePath, string all50Path,
                           List<CavHdFrame> frames, double scale) {
        using (Bitmap sheet = (Bitmap)Image.FromFile(backupPath)) {
            foreach (CavHdFrame cf in frames) {
                Bitmap raw = sheet.Clone(new Rectangle(cf.SrcX, cf.SrcY, cf.SrcW, cf.SrcH), PixelFormat.Format32bppArgb);
                cf.SrcBmp = raw;
                int minX, minY, bw, bh;
                using (Bitmap enh = EnhanceFrame(raw, scale, out minX, out minY, out bw, out bh)) {
                    int pad = 4;
                    int cropW = bw + pad * 2, cropH = bh + pad * 2;
                    Bitmap outBmp = new Bitmap(cropW, cropH, PixelFormat.Format32bppArgb);
                    using (Graphics g = Graphics.FromImage(outBmp)) {
                        g.Clear(Color.Transparent);
                        g.CompositingMode = CompositingMode.SourceCopy;
                        g.DrawImage(enh, new Rectangle(pad, pad, bw, bh), new Rectangle(minX, minY, bw, bh), GraphicsUnit.Pixel);
                    }
                    cf.OutBmp = outBmp;
                    cf.OutW = cropW; cf.OutH = cropH;
                    cf.NewAx = Math.Round(Math.Max(pad, Math.Min(cropW - pad, cf.OldAx * scale - minX + pad)), 1);
                    cf.NewAy = Math.Round(Math.Max(pad, Math.Min(cropH, cf.OldAy * scale - minY + pad)), 1);
                    if (cf.Anim.StartsWith("walk_") || cf.Anim == "idle") {
                        cf.NewAy = bh + pad;
                    }
                }
            }
        }

        // Shelf-pack strictly under 4096px GPU limit (~3520px wide max) with 6px gutters
        int maxRowW = 3520, curX = 0, curY = 0, rowH = 0, gap = 6, usedW = 0;
        List<CavHdFrame> ordered = new List<CavHdFrame>(frames);
        ordered.Sort((a, b) => b.OutH.CompareTo(a.OutH));
        foreach (CavHdFrame cf in ordered) {
            if (curX + cf.OutW > maxRowW && curX > 0) { curX = 0; curY += rowH + gap; rowH = 0; }
            cf.OutX = curX; cf.OutY = curY;
            curX += cf.OutW + gap;
            if (curX - gap > usedW) usedW = curX - gap;
            if (cf.OutH > rowH) rowH = cf.OutH;
        }
        int totalH = curY + rowH;
        if (usedW > 4096 || totalH > 4096) {
            throw new Exception(string.Format("Packed atlas exceeded 4096px GPU limit: {0}x{1}", usedW, totalH));
        }

        using (Bitmap atlas = new Bitmap(usedW, totalH, PixelFormat.Format32bppArgb)) {
            using (Graphics g = Graphics.FromImage(atlas)) {
                g.Clear(Color.Transparent);
                g.CompositingMode = CompositingMode.SourceCopy;
                g.InterpolationMode = InterpolationMode.NearestNeighbor;
                foreach (CavHdFrame cf in frames) {
                    g.DrawImage(cf.OutBmp, cf.OutX, cf.OutY, cf.OutW, cf.OutH);
                }
            }
            string tmpPath = outPath + ".tmp";
            atlas.Save(tmpPath, ImageFormat.Png);
            if (File.Exists(outPath)) File.Delete(outPath);
            File.Move(tmpPath, outPath);
        }
        Console.WriteLine(string.Format("HD_ATLAS {0} ({1}x{2}, {3} frames, scale={4:F2})", outPath, usedW, totalH, frames.Count, scale));

        // Build side-by-side 2x zoomed BEFORE vs AFTER comparison sheet
        string[] sampleKeys = new string[] {
            "idle:0", "walk_down:1", "walk_right:1", "attack_down:2", "attack_left:2", "death:4"
        };
        int cellW = 360, cellH = 380, cols = 3;
        int pairsW = cellW * 2 + 16;
        int cmpW = cols * (pairsW + 20) + 20;
        int cmpH = 2 * (cellH + 34) + 56;
        using (Bitmap cmp = new Bitmap(cmpW, cmpH, PixelFormat.Format32bppArgb))
        using (Graphics g = Graphics.FromImage(cmp)) {
            g.Clear(Color.FromArgb(20, 17, 24));
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            using (Font hf = new Font("Segoe UI", 14, FontStyle.Bold))
            using (Font lf = new Font("Consolas", 10, FontStyle.Bold))
            using (SolidBrush tb = new SolidBrush(Color.FromArgb(236, 224, 200)))
            using (SolidBrush gb = new SolidBrush(Color.FromArgb(148, 220, 168)))
            using (Pen border = new Pen(Color.FromArgb(95, 76, 86), 1)) {
                g.DrawString("CAVALIERE DELLE ROSE — BEFORE (v2, 1x) vs AFTER (1.6x HD Crisp Polish) | Identical Cutout, Proportions & Anchors", hf, tb, 20, 14);
                for (int si = 0; si < sampleKeys.Length; si++) {
                    string[] sp = sampleKeys[si].Split(':');
                    string an = sp[0]; int idx = int.Parse(sp[1]);
                    CavHdFrame cf = frames.Find(f => f.Anim == an && f.Index == idx);
                    if (cf == null) continue;
                    int gx = 20 + (si % cols) * (pairsW + 20);
                    int gy = 48 + (si / cols) * (cellH + 34);
                    // Split dark slate (top) + light checkerboard (bottom) on AFTER for honest halo & detail check
                    g.FillRectangle(new SolidBrush(Color.FromArgb(30, 26, 36)), gx, gy + 20, cellW, cellH);
                    g.FillRectangle(new SolidBrush(Color.FromArgb(30, 26, 36)), gx + cellW + 16, gy + 20, cellW, cellH / 2);
                    DrawChecker(g, gx + cellW + 16, gy + 20 + cellH / 2, cellW, cellH - cellH / 2, 16, Color.FromArgb(228, 228, 234), Color.FromArgb(196, 196, 206));
                    g.DrawRectangle(border, gx, gy + 20, cellW, cellH);
                    g.DrawRectangle(border, gx + cellW + 16, gy + 20, cellW, cellH);

                    double drawRatio = Math.Min((cellW - 24.0) / cf.OutW, (cellH - 24.0) / cf.OutH);
                    // Scale BEFORE to exact same display size as AFTER so sharpness/detail delta is 1:1 visible
                    int bw = (int)Math.Round(cf.OutW * drawRatio);
                    int bh = (int)Math.Round(cf.OutH * drawRatio);
                    int ox = gx + (cellW - bw) / 2, oy = gy + 20 + (cellH - bh) / 2;
                    g.DrawImage(cf.SrcBmp, ox, oy, bw, bh);
                    int ax2 = gx + cellW + 16 + (cellW - bw) / 2;
                    g.DrawImage(cf.OutBmp, ax2, oy, bw, bh);

                    g.DrawString(string.Format("{0}[{1}]  BEFORE ({2}x{3})", an, idx, cf.SrcW, cf.SrcH), lf, tb, gx + 4, gy + 2);
                    g.DrawString(string.Format("AFTER HD ({0}x{1})", cf.OutW, cf.OutH), lf, gb, gx + cellW + 20, gy + 2);
                }
            }
            cmp.Save(comparePath, ImageFormat.Png);
        }

        // Build all-50-frames contact sheet on light checkerboard to verify zero halos/clipping
        int aCols = 10, aRows = 5, aCell = 180;
        using (Bitmap all = new Bitmap(aCols * aCell, aRows * aCell, PixelFormat.Format32bppArgb))
        using (Graphics g = Graphics.FromImage(all)) {
            DrawChecker(g, 0, 0, all.Width, all.Height, 12, Color.FromArgb(236, 236, 240), Color.FromArgb(204, 204, 212));
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            string[] animOrder = new string[] {
                "walk_down", "walk_up", "walk_left", "walk_right",
                "attack_down", "attack_up", "attack_left", "attack_right",
                "death", "idle"
            };
            int k = 0;
            using (Pen rp = new Pen(Color.FromArgb(180, 48, 60), 1))
            using (Font lf = new Font("Consolas", 8, FontStyle.Bold))
            using (SolidBrush tb = new SolidBrush(Color.FromArgb(20, 12, 24)))
            using (SolidBrush fb = new SolidBrush(Color.FromArgb(235, 35, 55))) {
                foreach (string an in animOrder) {
                    List<CavHdFrame> group = frames.FindAll(f => f.Anim == an);
                    group.Sort((a, b) => a.Index.CompareTo(b.Index));
                    foreach (CavHdFrame cf in group) {
                        int cx = (k % aCols) * aCell, cy = (k / aCols) * aCell;
                        double sc = Math.Min((aCell - 14.0) / cf.OutW, (aCell - 22.0) / cf.OutH);
                        int dw = (int)Math.Round(cf.OutW * sc), dh = (int)Math.Round(cf.OutH * sc);
                        int px = cx + (aCell - dw) / 2, py = cy + aCell - 6 - dh;
                        g.DrawImage(cf.OutBmp, px, py, dw, dh);
                        // Foot anchor dot
                        float fax = px + (float)(cf.NewAx * sc);
                        float fay = py + (float)(cf.NewAy * sc);
                        g.FillEllipse(fb, fax - 2.5f, fay - 2.5f, 5, 5);
                        g.DrawRectangle(rp, cx, cy, aCell - 1, aCell - 1);
                        g.DrawString(string.Format("{0}[{1}]", cf.Anim, cf.Index), lf, tb, cx + 4, cy + 3);
                        k++;
                    }
                }
            }
            all.Save(all50Path, ImageFormat.Png);
        }

        foreach (CavHdFrame cf in frames) {
            if (cf.SrcBmp != null) cf.SrcBmp.Dispose();
            if (cf.OutBmp != null) cf.OutBmp.Dispose();
        }
    }
}
'@

$cp = New-Object System.CodeDom.Compiler.CompilerParameters
$cp.ReferencedAssemblies.Add('System.dll') | Out-Null
$cp.ReferencedAssemblies.Add('System.Drawing.dll') | Out-Null
Add-Type -TypeDefinition $cs -CompilerParameters $cp

if (Test-Path $V2AnimsJson) {
    $cavJson = [System.IO.File]::ReadAllText($V2AnimsJson)
} else {
    $readJs = @'
const fs = require('fs');
const s = fs.readFileSync('d:/vhargoth/js/data/roseSprites.js', 'utf8');
const w = {}; new Function('window', s)(w);
console.log(JSON.stringify(w.ROSE_SPRITES.cavaliere.anims));
'@
    $tmpRead = Join-Path $env:TEMP 'read_cav_v2.js'
    [System.IO.File]::WriteAllText($tmpRead, $readJs, (New-Object System.Text.UTF8Encoding $false))
    $cavJson = node $tmpRead
    Remove-Item -Force $tmpRead -ErrorAction SilentlyContinue
}

$cavAnims = $cavJson | ConvertFrom-Json
$list = New-Object 'System.Collections.Generic.List[CavHdFrame]'
foreach ($prop in $cavAnims.PSObject.Properties) {
    $an = $prop.Name; $arr = $prop.Value
    for ($i = 0; $i -lt $arr.Count; $i++) {
        $f = $arr[$i]
        $cf = New-Object CavHdFrame
        $cf.Anim = $an; $cf.Index = $i
        $cf.SrcX = [int]$f[0]; $cf.SrcY = [int]$f[1]; $cf.SrcW = [int]$f[2]; $cf.SrcH = [int]$f[3]
        $cf.OldAx = [double]$f[4]; $cf.OldAy = [double]$f[5]
        $list.Add($cf)
    }
}

[CavHdEnhancer]::Run($BackupPng, $OutPng, $ComparePng, $All50Png, $list, $Scale)

$newObj = [ordered]@{}
foreach ($prop in $cavAnims.PSObject.Properties) {
    $an = $prop.Name
    $items = @()
    foreach ($cf in ($list | Where-Object { $_.Anim -eq $an } | Sort-Object Index)) {
        $items += ,@($cf.OutX, $cf.OutY, $cf.OutW, $cf.OutH, $cf.NewAx, $cf.NewAy)
    }
    $newObj[$an] = $items
}
$tmpJson = Join-Path $env:TEMP 'hd_cav_anims.json'
[System.IO.File]::WriteAllText($tmpJson, ($newObj | ConvertTo-Json -Depth 4 -Compress), (New-Object System.Text.UTF8Encoding $false))

$patchJs = @'
const fs = require('fs');
const rsPath = 'd:/vhargoth/js/data/roseSprites.js';
const src = fs.readFileSync(rsPath, 'utf8');
const w = {}; new Function('window', src)(w);
const oldKeys = Object.keys(w.ROSE_SPRITES);
const oldOther = JSON.stringify({ regina: w.ROSE_SPRITES.regina, lupo: w.ROSE_SPRITES.lupo, druido: w.ROSE_SPRITES.druido });
const newAnims = JSON.parse(fs.readFileSync(process.argv[2], 'utf8').replace(/^\uFEFF/, ''));
w.ROSE_SPRITES.cavaliere.anims = newAnims;
const checkOther = JSON.stringify({ regina: w.ROSE_SPRITES.regina, lupo: w.ROSE_SPRITES.lupo, druido: w.ROSE_SPRITES.druido });
if (oldOther !== checkOther) throw new Error('Non-cavaliere ROSE_SPRITES key modified!');
const out = '// Atlanti sprite generati per i Giardini di Vetro (regina, lupo, druido, cavaliere)\n'
  + 'const ROSE_SPRITES = ' + JSON.stringify(w.ROSE_SPRITES) + ';\n'
  + 'window.ROSE_SPRITES = ROSE_SPRITES;\n';
fs.writeFileSync(rsPath, out, 'utf8');
const idle = newAnims.idle;
const idleH = idle.reduce((a, f) => a + f[5], 0) / idle.length;
const drawn = (20 * 4.55) / idleH * idle[0][3];
console.log('UPDATED_ROSE_SPRITES keys=' + oldKeys.join(',') + ' idleH=' + idleH.toFixed(2) + ' drawnIdleH=' + drawn.toFixed(2) + 'px');
'@
$tmpPatch = Join-Path $env:TEMP 'patch_cav_hd.js'
[System.IO.File]::WriteAllText($tmpPatch, $patchJs, (New-Object System.Text.UTF8Encoding $false))
node $tmpPatch $tmpJson
Remove-Item -Force $tmpPatch, $tmpJson -ErrorAction SilentlyContinue
