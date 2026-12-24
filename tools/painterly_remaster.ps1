param([switch]$SkipSheets, [switch]$SkipHeroes, [string]$FilterPattern = '')
# Vargoth - Painterly Dark-Fantasy Sprite Remaster (C# / System.Drawing)
# NEVER touches Regina delle Rose (assets/sprites/rose/regina.png).
# Reads clean originals from scratch\backup_bestiary & scratch\backup_heroes (except rose sheets which are processed per-frame inside exact ROSE_SPRITES rects).
$ErrorActionPreference = 'Stop'

$code = @'
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

public static class PainterlyRemaster {
    public struct Profile {
        public string Name;
        // Tint/shading multipliers
        public float Contrast;
        public float Saturation;
        public float Gamma;
        public float LightR, LightG, LightB;       // Top-left moonlight/key rim tint
        public float LightStrength;
        public float ShadowR, ShadowG, ShadowB;    // Deep crease ambient tint
        public float ShadowStrength;
        public float SpecularStrength;             // Metallic / crystal highlight boost
        public float InkStrength;                  // Dark-fantasy contour line weight
        public byte InkR, InkG, InkB;
        public float RimStrength;                  // Edge silhouette rim glow
        public float RimR, RimG, RimB;
        public int SmoothRadius;                   // Edge-preserving bilateral/painterly radius
        public float ColorSigma;                   // Color similarity threshold
        public float UnsharpAmount;                // Subtle crisp detail boost
        // Optional special recolor / differentiation
        public float HueShiftDeg;                  // Rotate hue for duplicate portraits
        public float Warmth;                       // -1 cool, +1 warm
        public float EmissiveBoost;                // Boost bright saturated accents (eyes, runes, fire)
        public bool EmissiveTint;
        public float EmissiveR, EmissiveG, EmissiveB;
        public bool SculptSilhouette;              // Add internal volumetric contour shading for flat silhouettes (invidia/ombra)
        public float SculptR, SculptG, SculptB;
        public float SculptRimR, SculptRimG, SculptRimB;
        public bool StripScanlines;                // Remove stray 1-2px tall isolated horizontal artifact lines
    }

    public static byte[] GetPixels(Bitmap bmp, out int stride) {
        Rectangle r = new Rectangle(0, 0, bmp.Width, bmp.Height);
        BitmapData bd = bmp.LockBits(r, ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
        stride = bd.Stride;
        byte[] buf = new byte[stride * bmp.Height];
        Marshal.Copy(bd.Scan0, buf, 0, buf.Length);
        bmp.UnlockBits(bd);
        return buf;
    }

    public static void SetPixels(Bitmap bmp, byte[] buf) {
        Rectangle r = new Rectangle(0, 0, bmp.Width, bmp.Height);
        BitmapData bd = bmp.LockBits(r, ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
        Marshal.Copy(buf, 0, bd.Scan0, buf.Length);
        bmp.UnlockBits(bd);
    }

    public static Bitmap EnsureArgb(Bitmap src) {
        Bitmap dst = new Bitmap(src.Width, src.Height, PixelFormat.Format32bppArgb);
        using (Graphics g = Graphics.FromImage(dst)) {
            g.Clear(Color.Transparent);
            g.CompositingMode = CompositingMode.SourceCopy;
            g.DrawImage(src, 0, 0, src.Width, src.Height);
        }
        return dst;
    }

    public static Bitmap Upscale(Bitmap src, int newW, int newH) {
        if (src.Width == newW && src.Height == newH) return EnsureArgb(src);
        Bitmap dst = new Bitmap(newW, newH, PixelFormat.Format32bppArgb);
        using (Graphics g = Graphics.FromImage(dst)) {
            g.Clear(Color.Transparent);
            g.CompositingQuality = CompositingQuality.HighQuality;
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            g.SmoothingMode = SmoothingMode.HighQuality;
            g.PixelOffsetMode = PixelOffsetMode.HighQuality;
            using (ImageAttributes ia = new ImageAttributes()) {
                ia.SetWrapMode(WrapMode.TileFlipXY);
                g.DrawImage(src, new Rectangle(0, 0, newW, newH), 0, 0, src.Width, src.Height, GraphicsUnit.Pixel, ia);
            }
        }
        return dst;
    }

    static float Clamp01(float v) { return v < 0f ? 0f : (v > 1f ? 1f : v); }
    static byte ClampB(float v) { return v < 0f ? (byte)0 : (v > 255f ? (byte)255 : (byte)(v + 0.5f)); }

    // Strip isolated thin horizontal scan-lines (artifacts visible on rabbia, paura, avidita, edran, etc.)
    public static int StripHorizontalScanlines(byte[] buf, int w, int h, int stride) {
        int removed = 0;
        // Pass 1: remove isolated 1-3px tall pixels that have empty vertical neighbors above AND below
        bool[] mark = new bool[w * h];
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int i = y * stride + x * 4;
                if (buf[i + 3] < 8) continue;
                int upCount = 0, downCount = 0;
                for (int dy = 1; dy <= 3; dy++) {
                    if (y - dy >= 0 && buf[(y - dy) * stride + x * 4 + 3] > 28) upCount++;
                    if (y + dy < h && buf[(y + dy) * stride + x * 4 + 3] > 28) downCount++;
                }
                if (upCount == 0 && downCount == 0) {
                    mark[y * w + x] = true;
                }
            }
        }
        // Pass 2: remove small floating horizontal runs (<= 2px thick, disconnected from main silhouette)
        int[] comp = new int[w * h];
        int nextId = 1;
        List<int> compSize = new List<int>(); compSize.Add(0);
        List<int> compH = new List<int>(); compH.Add(0);
        List<int> compW = new List<int>(); compW.Add(0);
        Queue<int> q = new Queue<int>();
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int p = y * w + x;
                if (comp[p] != 0 || mark[p] || buf[y * stride + x * 4 + 3] < 18) continue;
                int id = nextId++;
                int minX = x, maxX = x, minY = y, maxY = y, sz = 0;
                comp[p] = id; q.Enqueue(p);
                while (q.Count > 0) {
                    int c = q.Dequeue();
                    int cx = c % w, cy = c / w;
                    sz++;
                    if (cx < minX) minX = cx; if (cx > maxX) maxX = cx;
                    if (cy < minY) minY = cy; if (cy > maxY) maxY = cy;
                    for (int dy = -1; dy <= 1; dy++) {
                        int ny = cy + dy; if (ny < 0 || ny >= h) continue;
                        for (int dx = -1; dx <= 1; dx++) {
                            if (dx == 0 && dy == 0) continue;
                            int nx = cx + dx; if (nx < 0 || nx >= w) continue;
                            int np = ny * w + nx;
                            if (comp[np] == 0 && !mark[np] && buf[ny * stride + nx * 4 + 3] >= 18) {
                                comp[np] = id; q.Enqueue(np);
                            }
                        }
                    }
                }
                compSize.Add(sz);
                compW.Add(maxX - minX + 1);
                compH.Add(maxY - minY + 1);
            }
        }
        int largestId = 1, largestSz = 0;
        for (int id = 1; id < nextId; id++) {
            if (compSize[id] > largestSz) { largestSz = compSize[id]; largestId = id; }
        }
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int p = y * w + x;
                int i = y * stride + x * 4;
                bool kill = mark[p];
                int id = comp[p];
                if (!kill && id != 0 && id != largestId) {
                    // Kill thin horizontal wisps/lines or tiny stray specks far from main body
                    int cw = compW[id], ch = compH[id], sz = compSize[id];
                    if ((ch <= 4 && cw >= ch * 3) || (sz < 26 && sz * 120 < largestSz)) {
                        kill = true;
                    }
                }
                if (kill && buf[i + 3] > 0) {
                    buf[i] = 0; buf[i + 1] = 0; buf[i + 2] = 0; buf[i + 3] = 0;
                    removed++;
                }
            }
        }
        return removed;
    }

    static void RgbToHsl(float r, float g, float b, out float h, out float s, out float l) {
        float max = Math.Max(r, Math.Max(g, b));
        float min = Math.Min(r, Math.Min(g, b));
        l = (max + min) * 0.5f;
        if (max == min) { h = 0f; s = 0f; return; }
        float d = max - min;
        s = l > 0.5f ? d / (2f - max - min) : d / (max + min);
        if (max == r) h = ((g - b) / d + (g < b ? 6f : 0f)) / 6f;
        else if (max == g) h = ((b - r) / d + 2f) / 6f;
        else h = ((r - g) / d + 4f) / 6f;
    }

    static float Hue2Rgb(float p, float q, float t) {
        if (t < 0f) t += 1f; if (t > 1f) t -= 1f;
        if (t < 1f / 6f) return p + (q - p) * 6f * t;
        if (t < 0.5f) return q;
        if (t < 2f / 3f) return p + (q - p) * (2f / 3f - t) * 6f;
        return p;
    }

    static void HslToRgb(float h, float s, float l, out float r, out float g, out float b) {
        if (s == 0f) { r = g = b = l; return; }
        float q = l < 0.5f ? l * (1f + s) : l + s - l * s;
        float p = 2f * l - q;
        r = Hue2Rgb(p, q, h + 1f / 3f);
        g = Hue2Rgb(p, q, h);
        b = Hue2Rgb(p, q, h - 1f / 3f);
    }

    // Main painterly transform on an ARGB bitmap buffer
    public static Bitmap ApplyPainterly(Bitmap src, Profile prof, out int linesRemoved) {
        int w = src.Width, h = src.Height;
        Bitmap work = EnsureArgb(src);
        int stride;
        byte[] buf = GetPixels(work, out stride);
        linesRemoved = prof.StripScanlines ? StripHorizontalScanlines(buf, w, h, stride) : 0;

        // Build clean float RGBA (pre-multiplied RGB for edge-preserving smoothing)
        float[] R = new float[w * h];
        float[] G = new float[w * h];
        float[] B = new float[w * h];
        float[] A = new float[w * h];
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int i = y * stride + x * 4, p = y * w + x;
                float a = buf[i + 3] / 255f;
                // Clean faint alpha haze while preserving smooth AA fringe
                if (a < 0.04f) a = 0f;
                A[p] = a;
                B[p] = (buf[i] / 255f) * a;
                G[p] = (buf[i + 1] / 255f) * a;
                R[p] = (buf[i + 2] / 255f) * a;
            }
        }

        // Edge-preserving bilateral painterly smoothing (turns blocky/pixelated ramps into smooth painted surfaces)
        float[] sR = new float[w * h];
        float[] sG = new float[w * h];
        float[] sB = new float[w * h];
        int rad = prof.SmoothRadius;
        if (rad > 0) {
            float cSig2 = 2f * prof.ColorSigma * prof.ColorSigma;
            float spSig2 = 2f * (rad * 0.85f) * (rad * 0.85f);
            for (int y = 0; y < h; y++) {
                for (int x = 0; x < w; x++) {
                    int p = y * w + x;
                    float ca = A[p];
                    if (ca < 0.02f) { sR[p] = sG[p] = sB[p] = 0f; continue; }
                    float cr = R[p] / ca, cg = G[p] / ca, cb = B[p] / ca;
                    float ar = 0f, ag = 0f, ab = 0f, aw = 0f;
                    int y0 = Math.Max(0, y - rad), y1 = Math.Min(h - 1, y + rad);
                    int x0 = Math.Max(0, x - rad), x1 = Math.Min(w - 1, x + rad);
                    for (int ny = y0; ny <= y1; ny++) {
                        int dy = ny - y;
                        for (int nx = x0; nx <= x1; nx++) {
                            int dx = nx - x;
                            int np = ny * w + nx;
                            float na = A[np];
                            if (na < 0.08f) continue;
                            float nr = R[np] / na, ng = G[np] / na, nb = B[np] / na;
                            float dr = nr - cr, dg = ng - cg, db = nb - cb;
                            float d2 = dr * dr + dg * dg + db * db;
                            float wt = (float)Math.Exp(-(dx * dx + dy * dy) / spSig2 - d2 / cSig2) * na;
                            ar += nr * wt; ag += ng * wt; ab += nb * wt; aw += wt;
                        }
                    }
                    if (aw > 1e-4f) { sR[p] = ar / aw; sG[p] = ag / aw; sB[p] = ab / aw; }
                    else { sR[p] = cr; sG[p] = cg; sB[p] = cb; }
                }
            }
        } else {
            for (int p = 0; p < w * h; p++) {
                float ca = A[p];
                if (ca < 0.02f) { sR[p] = sG[p] = sB[p] = 0f; continue; }
                sR[p] = R[p] / ca; sG[p] = G[p] / ca; sB[p] = B[p] / ca;
            }
        }

        // Compute normalized luma + approximate distance-from-edge (for volumetric sculpting on flat silhouettes)
        float[] lum = new float[w * h];
        float[] edgeDist = null;
        if (prof.SculptSilhouette) {
            edgeDist = new float[w * h];
            for (int p = 0; p < w * h; p++) edgeDist[p] = A[p] > 0.2f ? 99f : 0f;
            // Two-pass Chamfer distance transform from transparent exterior
            for (int y = 0; y < h; y++) {
                for (int x = 0; x < w; x++) {
                    int p = y * w + x;
                    float d = edgeDist[p];
                    if (d == 0f) continue;
                    if (x > 0) d = Math.Min(d, edgeDist[p - 1] + 1f);
                    if (y > 0) d = Math.Min(d, edgeDist[p - w] + 1f);
                    if (x > 0 && y > 0) d = Math.Min(d, edgeDist[p - w - 1] + 1.414f);
                    if (x < w - 1 && y > 0) d = Math.Min(d, edgeDist[p - w + 1] + 1.414f);
                    edgeDist[p] = d;
                }
            }
            for (int y = h - 1; y >= 0; y--) {
                for (int x = w - 1; x >= 0; x--) {
                    int p = y * w + x;
                    float d = edgeDist[p];
                    if (d == 0f) continue;
                    if (x < w - 1) d = Math.Min(d, edgeDist[p + 1] + 1f);
                    if (y < h - 1) d = Math.Min(d, edgeDist[p + w] + 1f);
                    if (x < w - 1 && y < h - 1) d = Math.Min(d, edgeDist[p + w + 1] + 1.414f);
                    if (x > 0 && y < h - 1) d = Math.Min(d, edgeDist[p + w - 1] + 1.414f);
                    edgeDist[p] = d;
                }
            }
        }
        for (int p = 0; p < w * h; p++) {
            lum[p] = 0.299f * sR[p] + 0.587f * sG[p] + 0.114f * sB[p];
        }

        // Write output with directional lighting, specular, ink outlines, rim light, and material grading
        float[] oBuf = new float[w * h * 4];
        float maxEdge = 1f;
        if (edgeDist != null) {
            for (int p = 0; p < w * h; p++) if (edgeDist[p] > maxEdge) maxEdge = edgeDist[p];
        }

        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int p = y * w + x;
                float a = A[p];
                if (a <= 0.005f) continue;

                float r = sR[p], g = sG[p], b = sB[p];

                // Recover subtle fine texture via unsharp difference against smoothed surface
                if (prof.UnsharpAmount > 0f) {
                    float origR = R[p] / a, origG = G[p] / a, origB = B[p] / a;
                    r += (origR - r) * prof.UnsharpAmount;
                    g += (origG - g) * prof.UnsharpAmount;
                    b += (origB - b) * prof.UnsharpAmount;
                }

                // Sobel gradients on luma & alpha for normal/shading + crisp ink creases
                int xm = Math.Max(0, x - 1), xp = Math.Min(w - 1, x + 1);
                int ym = Math.Max(0, y - 1), yp = Math.Min(h - 1, y + 1);
                float gx = (lum[y * w + xp] - lum[y * w + xm]) * 1.4f
                         + (lum[ym * w + xp] - lum[ym * w + xm]) * 0.6f
                         + (lum[yp * w + xp] - lum[yp * w + xm]) * 0.6f;
                float gy = (lum[yp * w + x] - lum[ym * w + x]) * 1.4f
                         + (lum[yp * w + xm] - lum[ym * w + xm]) * 0.6f
                         + (lum[yp * w + xp] - lum[ym * w + xp]) * 0.6f;
                float grad = (float)Math.Sqrt(gx * gx + gy * gy);

                float agx = (A[y * w + xp] - A[y * w + xm]) + 0.5f * (A[ym * w + xp] - A[ym * w + xm] + A[yp * w + xp] - A[yp * w + xm]);
                float agy = (A[yp * w + x] - A[ym * w + x]) + 0.5f * (A[yp * w + xm] - A[ym * w + xm] + A[yp * w + xp] - A[ym * w + xp]);
                float aGrad = (float)Math.Sqrt(agx * agx + agy * agy);

                // Differentiate near-black/flat silhouette sprites (invidia / ombra_equilibrio)
                float lumaNow = 0.299f * r + 0.587f * g + 0.114f * b;
                if (prof.SculptSilhouette && lumaNow < 0.22f) {
                    float yGrad = Clamp01(1f - (float)y / Math.Max(1f, h));
                    float xWave = (float)(Math.Sin(x * 0.045 + y * 0.025) * 0.5 + 0.5);
                    float fur = (float)(Math.Sin(x * 0.18 - y * 0.09) * Math.Cos(x * 0.08 + y * 0.15));
                    float dNorm = Clamp01(edgeDist[p] / 26f);
                    // Deep dark body fading up into subtly lit shoulder/antler/smoke contours (no flat green sticker fill!)
                    float topLight = yGrad * yGrad * (0.28f + 0.18f * xWave);
                    float texture = (0.04f + 0.05f * fur) * (0.35f + 0.65f * yGrad);
                    float fadeIn = (1f - Clamp01(lumaNow / 0.22f));
                    float bodyAmt = (topLight * 0.55f + (1f - dNorm) * 0.10f * yGrad + texture) * fadeIn;
                    r = Clamp01(r + prof.SculptR * bodyAmt);
                    g = Clamp01(g + prof.SculptG * bodyAmt);
                    b = Clamp01(b + prof.SculptB * bodyAmt);
                    // Subtle upper/side directional rim light (only where facing top-left or top-right sky)
                    if (edgeDist[p] > 0.8f && edgeDist[p] < 6.5f) {
                        float rim = Clamp01(1f - edgeDist[p] / 6.5f) * Clamp01((yGrad - 0.18f) * 1.35f);
                        float sideBias = Clamp01(0.4f + Math.Abs(agx) * 0.6f + Math.Max(0f, -agy) * 0.9f);
                        float rm = rim * sideBias * fadeIn * 0.42f;
                        r = Clamp01(r + prof.SculptRimR * rm);
                        g = Clamp01(g + prof.SculptRimG * rm);
                        b = Clamp01(b + prof.SculptRimB * rm);
                    }
                }

                // Detect glowing emissive pixels (eyes, runes, flames, magic) before desaturating/inking
                float maxC = Math.Max(r, Math.Max(g, b)), minC = Math.Min(r, Math.Min(g, b));
                float sat = maxC > 0.001f ? (maxC - minC) / maxC : 0f;
                float emissive = Clamp01((lumaNow - 0.36f) * 2.2f) * Clamp01((sat - 0.28f) * 2.1f);

                // Hue shift & saturation/contrast/gamma grading
                if (Math.Abs(prof.HueShiftDeg) > 0.5f || Math.Abs(prof.Saturation - 1f) > 0.01f) {
                    float hh, ss, ll;
                    RgbToHsl(Clamp01(r), Clamp01(g), Clamp01(b), out hh, out ss, out ll);
                    if (prof.HueShiftDeg != 0f) {
                        hh = (hh + prof.HueShiftDeg / 360f) % 1f;
                        if (hh < 0f) hh += 1f;
                    }
                    ss = Clamp01(ss * prof.Saturation);
                    HslToRgb(hh, ss, ll, out r, out g, out b);
                }

                if (prof.Warmth != 0f) {
                    r = Clamp01(r + prof.Warmth * 0.09f * (0.4f + 0.6f * lumaNow));
                    b = Clamp01(b - prof.Warmth * 0.09f * (0.4f + 0.6f * lumaNow));
                }

                // Gamma & contrast
                if (Math.Abs(prof.Gamma - 1f) > 0.01f) {
                    r = (float)Math.Pow(Math.Max(0f, r), prof.Gamma);
                    g = (float)Math.Pow(Math.Max(0f, g), prof.Gamma);
                    b = (float)Math.Pow(Math.Max(0f, b), prof.Gamma);
                }
                if (Math.Abs(prof.Contrast - 1f) > 0.01f) {
                    r = Clamp01((r - 0.48f) * prof.Contrast + 0.48f);
                    g = Clamp01((g - 0.48f) * prof.Contrast + 0.48f);
                    b = Clamp01((b - 0.48f) * prof.Contrast + 0.48f);
                }

                // Directional moonlight/key-light shading from Sobel surface slope
                float ndl = Clamp01((-gx * 0.72f - gy * 0.69f) * 2.2f);
                float ndd = Clamp01((gx * 0.72f + gy * 0.69f) * 1.9f);
                float keyMask = ndl * prof.LightStrength * (1f - emissive * 0.6f);
                r = Clamp01(r + prof.LightR * keyMask);
                g = Clamp01(g + prof.LightG * keyMask);
                b = Clamp01(b + prof.LightB * keyMask);

                float shMask = ndd * prof.ShadowStrength * (1f - emissive);
                r = Clamp01(r * (1f - shMask) + prof.ShadowR * shMask * r);
                g = Clamp01(g * (1f - shMask) + prof.ShadowG * shMask * g);
                b = Clamp01(b * (1f - shMask) + prof.ShadowB * shMask * b);

                // Specular highlight boost for steel plate & crystals
                if (prof.SpecularStrength > 0f) {
                    float spec = Clamp01((lumaNow - 0.56f) * 2.6f) * (0.45f + 0.55f * ndl) * prof.SpecularStrength;
                    r = Clamp01(r + spec * 0.96f);
                    g = Clamp01(g + spec * 0.98f);
                    b = Clamp01(b + spec * 1.05f);
                }

                // Silhouette outer rim glow (separates dark armor cleanly from dark arenas)
                float outerRim = Clamp01(aGrad * 0.75f);
                if (prof.RimStrength > 0f && outerRim > 0.1f) {
                    float topBias = Clamp01(0.45f + (1f - (float)y / Math.Max(1f, h)) * 0.55f);
                    float rm = outerRim * prof.RimStrength * topBias * (1f - Math.Min(0.7f, a * 0.5f));
                    r = Clamp01(r + prof.RimR * rm);
                    g = Clamp01(g + prof.RimG * rm);
                    b = Clamp01(b + prof.RimB * rm);
                }

                // Subtle emissive accent boost (glowing eyes, magic runes, embers)
                if (emissive > 0.05f && prof.EmissiveBoost > 0f) {
                    if (prof.EmissiveTint) {
                        r = Clamp01(r + prof.EmissiveR * emissive * prof.EmissiveBoost);
                        g = Clamp01(g + prof.EmissiveG * emissive * prof.EmissiveBoost);
                        b = Clamp01(b + prof.EmissiveB * emissive * prof.EmissiveBoost);
                    } else {
                        r = Clamp01(r * (1f + emissive * prof.EmissiveBoost));
                        g = Clamp01(g * (1f + emissive * prof.EmissiveBoost));
                        b = Clamp01(b * (1f + emissive * prof.EmissiveBoost));
                    }
                }

                // Crisp dark-fantasy ink contour (outer silhouette edge + internal sharp creases)
                if (prof.InkStrength > 0f) {
                    float outerEdge = 0f;
                    if (a > 0.18f && (A[y * w + xm] < 0.2f || A[y * w + xp] < 0.2f || A[ym * w + x] < 0.2f || A[yp * w + x] < 0.2f)) {
                        outerEdge = 0.72f;
                    }
                    float innerCrease = Clamp01((grad - 0.19f) * 2.1f) * (1f - emissive * 0.9f) * 0.55f;
                    float ink = Math.Min(0.92f, Math.Max(outerEdge, innerCrease) * prof.InkStrength);
                    float ir = prof.InkR / 255f, ig = prof.InkG / 255f, ib = prof.InkB / 255f;
                    r = r * (1f - ink) + ir * ink;
                    g = g * (1f - ink) + ig * ink;
                    b = b * (1f - ink) + ib * ink;
                }

                // Slightly solidify painted silhouette edges so anti-aliased outlines stay crisp
                float outA = a;
                if (a > 0.22f && a < 0.85f) outA = Math.Min(1f, a * 1.18f);

                int op = p * 4;
                oBuf[op] = ClampB(b * 255f);
                oBuf[op + 1] = ClampB(g * 255f);
                oBuf[op + 2] = ClampB(r * 255f);
                oBuf[op + 3] = ClampB(outA * 255f);
            }
        }

        byte[] finalBuf = new byte[stride * h];
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int p = y * w + x, i = y * stride + x * 4, op = p * 4;
                finalBuf[i] = (byte)oBuf[op];
                finalBuf[i + 1] = (byte)oBuf[op + 1];
                finalBuf[i + 2] = (byte)oBuf[op + 2];
                finalBuf[i + 3] = (byte)oBuf[op + 3];
            }
        }
        SetPixels(work, finalBuf);
        return work;
    }

    // Apply painterly filter cleanly inside each individual sprite-sheet frame rectangle (zero bleed between frames!)
    public static void RemasterSheetFrames(string sheetPath, int[][] frames, Profile prof) {
        using (Bitmap orig = (Bitmap)Image.FromFile(sheetPath)) {
            Bitmap sheet = EnsureArgb(orig);
            using (Graphics g = Graphics.FromImage(sheet)) {
                g.CompositingMode = CompositingMode.SourceCopy;
                g.InterpolationMode = InterpolationMode.NearestNeighbor;
                foreach (int[] f in frames) {
                    int fx = f[0], fy = f[1], fw = f[2], fh = f[3];
                    if (fx < 0 || fy < 0 || fw <= 2 || fh <= 2 || fx + fw > sheet.Width || fy + fh > sheet.Height) continue;
                    using (Bitmap cell = sheet.Clone(new Rectangle(fx, fy, fw, fh), PixelFormat.Format32bppArgb)) {
                        int removed;
                        using (Bitmap painted = ApplyPainterly(cell, prof, out removed)) {
                            g.DrawImage(painted, fx, fy, fw, fh);
                        }
                    }
                }
            }
            string tmp = sheetPath + ".tmp";
            sheet.Save(tmp, ImageFormat.Png);
            sheet.Dispose();
            orig.Dispose();
            System.IO.File.Delete(sheetPath);
            System.IO.File.Move(tmp, sheetPath);
        }
    }

    public static int RemasterSingleFile(string srcPath, string dstPath, int scaleFactor, Profile prof) {
        using (Bitmap orig = (Bitmap)Image.FromFile(srcPath)) {
            int tw = orig.Width * scaleFactor, th = orig.Height * scaleFactor;
            // For portraits already >= 540px tall, keep native resolution
            using (Bitmap up = (scaleFactor > 1) ? Upscale(orig, tw, th) : EnsureArgb(orig)) {
                int removed;
                using (Bitmap painted = ApplyPainterly(up, prof, out removed)) {
                    string tmp = dstPath + ".tmp";
                    painted.Save(tmp, ImageFormat.Png);
                    if (System.IO.File.Exists(dstPath)) System.IO.File.Delete(dstPath);
                    System.IO.File.Move(tmp, dstPath);
                    return removed;
                }
            }
        }
    }
}
'@

$cp = New-Object System.CodeDom.Compiler.CompilerParameters
$cp.ReferencedAssemblies.Add('System.dll') | Out-Null
$cp.ReferencedAssemblies.Add('System.Drawing.dll') | Out-Null
Add-Type -TypeDefinition $code -CompilerParameters $cp

$scratch = 'C:\Users\armil\.gemini\antigravity\brain\d0f50c7c-9be3-4f99-88ff-8aff038cf09e\scratch'
$bkBest = Join-Path $scratch 'backup_bestiary'
$bkHeroes = Join-Path $scratch 'backup_heroes'
$live = 'd:\vhargoth\assets\sprites'

function New-Profile {
    param([string]$Name)
    $p = New-Object PainterlyRemaster+Profile
    $p.Name = $Name
    $p.Contrast = 1.12; $p.Saturation = 1.08; $p.Gamma = 0.96
    $p.LightR = 0.85; $p.LightG = 0.88; $p.LightB = 1.0; $p.LightStrength = 0.14
    $p.ShadowR = 0.35; $p.ShadowG = 0.25; $p.ShadowB = 0.40; $p.ShadowStrength = 0.20
    $p.SpecularStrength = 0.18
    $p.InkStrength = 0.62; $p.InkR = 22; $p.InkG = 11; $p.InkB = 16
    $p.RimStrength = 0.18; $p.RimR = 0.85; $p.RimG = 0.88; $p.RimB = 1.0
    $p.SmoothRadius = 2; $p.ColorSigma = 0.11; $p.UnsharpAmount = 0.24
    $p.HueShiftDeg = 0; $p.Warmth = 0; $p.EmissiveBoost = 0.25; $p.EmissiveTint = $false
    $p.SculptSilhouette = $false; $p.StripScanlines = $true
    return $p
}

# Material-specific artistic profiles
$profKnight = New-Profile 'rose_knight'
$profKnight.Contrast = 1.18; $profKnight.Saturation = 1.14; $profKnight.Gamma = 0.95
$profKnight.SpecularStrength = 0.28; $profKnight.InkStrength = 0.72
$profKnight.RimStrength = 0.22; $profKnight.RimR = 0.92; $profKnight.RimG = 0.78; $profKnight.RimB = 0.84
$profKnight.SmoothRadius = 2; $profKnight.ColorSigma = 0.10; $profKnight.UnsharpAmount = 0.22
$profKnight.EmissiveBoost = 0.35

$profCrystalWolf = New-Profile 'rose_wolf'
$profCrystalWolf.Contrast = 1.16; $profCrystalWolf.Saturation = 1.18; $profCrystalWolf.Gamma = 0.94
$profCrystalWolf.LightR = 0.72; $profCrystalWolf.LightG = 0.94; $profCrystalWolf.LightB = 1.0; $profCrystalWolf.LightStrength = 0.20
$profCrystalWolf.SpecularStrength = 0.34; $profCrystalWolf.InkStrength = 0.66
$profCrystalWolf.RimStrength = 0.28; $profCrystalWolf.RimR = 0.66; $profCrystalWolf.RimG = 0.94; $profCrystalWolf.RimB = 1.0
$profCrystalWolf.Warmth = -0.18; $profCrystalWolf.SmoothRadius = 2; $profCrystalWolf.ColorSigma = 0.11; $profCrystalWolf.UnsharpAmount = 0.28

$profRoseDruid = New-Profile 'rose_druid'
$profRoseDruid.Contrast = 1.16; $profRoseDruid.Saturation = 1.16; $profRoseDruid.Gamma = 0.96
$profRoseDruid.LightR = 1.0; $profRoseDruid.LightG = 0.86; $profRoseDruid.LightB = 0.82; $profRoseDruid.LightStrength = 0.15
$profRoseDruid.SpecularStrength = 0.16; $profRoseDruid.InkStrength = 0.68
$profRoseDruid.RimStrength = 0.22; $profRoseDruid.RimR = 0.96; $profRoseDruid.RimG = 0.56; $profRoseDruid.RimB = 0.66
$profRoseDruid.EmissiveBoost = 0.42; $profRoseDruid.SmoothRadius = 2; $profRoseDruid.ColorSigma = 0.10; $profRoseDruid.UnsharpAmount = 0.26

$profTutBoss = New-Profile 'tut_boss'
$profTutBoss.Contrast = 1.12; $profTutBoss.Saturation = 1.14; $profTutBoss.Gamma = 0.82
$profTutBoss.LightR = 0.88; $profTutBoss.LightG = 0.90; $profTutBoss.LightB = 1.0; $profTutBoss.LightStrength = 0.26
$profTutBoss.ShadowR = 0.34; $profTutBoss.ShadowG = 0.20; $profTutBoss.ShadowB = 0.26; $profTutBoss.ShadowStrength = 0.14
$profTutBoss.SpecularStrength = 0.38; $profTutBoss.InkStrength = 0.42; $profTutBoss.InkR = 18; $profTutBoss.InkG = 10; $profTutBoss.InkB = 14
$profTutBoss.RimStrength = 0.24; $profTutBoss.RimR = 0.95; $profTutBoss.RimG = 0.48; $profTutBoss.RimB = 0.52
$profTutBoss.EmissiveBoost = 0.45; $profTutBoss.SmoothRadius = 2; $profTutBoss.ColorSigma = 0.10; $profTutBoss.UnsharpAmount = 0.28

$profForestDruid = New-Profile 'druida_corazzato'
$profForestDruid.Contrast = 1.10; $profForestDruid.Saturation = 1.18; $profForestDruid.Gamma = 0.88
$profForestDruid.InkStrength = 0.46
$profForestDruid.RimStrength = 0.20; $profForestDruid.RimR = 0.78; $profForestDruid.RimG = 0.62; $profForestDruid.RimB = 1.0
$profForestDruid.EmissiveBoost = 0.45; $profForestDruid.SmoothRadius = 2; $profForestDruid.ColorSigma = 0.11; $profForestDruid.UnsharpAmount = 0.26

$profImp = New-Profile 'folletto'
$profImp.Contrast = 1.10; $profImp.Saturation = 1.16; $profImp.Gamma = 0.86
$profImp.SpecularStrength = 0.28; $profImp.InkStrength = 0.44
$profImp.RimStrength = 0.20; $profImp.RimR = 0.78; $profImp.RimG = 0.92; $profImp.RimB = 0.72
$profImp.EmissiveBoost = 0.40; $profImp.SmoothRadius = 2; $profImp.ColorSigma = 0.11; $profImp.UnsharpAmount = 0.28

$profWolf = New-Profile 'lupo'
$profWolf.Contrast = 1.16; $profWolf.Saturation = 1.08; $profWolf.Gamma = 0.95
$profWolf.SpecularStrength = 0.22; $profWolf.InkStrength = 0.64
$profWolf.RimStrength = 0.24; $profWolf.RimR = 0.78; $profWolf.RimG = 0.86; $profWolf.RimB = 0.98
$profWolf.SmoothRadius = 2; $profWolf.ColorSigma = 0.10; $profWolf.UnsharpAmount = 0.26

# ---- Distinct Boss Portraits (breaking ALL 4 duplicate MD5 pairs + stripping scan-lines!) ----
# Pair 1: rabbia (molten crimson ember-forged iron) vs edran (cool noble silver-slate steel)
$profRabbia = New-Profile 'rabbia'
$profRabbia.Contrast = 1.24; $profRabbia.Saturation = 1.28; $profRabbia.Gamma = 0.92; $profRabbia.Warmth = 0.55
$profRabbia.LightR = 1.0; $profRabbia.LightG = 0.42; $profRabbia.LightB = 0.22; $profRabbia.LightStrength = 0.26
$profRabbia.ShadowR = 0.42; $profRabbia.ShadowG = 0.08; $profRabbia.ShadowB = 0.12; $profRabbia.ShadowStrength = 0.28
$profRabbia.SpecularStrength = 0.30; $profRabbia.InkStrength = 0.68
$profRabbia.RimStrength = 0.42; $profRabbia.RimR = 1.0; $profRabbia.RimG = 0.28; $profRabbia.RimB = 0.18
$profRabbia.EmissiveBoost = 0.55; $profRabbia.EmissiveTint = $true; $profRabbia.EmissiveR = 0.85; $profRabbia.EmissiveG = 0.20; $profRabbia.EmissiveB = 0.08
$profRabbia.SmoothRadius = 1; $profRabbia.ColorSigma = 0.09; $profRabbia.UnsharpAmount = 0.34

$profEdran = New-Profile 'edran'
$profEdran.Contrast = 1.14; $profEdran.Saturation = 1.06; $profEdran.Gamma = 0.97; $profEdran.Warmth = -0.35
$profEdran.LightR = 0.80; $profEdran.LightG = 0.90; $profEdran.LightB = 1.0; $profEdran.LightStrength = 0.20
$profEdran.SpecularStrength = 0.28; $profEdran.InkStrength = 0.60
$profEdran.RimStrength = 0.24; $profEdran.RimR = 0.72; $profEdran.RimG = 0.84; $profEdran.RimB = 1.0
$profEdran.SmoothRadius = 1; $profEdran.ColorSigma = 0.09; $profEdran.UnsharpAmount = 0.32

# Pair 2: paura (ghostly abyssal-indigo drowned queen) vs angelo_luce (alabaster-ivory & antique-gold celestial)
$profPaura = New-Profile 'paura'
$profPaura.Contrast = 1.22; $profPaura.Saturation = 1.22; $profPaura.Gamma = 0.92; $profPaura.HueShiftDeg = 68; $profPaura.Warmth = -0.45
$profPaura.LightR = 0.58; $profPaura.LightG = 0.42; $profPaura.LightB = 1.0; $profPaura.LightStrength = 0.24
$profPaura.ShadowR = 0.14; $profPaura.ShadowG = 0.08; $profPaura.ShadowB = 0.34; $profPaura.ShadowStrength = 0.32
$profPaura.RimStrength = 0.38; $profPaura.RimR = 0.58; $profPaura.RimG = 0.45; $profPaura.RimB = 1.0
$profPaura.EmissiveBoost = 0.48; $profPaura.SmoothRadius = 1; $profPaura.ColorSigma = 0.09; $profPaura.UnsharpAmount = 0.32

$profAngelo = New-Profile 'angelo_luce'
$profAngelo.Contrast = 1.16; $profAngelo.Saturation = 0.82; $profAngelo.Gamma = 0.86; $profAngelo.HueShiftDeg = -132; $profAngelo.Warmth = 0.62
$profAngelo.LightR = 1.0; $profAngelo.LightG = 0.94; $profAngelo.LightB = 0.72; $profAngelo.LightStrength = 0.30
$profAngelo.ShadowR = 0.56; $profAngelo.ShadowG = 0.46; $profAngelo.ShadowB = 0.34; $profAngelo.ShadowStrength = 0.14
$profAngelo.SpecularStrength = 0.42; $profAngelo.InkStrength = 0.48; $profAngelo.InkR = 52; $profAngelo.InkG = 38; $profAngelo.InkB = 20
$profAngelo.RimStrength = 0.46; $profAngelo.RimR = 1.0; $profAngelo.RimG = 0.92; $profAngelo.RimB = 0.62
$profAngelo.EmissiveBoost = 0.50; $profAngelo.SmoothRadius = 1; $profAngelo.ColorSigma = 0.09; $profAngelo.UnsharpAmount = 0.30

# Pair 3: avidita (tarnished antique-gold & bronze royal plate) vs re_oscurita (void-obsidian & crimson-violet cracks)
$profAvidita = New-Profile 'avidita'
$profAvidita.Contrast = 1.20; $profAvidita.Saturation = 1.38; $profAvidita.Gamma = 0.93; $profAvidita.Warmth = 0.68
$profAvidita.LightR = 1.0; $profAvidita.LightG = 0.82; $profAvidita.LightB = 0.32; $profAvidita.LightStrength = 0.28
$profAvidita.ShadowR = 0.32; $profAvidita.ShadowG = 0.22; $profAvidita.ShadowB = 0.08; $profAvidita.ShadowStrength = 0.24
$profAvidita.SpecularStrength = 0.40; $profAvidita.InkStrength = 0.64
$profAvidita.RimStrength = 0.38; $profAvidita.RimR = 1.0; $profAvidita.RimG = 0.80; $profAvidita.RimB = 0.28
$profAvidita.EmissiveBoost = 0.48; $profAvidita.EmissiveTint = $true; $profAvidita.EmissiveR = 0.80; $profAvidita.EmissiveG = 0.60; $profAvidita.EmissiveB = 0.14
$profAvidita.SmoothRadius = 1; $profAvidita.ColorSigma = 0.09; $profAvidita.UnsharpAmount = 0.34

$profReOsc = New-Profile 're_oscurita'
$profReOsc.Contrast = 1.26; $profReOsc.Saturation = 1.22; $profReOsc.Gamma = 1.08; $profReOsc.Warmth = -0.22
$profReOsc.LightR = 0.86; $profReOsc.LightG = 0.18; $profReOsc.LightB = 0.48; $profReOsc.LightStrength = 0.22
$profReOsc.ShadowR = 0.10; $profReOsc.ShadowG = 0.04; $profReOsc.ShadowB = 0.16; $profReOsc.ShadowStrength = 0.36
$profReOsc.SpecularStrength = 0.34; $profReOsc.InkStrength = 0.72; $profReOsc.InkR = 12; $profReOsc.InkG = 6; $profReOsc.InkB = 18
$profReOsc.RimStrength = 0.44; $profReOsc.RimR = 0.88; $profReOsc.RimG = 0.16; $profReOsc.RimB = 0.36
$profReOsc.EmissiveBoost = 0.62; $profReOsc.EmissiveTint = $true; $profReOsc.EmissiveR = 0.78; $profReOsc.EmissiveG = 0.12; $profReOsc.EmissiveB = 0.42
$profReOsc.SmoothRadius = 1; $profReOsc.ColorSigma = 0.09; $profReOsc.UnsharpAmount = 0.34

# Pair 4: invidia (sculpted venom-emerald thorn chitin) vs ombra_equilibrio (twilight silver-moonlight & ash)
$profInvidia = New-Profile 'invidia'
$profInvidia.Contrast = 1.16; $profInvidia.Saturation = 1.28; $profInvidia.Gamma = 0.94
$profInvidia.SculptSilhouette = $true
$profInvidia.SculptR = 0.06; $profInvidia.SculptG = 0.26; $profInvidia.SculptB = 0.12
$profInvidia.SculptRimR = 0.22; $profInvidia.SculptRimG = 0.88; $profInvidia.SculptRimB = 0.38
$profInvidia.RimStrength = 0.14; $profInvidia.RimR = 0.18; $profInvidia.RimG = 0.72; $profInvidia.RimB = 0.32
$profInvidia.SpecularStrength = 0.18; $profInvidia.InkStrength = 0.34
$profInvidia.EmissiveBoost = 0.72; $profInvidia.EmissiveTint = $true; $profInvidia.EmissiveR = 0.18; $profInvidia.EmissiveG = 0.95; $profInvidia.EmissiveB = 0.36
$profInvidia.SmoothRadius = 2; $profInvidia.ColorSigma = 0.11; $profInvidia.UnsharpAmount = 0.22

$profOmbra = New-Profile 'ombra_equilibrio'
$profOmbra.Contrast = 1.16; $profOmbra.Saturation = 0.65; $profOmbra.Gamma = 0.94; $profOmbra.HueShiftDeg = 128
$profOmbra.SculptSilhouette = $true
$profOmbra.SculptR = 0.20; $profOmbra.SculptG = 0.18; $profOmbra.SculptB = 0.30
$profOmbra.SculptRimR = 0.80; $profOmbra.SculptRimG = 0.76; $profOmbra.SculptRimB = 0.98
$profOmbra.RimStrength = 0.18; $profOmbra.RimR = 0.76; $profOmbra.RimG = 0.72; $profOmbra.RimB = 0.96
$profOmbra.SpecularStrength = 0.22; $profOmbra.InkStrength = 0.34; $profOmbra.InkR = 14; $profOmbra.InkG = 12; $profOmbra.InkB = 22
$profOmbra.EmissiveBoost = 0.65; $profOmbra.EmissiveTint = $true; $profOmbra.EmissiveR = 0.76; $profOmbra.EmissiveG = 0.70; $profOmbra.EmissiveB = 1.0
$profOmbra.SmoothRadius = 2; $profOmbra.ColorSigma = 0.11; $profOmbra.UnsharpAmount = 0.22

$profHero = New-Profile 'vegliante'
$profHero.Contrast = 1.14; $profHero.Saturation = 1.10; $profHero.Gamma = 0.96
$profHero.SpecularStrength = 0.24; $profHero.InkStrength = 0.62
$profHero.RimStrength = 0.20; $profHero.RimR = 0.88; $profHero.RimG = 0.82; $profHero.RimB = 0.96
$profHero.SmoothRadius = 1; $profHero.ColorSigma = 0.09; $profHero.UnsharpAmount = 0.26

$totalLines = 0
$processed = 0

# 1) Remaster Rose Sheets (cavaliere, lupo, druido) per-frame inside exact ROSE_SPRITES bounds (NEVER regina!)
if (-not $SkipSheets) {
  $roseMetaJson = node -e "const fs=require('fs'),s=fs.readFileSync('d:/vhargoth/js/data/roseSprites.js','utf8'),w={};new Function('window',s)(w);const o={};for(const k of ['cavaliere','lupo','druido']){o[k]=[];for(const fs of Object.values(w.ROSE_SPRITES[k].anims))for(const f of fs)o[k].push([f[0],f[1],f[2],f[3]]);}console.log(JSON.stringify(o));"
  $roseMeta = $roseMetaJson | ConvertFrom-Json
  foreach ($k in @('cavaliere', 'lupo', 'druido')) {
      $sheetPath = Join-Path $live "rose\$k.png"
      $prof = if ($k -eq 'cavaliere') { $profKnight } elseif ($k -eq 'lupo') { $profCrystalWolf } else { $profRoseDruid }
      $arr = New-Object 'int[][]' $roseMeta.$k.Count
      for ($i = 0; $i -lt $roseMeta.$k.Count; $i++) {
          $f = $roseMeta.$k[$i]
          $arr[$i] = [int[]]@($f[0], $f[1], $f[2], $f[3])
      }
      [PainterlyRemaster]::RemasterSheetFrames($sheetPath, $arr, $prof)
      Write-Output ("SHEET rose\{0}.png ({1} frames)" -f $k, $arr.Length)
      $processed++
  }
}

# 2) Remaster Bestiary Standalone Files from clean backups
Get-ChildItem $bkBest -File -Filter '*.png' | Sort-Object Name | ForEach-Object {
    $name = $_.Name
    if ($FilterPattern -and $name -notmatch $FilterPattern) { return }
    $dst = Join-Path $live $name
    $scale = 1
    $prof = $profTutBoss
    if ($name -like 'tut_boss_*') { $scale = 2; $prof = $profTutBoss }
    elseif ($name -like 'druida_corazzato*') { $scale = 3; $prof = $profForestDruid }
    elseif ($name -like 'folletto_*') { $scale = 3; $prof = $profImp }
    elseif ($name -like 'lupo_*') { $scale = 2; $prof = $profWolf } # Keeps exact height for drawWolf (img.height / 260)
    elseif ($name -like 'rabbia_*') { $scale = 1; $prof = $profRabbia }
    elseif ($name -like 'paura_*') { $scale = 1; $prof = $profPaura }
    elseif ($name -like 'angelo_luce_*') { $scale = 1; $prof = $profAngelo }
    elseif ($name -like 'avidita_*') { $scale = 1; $prof = $profAvidita }
    elseif ($name -like 're_oscurita_*') { $scale = 1; $prof = $profReOsc }
    elseif ($name -like 'invidia_*') { $scale = 3; $prof = $profInvidia }
    elseif ($name -like 'ombra_equilibrio_*') { $scale = 3; $prof = $profOmbra }
    $rem = [PainterlyRemaster]::RemasterSingleFile($_.FullName, $dst, $scale, $prof)
    $totalLines += $rem
    $processed++
}
Write-Output "BESTIARY_DONE count=$processed linesRemoved=$totalLines"

# 3) Remaster Heroes (edran_* distinct from rabbia, vegliante_* low-res 2x painterly HD)
$heroLines = 0
$heroCount = 0
if (-not $SkipHeroes) {
  $lowResVeg = @('vegliante_attack.png','vegliante_back.png','vegliante_death.png','vegliante_dodge.png','vegliante_front.png','vegliante_hit.png','vegliante_idle.png','vegliante_interact.png','vegliante_jump.png','vegliante_q34.png','vegliante_run0.png','vegliante_run1.png','vegliante_run2.png','vegliante_run3.png','vegliante_run4.png','vegliante_walk0.png','vegliante_walk1.png','vegliante_walk2.png','vegliante_walk3.png')
  Get-ChildItem $bkHeroes -File -Filter '*.png' | Sort-Object Name | ForEach-Object {
      $name = $_.Name
      $dst = Join-Path $live $name
      if ($name -like 'edran_*') {
          $rem = [PainterlyRemaster]::RemasterSingleFile($_.FullName, $dst, 1, $profEdran)
      } elseif ($lowResVeg -contains $name) {
          $rem = [PainterlyRemaster]::RemasterSingleFile($_.FullName, $dst, 2, $profHero)
      } else {
          $rem = [PainterlyRemaster]::RemasterSingleFile($_.FullName, $dst, 1, $profHero)
      }
      $heroLines += $rem
      $heroCount++
  }
}
Write-Output "HEROES_DONE count=$heroCount linesRemoved=$heroLines"
