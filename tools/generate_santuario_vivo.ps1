$ErrorActionPreference = 'Stop'

Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @"
using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

public static class SantuarioVivifier {
    private static float Clamp01(float v) { return v < 0f ? 0f : (v > 1f ? 1f : v); }
    private static float Smooth(float x, float a, float b) {
        float t = Clamp01((x - a) / (b - a));
        return t * t * (3f - 2f * t);
    }

    private static void RgbToHsv(float r, float g, float b, out float h, out float s, out float v) {
        float mx = Math.Max(r, Math.Max(g, b));
        float mn = Math.Min(r, Math.Min(g, b));
        float d = mx - mn;
        v = mx;
        s = mx <= 1e-5f ? 0f : d / mx;
        if (d <= 1e-5f) { h = 0f; return; }
        if (mx == r) h = 60f * (((g - b) / d) % 6f);
        else if (mx == g) h = 60f * ((b - r) / d + 2f);
        else h = 60f * ((r - g) / d + 4f);
        if (h < 0f) h += 360f;
    }

    private static void HsvToRgb(float h, float s, float v, out float r, out float g, out float b) {
        h = h % 360f;
        if (h < 0f) h += 360f;
        float c = v * s;
        float x = c * (1f - Math.Abs((h / 60f) % 2f - 1f));
        float m = v - c;
        if (h < 60f)      { r = c; g = x; b = 0; }
        else if (h < 120f){ r = x; g = c; b = 0; }
        else if (h < 180f){ r = 0; g = c; b = x; }
        else if (h < 240f){ r = 0; g = x; b = c; }
        else if (h < 300f){ r = x; g = 0; b = c; }
        else              { r = c; g = 0; b = x; }
        r += m; g += m; b += m;
    }

    private static float HueLerp(float a, float b, float t) {
        float d = ((b - a + 540f) % 360f) - 180f;
        return (a + d * t + 360f) % 360f;
    }

    private static float[] BoxBlur(float[] src, int w, int h, int rad) {
        float[] tmp = new float[w * h];
        float[] dst = new float[w * h];
        float inv = 1f / (2 * rad + 1);
        for (int y = 0; y < h; y++) {
            int row = y * w;
            float sum = 0f;
            for (int x = -rad; x <= rad; x++) sum += src[row + Math.Max(0, Math.Min(w - 1, x))];
            for (int x = 0; x < w; x++) {
                tmp[row + x] = sum * inv;
                sum += src[row + Math.Min(w - 1, x + rad + 1)] - src[row + Math.Max(0, x - rad)];
            }
        }
        for (int x = 0; x < w; x++) {
            float sum = 0f;
            for (int y = -rad; y <= rad; y++) sum += tmp[Math.Max(0, Math.Min(h - 1, y)) * w + x];
            for (int y = 0; y < h; y++) {
                dst[y * w + x] = sum * inv;
                sum += tmp[Math.Min(h - 1, y + rad + 1) * w + x] - tmp[Math.Max(0, y - rad) * w + x];
            }
        }
        return dst;
    }

    public static void Process(string inPath, string outPath) {
        using (Bitmap src = new Bitmap(inPath))
        using (Bitmap bmp = new Bitmap(src.Width, src.Height, PixelFormat.Format24bppRgb)) {
            using (Graphics gr = Graphics.FromImage(bmp)) {
                gr.DrawImage(src, 0, 0, src.Width, src.Height);
            }
            int w = bmp.Width, h = bmp.Height;
            float sc = w / 1024f;
            Rectangle rect = new Rectangle(0, 0, w, h);
            BitmapData data = bmp.LockBits(rect, ImageLockMode.ReadWrite, PixelFormat.Format24bppRgb);
            int stride = data.Stride;
            byte[] buf = new byte[stride * h];
            Marshal.Copy(data.Scan0, buf, 0, buf.Length);

            float cx = w * 0.499f, cy = h * 0.497f;
            float[] runeMask = new float[w * h];
            float[] runeLum = new float[w * h];

            // Pass 1: build purple rune energy mask inside the central circle
            float rMin = 22f * sc, rMax = 152f * sc;
            for (int y = 0; y < h; y++) {
                int rowOff = y * stride;
                for (int x = 0; x < w; x++) {
                    int idx = rowOff + x * 3;
                    float b = buf[idx] / 255f, g = buf[idx + 1] / 255f, r = buf[idx + 2] / 255f;
                    float dx = x - cx, dy = y - cy;
                    float dist = (float)Math.Sqrt(dx * dx + dy * dy);
                    if (dist > rMax || dist < rMin) continue;
                    float hue, sat, val;
                    RgbToHsv(r, g, b, out hue, out sat, out val);
                    float inRing = Smooth(rMax - dist, 0f, 18f * sc) * Smooth(dist - rMin, 0f, 8f * sc);
                    float purpleHue = 1f - Smooth(Math.Abs(((hue - 292f + 540f) % 360f) - 180f), 34f, 68f);
                    float m = inRing * purpleHue * Smooth(sat, 0.11f, 0.30f) * Smooth(val, 0.12f, 0.30f);
                    runeMask[y * w + x] = m;
                    runeLum[y * w + x] = m * (val * 1.25f + 0.12f);
                }
            }

            // Smooth rune mask and golden bloom (scaled to image resolution)
            float[] runeBlurSmall = BoxBlur(runeLum, w, h, Math.Max(2, (int)Math.Round(2.5f * sc)));
            float[] runeBlurWide = BoxBlur(runeLum, w, h, Math.Max(4, (int)Math.Round(8f * sc)));
            float[] mossRaw = new float[w * h];

            // Pass 2: build lush moss/earth mask (strictly protecting pure grey stone & torch flames)
            float ringExclude = 136f * sc;
            float courtOuter = 545f * sc;
            float torchRad = 48f * sc;
            float[,] torches = {
                {448f * sc, 158f * sc}, {576f * sc, 158f * sc},
                {803f * sc, 428f * sc}, {805f * sc, 555f * sc},
                {193f * sc, 550f * sc}, {445f * sc, 750f * sc}, {573f * sc, 758f * sc}
            };

            for (int y = 0; y < h; y++) {
                int rowOff = y * stride;
                for (int x = 0; x < w; x++) {
                    int idx = rowOff + x * 3;
                    float b = buf[idx] / 255f, g = buf[idx + 1] / 255f, r = buf[idx + 2] / 255f;
                    float dx = x - cx, dy = y - cy;
                    float dist = (float)Math.Sqrt(dx * dx + dy * dy);
                    if (dist < ringExclude) continue; // keep central stone rune ring sacred gold/stone

                    float hue, sat, val;
                    RgbToHsv(r, g, b, out hue, out sat, out val);

                    // Protect bright warm orange torch flames & embers
                    float isFlame = Smooth(val, 0.42f, 0.65f) * Smooth(sat, 0.34f, 0.56f) *
                                    (1f - Smooth(Math.Abs(((hue - 26f + 540f) % 360f) - 180f), 22f, 44f));
                    if (isFlame > 0.25f) continue;

                    // Earthy brown, olive, dry moss, dead leaves (hue 15..140)
                    float warmEarth = (1f - Smooth(Math.Abs(((hue - 44f + 540f) % 360f) - 180f), 34f, 60f))
                                    * Smooth(sat, 0.08f, 0.24f) * Smooth(val, 0.05f, 0.18f) * (1f - Smooth(val, 0.44f, 0.68f));
                    float oliveMoss = (1f - Smooth(Math.Abs(((hue - 98f + 540f) % 360f) - 180f), 36f, 62f))
                                    * Smooth(sat, 0.06f, 0.20f) * Smooth(val, 0.04f, 0.16f);

                    // Courtyard soil & dry grass beds (warmer than blue-grey stone: r - b > 0.014)
                    float rbDiff = r - b;
                    float dirtTint = Smooth(rbDiff, 0.014f, 0.072f) * Smooth(val, 0.06f, 0.18f) * (1f - Smooth(val, 0.40f, 0.60f));

                    // Keep within cloister/garden region (fade near very outer black border)
                    float inCourt = Smooth(courtOuter - dist, 0f, 110f * sc);
                    // Protect blue-grey stone paving & walls
                    float notBlueStone = 1f - Smooth(b - r, 0.012f, 0.055f);

                    // Avoid turning bright torches' warm halos green
                    float torchNear = 0f;
                    for (int k = 0; k < 7; k++) {
                        float tdx = x - torches[k, 0], tdy = y - torches[k, 1];
                        float td = (float)Math.Sqrt(tdx * tdx + tdy * tdy);
                        if (td < torchRad) torchNear = Math.Max(torchNear, Smooth(torchRad - td, 0f, 34f * sc));
                    }

                    float m = Math.Max(Math.Max(warmEarth * 1.1f, oliveMoss * 1.25f), dirtTint * 0.95f);
                    mossRaw[y * w + x] = Clamp01(m * inCourt * notBlueStone * (1f - isFlame) * (1f - torchNear * 0.92f));
                }
            }
            float[] mossMask = BoxBlur(mossRaw, w, h, Math.Max(2, (int)Math.Round(1.8f * sc)));

            // Pass 3: compose awakened sanctuary image
            float warmReachMax = 640f * sc;
            float coreSigma = 195f * sc;
            for (int y = 0; y < h; y++) {
                int rowOff = y * stride;
                for (int x = 0; x < w; x++) {
                    int p = y * w + x;
                    int idx = rowOff + x * 3;
                    float b = buf[idx] / 255f, g = buf[idx + 1] / 255f, r = buf[idx + 2] / 255f;
                    float hue, sat, val;
                    RgbToHsv(r, g, b, out hue, out sat, out val);

                    float dx = x - cx, dy = y - cy;
                    float dist = (float)Math.Sqrt(dx * dx + dy * dy);

                    // A) Warm sacred lighting shift (replaces cold blue-slate shadow feel with warm silver-gold daylight)
                    float warmReach = Smooth(warmReachMax - dist, 0f, 250f * sc);
                    float coreWarm = (float)Math.Exp(-(dist * dist) / (2f * coreSigma * coreSigma));
                    float luma = 0.299f * r + 0.587f * g + 0.114f * b;
                    float midMask = Smooth(luma, 0.03f, 0.20f);

                    r += midMask * (0.052f * warmReach + 0.088f * coreWarm);
                    g += midMask * (0.042f * warmReach + 0.066f * coreWarm);
                    b += midMask * (0.010f * warmReach + 0.014f * coreWarm);

                    // B) Subtle sunlit warm ivory lift on stone flags near center
                    float stoneLift = (1f - mossMask[p]) * (1f - runeMask[p]) * Smooth(luma, 0.08f, 0.34f) * warmReach;
                    r += stoneLift * 0.045f;
                    g += stoneLift * 0.036f;
                    b += stoneLift * 0.012f;

                    // C) Lush emerald/moss transformation on earth, moss, dead shrubs & fallen leaves
                    float mm = mossMask[p];
                    if (mm > 0.01f) {
                        float mh, ms, mv;
                        RgbToHsv(Clamp01(r), Clamp01(g), Clamp01(b), out mh, out ms, out mv);
                        float sunVar = 0.5f + 0.5f * (float)Math.Sin((x / sc) * 0.017f + (y / sc) * 0.013f);
                        float targetH = 108f - sunVar * 14f; // rich dark emerald to warm moss-gold-green (94..108)
                        float nh = HueLerp(mh, targetH, mm * 0.92f);
                        float ns = Clamp01(ms + mm * (0.36f - ms * 0.22f) + 0.06f * mm);
                        ns = Math.Min(ns, 0.58f);
                        float nv = Clamp01(mv * (1f + mm * (0.36f + sunVar * 0.18f)) + mm * 0.032f);
                        float mr, mg, mb;
                        HsvToRgb(nh, ns, nv, out mr, out mg, out mb);
                        r = r * (1f - mm) + mr * mm;
                        g = g * (1f - mm) + mg * mm;
                        b = b * (1f - mm) + mb * mm;
                    }

                    // D) Soft emerald vitality in upper-left forest silhouettes (smoothly feathered horizontally)
                    if (y < 255f * sc && x < 460f * sc && dist > 250f * sc) {
                        float forest = Smooth(255f * sc - y, 0f, 120f * sc)
                                     * Smooth(460f * sc - x, 0f, 140f * sc)
                                     * Smooth(val, 0.03f, 0.20f)
                                     * (1f - Smooth(val, 0.30f, 0.45f));
                        g += forest * 0.038f;
                        r += forest * 0.010f;
                        b -= forest * 0.014f;
                    }

                    // E) Central stone ring: strip residual purple tint and transform glowing runes to luminous antique gold & champagne white
                    if (dist < rMax + 10f * sc && dist > 16f * sc) {
                        float rm = runeMask[p];
                        if (rm > 0.01f) {
                            float rh, rs, rv;
                            RgbToHsv(Clamp01(r), Clamp01(g), Clamp01(b), out rh, out rs, out rv);
                            float core = Smooth(val, 0.36f, 0.78f);
                            float targetH = 42f + core * 7f;
                            float targetS = 0.78f - core * 0.44f;
                            float targetV = Clamp01(Math.Max(rv * 1.55f + 0.22f, 0.50f + core * 0.48f));
                            float gr2, gg2, gb2;
                            HsvToRgb(targetH, targetS, targetV, out gr2, out gg2, out gb2);
                            r = r * (1f - rm) + gr2 * rm;
                            g = g * (1f - rm) + gg2 * rm;
                            b = b * (1f - rm) + gb2 * rm;
                        }
                        // Remove faint residual violet glow bleed on surrounding stone inside the ring
                        float ringZone = Smooth(rMax + 4f * sc - dist, 0f, 20f * sc) * Smooth(dist - 16f * sc, 0f, 10f * sc);
                        if (ringZone > 0.01f && b > g + 0.015f && r > g - 0.02f) {
                            float pur = Clamp01(((b - g) + Math.Max(0f, r - g) * 0.65f) * 2.5f) * ringZone;
                            float neutral = (r + g + b) / 3f;
                            r = r * (1f - pur * 0.78f) + (neutral + 0.07f) * pur * 0.78f;
                            g = g * (1f - pur * 0.78f) + (neutral + 0.05f) * pur * 0.78f;
                            b = b * (1f - pur * 0.90f) + (neutral - 0.03f) * pur * 0.90f;
                        }
                        // Add soft golden bloom emanating from the awakened runes
                        float blS = runeBlurSmall[p];
                        float blW = runeBlurWide[p];
                        r += blS * 0.56f + blW * 0.44f;
                        g += blS * 0.43f + blW * 0.31f;
                        b += blS * 0.14f + blW * 0.07f;
                    }

                    // Gentle warm contrast clamp
                    r = Clamp01(r); g = Clamp01(g); b = Clamp01(b);
                    buf[idx]     = (byte)(b * 255f + 0.5f);
                    buf[idx + 1] = (byte)(g * 255f + 0.5f);
                    buf[idx + 2] = (byte)(r * 255f + 0.5f);
                }
            }

            Marshal.Copy(buf, 0, data.Scan0, buf.Length);
            bmp.UnlockBits(data);

            ImageCodecInfo jpgEnc = null;
            foreach (var c in ImageCodecInfo.GetImageEncoders()) {
                if (c.MimeType == "image/jpeg") { jpgEnc = c; break; }
            }
            EncoderParameters ep = new EncoderParameters(1);
            ep.Param[0] = new EncoderParameter(Encoder.Quality, 90L);
            bmp.Save(outPath, jpgEnc, ep);
        }
    }
}
"@

$inFile = 'd:\vhargoth\assets\backgrounds\santuario.jpg'
$outFile = 'd:\vhargoth\assets\backgrounds\santuario_vivo.jpg'
[SantuarioVivifier]::Process($inFile, $outFile)
$fi = Get-Item $outFile
Write-Host ("Generated " + $outFile + " (" + $fi.Length + " bytes)")
