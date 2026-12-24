# Vargoth - Dedicated High-Definition Painterly Remaster & Anchor Normalization for CAVALIERI DELLE ROSE ONLY
# Reads clean live-aligned backup from scratch\backup_cavaliere\cavaliere_live.png (NO double-filtering!).
# Upgrades all 50 frames to crisp 2x HD with Regina-matched blackened-silver & crimson velvet palette,
# fixes distorted idle[3], cleans transparency/halos, stabilizes foot anchors (ax, ay), packs into
# assets\sprites\rose\cavaliere.png, and updates ONLY ROSE_SPRITES.cavaliere in js\data\roseSprites.js.
$ErrorActionPreference = 'Stop'

$code = @'
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;

public class CavFrame {
    public string Anim;
    public int Index;
    public int SrcX, SrcY, SrcW, SrcH;
    public double OldAx, OldAy;
    public Bitmap Painted;
    public int OutX, OutY, OutW, OutH;
    public double NewAx, NewAy;
}

public static class CavaliereRemaster {
    static float Clamp01(float v) { return v < 0f ? 0f : (v > 1f ? 1f : v); }
    static byte ClampB(float v) { return v < 0f ? (byte)0 : (v > 255f ? (byte)255 : (byte)(v + 0.5f)); }

    static Bitmap Upscale2x(Bitmap src, int scale) {
        int nw = src.Width * scale, nh = src.Height * scale;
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

    // Subtle vertical breathing transform for replacing warped idle[3] using clean idle[1]
    static Bitmap MakeBreathingFrame(Bitmap baseIdle, float scaleY, float swayX) {
        int w = baseIdle.Width, h = baseIdle.Height;
        Bitmap dst = new Bitmap(w, h, PixelFormat.Format32bppArgb);
        using (Graphics g = Graphics.FromImage(dst)) {
            g.Clear(Color.Transparent);
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            g.SmoothingMode = SmoothingMode.HighQuality;
            float nh = h * scaleY;
            float dy = h - nh;
            g.DrawImage(baseIdle, new RectangleF(swayX, dy, w, nh), new RectangleF(0, 0, w, h), GraphicsUnit.Pixel);
        }
        return dst;
    }

    // Regina-matched Glass Gardens dark-fantasy shader for Cavaliere delle Rose
    static Bitmap PaintFrame(Bitmap src, bool preservePetals) {
        int w = src.Width, h = src.Height;
        Bitmap work = new Bitmap(w, h, PixelFormat.Format32bppArgb);
        using (Graphics g = Graphics.FromImage(work)) {
            g.Clear(Color.Transparent);
            g.CompositingMode = CompositingMode.SourceCopy;
            g.DrawImage(src, 0, 0, w, h);
        }
        BitmapData bd = work.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
        int st = bd.Stride;
        byte[] buf = new byte[st * h];
        Marshal.Copy(bd.Scan0, buf, 0, buf.Length);

        // 1) Strip invisible alpha haze & tiny disconnected specks (preserving petals/sparks when requested)
        for (int i = 0; i < buf.Length; i += 4) {
            if (buf[i + 3] < 12) { buf[i] = 0; buf[i + 1] = 0; buf[i + 2] = 0; buf[i + 3] = 0; }
        }
        if (!preservePetals) {
            int[] comp = new int[w * h];
            List<int> sizes = new List<int>(); sizes.Add(0);
            int nextId = 1;
            Queue<int> q = new Queue<int>();
            for (int y = 0; y < h; y++) {
                for (int x = 0; x < w; x++) {
                    int p = y * w + x;
                    if (comp[p] != 0 || buf[y * st + x * 4 + 3] < 20) continue;
                    int id = nextId++, sz = 0;
                    comp[p] = id; q.Enqueue(p);
                    while (q.Count > 0) {
                        int c = q.Dequeue(), cx = c % w, cy = c / w; sz++;
                        for (int dy = -1; dy <= 1; dy++) {
                            int ny = cy + dy; if (ny < 0 || ny >= h) continue;
                            for (int dx = -1; dx <= 1; dx++) {
                                if (dx == 0 && dy == 0) continue;
                                int nx = cx + dx; if (nx < 0 || nx >= w) continue;
                                int np = ny * w + nx;
                                if (comp[np] == 0 && buf[ny * st + nx * 4 + 3] >= 20) { comp[np] = id; q.Enqueue(np); }
                            }
                        }
                    }
                    sizes.Add(sz);
                }
            }
            int mainSz = 0;
            for (int id = 1; id < nextId; id++) if (sizes[id] > mainSz) mainSz = sizes[id];
            for (int y = 0; y < h; y++) {
                for (int x = 0; x < w; x++) {
                    int id = comp[y * w + x];
                    if (id > 0 && sizes[id] < 36 && sizes[id] * 180 < mainSz) {
                        int i = y * st + x * 4;
                        buf[i] = buf[i + 1] = buf[i + 2] = buf[i + 3] = 0;
                    }
                }
            }
        }

        // Convert to premultiplied float RGBA
        float[] R = new float[w * h], G = new float[w * h], B = new float[w * h], A = new float[w * h];
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int i = y * st + x * 4, p = y * w + x;
                float a = buf[i + 3] / 255f;
                A[p] = a;
                B[p] = (buf[i] / 255f) * a;
                G[p] = (buf[i + 1] / 255f) * a;
                R[p] = (buf[i + 2] / 255f) * a;
            }
        }

        // 2) Multi-scale edge-preserving bilateral painterly smoothing (smooth painted armor & crimson velvet!)
        float[] sR = new float[w * h], sG = new float[w * h], sB = new float[w * h];
        int rad = 3;
        float spSig2 = 2f * 2.2f * 2.2f;
        float cSig2 = 2f * 0.11f * 0.11f;
        for (int y = 0; y < h; y++) {
            int y0 = Math.Max(0, y - rad), y1 = Math.Min(h - 1, y + rad);
            for (int x = 0; x < w; x++) {
                int p = y * w + x;
                float ca = A[p];
                if (ca < 0.02f) continue;
                float cr = R[p] / ca, cg = G[p] / ca, cb = B[p] / ca;
                float ar = 0f, ag = 0f, ab = 0f, aw = 0f;
                int x0 = Math.Max(0, x - rad), x1 = Math.Min(w - 1, x + rad);
                for (int ny = y0; ny <= y1; ny++) {
                    int dy = ny - y;
                    for (int nx = x0; nx <= x1; nx++) {
                        int dx = nx - x;
                        int np = ny * w + nx;
                        float na = A[np];
                        if (na < 0.10f) continue;
                        float nr = R[np] / na, ng = G[np] / na, nb = B[np] / na;
                        float d2 = (nr - cr) * (nr - cr) + (ng - cg) * (ng - cg) + (nb - cb) * (nb - cb);
                        float wt = (float)Math.Exp(-(dx * dx + dy * dy) / spSig2 - d2 / cSig2) * na;
                        ar += nr * wt; ag += ng * wt; ab += nb * wt; aw += wt;
                    }
                }
                if (aw > 1e-4f) { sR[p] = ar / aw; sG[p] = ag / aw; sB[p] = ab / aw; }
                else { sR[p] = cr; sG[p] = cg; sB[p] = cb; }
            }
        }

        // Luma for Sobel normal/specular/crease
        float[] lum = new float[w * h];
        for (int p = 0; p < w * h; p++) lum[p] = 0.299f * sR[p] + 0.587f * sG[p] + 0.114f * sB[p];

        // 3) Regina-matched material shading: blackened silver plate + vivid crimson velvet + clean ink
        byte[] outBuf = new byte[st * h];
        for (int y = 0; y < h; y++) {
            int ym = Math.Max(0, y - 1), yp = Math.Min(h - 1, y + 1);
            for (int x = 0; x < w; x++) {
                int p = y * w + x;
                float a = A[p];
                if (a <= 0.01f) continue;
                int xm = Math.Max(0, x - 1), xp = Math.Min(w - 1, x + 1);

                float r = sR[p], g = sG[p], b = sB[p];
                // Subtle fine texture recovery against unsmoothed upscaled detail
                float origR = R[p] / a, origG = G[p] / a, origB = B[p] / a;
                r = Clamp01(r + (origR - r) * 0.26f);
                g = Clamp01(g + (origG - g) * 0.26f);
                b = Clamp01(b + (origB - b) * 0.26f);

                // Classify material from hue/ratios:
                //  A) Crimson cloak / tabard / rose crest / blood thorns (R dominant over G & B)
                //  B) Dark green vine/thorn highlights (G dominant slightly)
                //  C) Steel plate armor & greatsword (neutral/olive-gray)
                float redLead = r - Math.Max(g, b);
                float isRed = Clamp01((redLead - 0.05f) * 5.2f);
                float greenLead = g - Math.Max(r, b);
                float isGreen = Clamp01((greenLead - 0.03f) * 6.0f);
                float isSteel = Clamp01(1f - isRed * 1.1f - isGreen * 0.9f);
                float luma = 0.299f * r + 0.587f * g + 0.114f * b;

                // Steel: shift muddy olive/tan gray -> crisp cool blackened-silver gothic steel (matches Regina & Glass Garden!)
                if (isSteel > 0.01f) {
                    float m = isSteel;
                    float sr = luma * 0.94f + 0.02f;
                    float sg = luma * 0.96f + 0.02f;
                    float sb = luma * 1.07f + 0.035f;
                    // Gentle cool metallic S-curve
                    sr = Clamp01((sr - 0.42f) * 1.18f + 0.46f);
                    sg = Clamp01((sg - 0.42f) * 1.18f + 0.46f);
                    sb = Clamp01((sb - 0.42f) * 1.20f + 0.47f);
                    r = r * (1f - m * 0.72f) + sr * (m * 0.72f);
                    g = g * (1f - m * 0.72f) + sg * (m * 0.72f);
                    b = b * (1f - m * 0.72f) + sb * (m * 0.72f);
                }

                // Crimson cloth / rose petals: enrich to deep velvety Regina-matched scarlet/crimson
                if (isRed > 0.01f) {
                    float m = isRed;
                    float cr = Clamp01(r * 1.24f + 0.04f);
                    float cg = Clamp01(g * 0.72f);
                    float cb = Clamp01(b * 0.88f + 0.02f);
                    r = r * (1f - m * 0.85f) + cr * (m * 0.85f);
                    g = g * (1f - m * 0.85f) + cg * (m * 0.85f);
                    b = b * (1f - m * 0.85f) + cb * (m * 0.85f);
                }

                // Green thorns: rich emerald-pine dark fantasy shade
                if (isGreen > 0.01f) {
                    float m = isGreen;
                    r = r * (1f - m * 0.25f);
                    g = Clamp01(g + m * 0.05f);
                    b = Clamp01(b + m * 0.02f);
                }

                // Sobel lighting (cool moonlight top-left key light + warm burgundy shadow ambient)
                float gx = (lum[y * w + xp] - lum[y * w + xm]) * 1.4f + (lum[ym * w + xp] - lum[ym * w + xm]) * 0.6f + (lum[yp * w + xp] - lum[yp * w + xm]) * 0.6f;
                float gy = (lum[yp * w + x] - lum[ym * w + x]) * 1.4f + (lum[yp * w + xm] - lum[ym * w + xm]) * 0.6f + (lum[yp * w + xp] - lum[ym * w + xp]) * 0.6f;
                float grad = (float)Math.Sqrt(gx * gx + gy * gy);
                float ndl = Clamp01((-gx * 0.72f - gy * 0.69f) * 2.5f);
                float ndd = Clamp01((gx * 0.72f + gy * 0.69f) * 2.0f);

                // Key light & metallic specular gleam
                float key = ndl * (0.16f + 0.12f * isSteel);
                r = Clamp01(r + key * 0.90f);
                g = Clamp01(g + key * 0.92f);
                b = Clamp01(b + key * 1.02f);

                float spec = Clamp01((luma - 0.50f) * 2.4f) * (0.4f + 0.6f * ndl) * (0.12f + 0.26f * isSteel);
                r = Clamp01(r + spec * 0.94f);
                g = Clamp01(g + spec * 0.97f);
                b = Clamp01(b + spec * 1.06f);

                // Subtle deep burgundy-slate crease shadow
                float sh = ndd * 0.18f;
                r = Clamp01(r * (1f - sh) + 0.14f * sh);
                g = Clamp01(g * (1f - sh) + 0.06f * sh);
                b = Clamp01(b * (1f - sh) + 0.11f * sh);

                // Outer edge rim highlight + razor-clean thin #160b10 dark-fantasy ink contour
                bool onOuter = (A[y * w + xm] < 0.22f || A[y * w + xp] < 0.22f || A[ym * w + x] < 0.22f || A[yp * w + x] < 0.22f);
                if (onOuter && a > 0.2f && y < h * 0.72f) {
                    // Subtle moonlight/rose silhouette rim so armor pops cleanly off dark Glass Garden floors
                    r = Clamp01(r + 0.07f);
                    g = Clamp01(g + 0.05f);
                    b = Clamp01(b + 0.08f);
                }
                float inkOuter = (onOuter && a > 0.25f) ? 0.54f : 0f;
                float inkCrease = Clamp01((grad - 0.17f) * 2.3f) * (1f - isRed * 0.35f) * 0.38f;
                float ink = Math.Min(0.76f, Math.Max(inkOuter, inkCrease));
                r = r * (1f - ink) + (22f / 255f) * ink;
                g = g * (1f - ink) + (11f / 255f) * ink;
                b = b * (1f - ink) + (16f / 255f) * ink;

                // De-fringe light semi-transparent edge alpha
                float outA = a;
                if (a > 0.18f && a < 0.85f) outA = Math.Min(1f, a * 1.15f);

                int i = y * st + x * 4;
                outBuf[i] = ClampB(b * 255f);
                outBuf[i + 1] = ClampB(g * 255f);
                outBuf[i + 2] = ClampB(r * 255f);
                outBuf[i + 3] = ClampB(outA * 255f);
            }
        }
        Marshal.Copy(outBuf, 0, bd.Scan0, outBuf.Length);
        work.UnlockBits(bd);
        return work;
    }

    // Tight crop with clean >=4px transparent padding & compute stabilized foot anchor (ax, ay)
    static void CropAndAnchor(CavFrame cf, Bitmap src, bool isDeath) {
        int w = src.Width, h = src.Height;
        BitmapData bd = src.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
        int st = bd.Stride;
        byte[] buf = new byte[st * h];
        Marshal.Copy(bd.Scan0, buf, 0, buf.Length);
        src.UnlockBits(bd);

        int minX = w, maxX = -1, minY = h, maxY = -1;
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                if (buf[y * st + x * 4 + 3] >= 18) {
                    if (x < minX) minX = x; if (x > maxX) maxX = x;
                    if (y < minY) minY = y; if (y > maxY) maxY = y;
                }
            }
        }
        if (maxX < minX) { cf.Painted = src; cf.OutW = w; cf.OutH = h; cf.NewAx = w / 2.0; cf.NewAy = h; return; }
        int pad = 4;
        int cw = (maxX - minX + 1) + pad * 2;
        int ch = (maxY - minY + 1) + pad * 2;
        Bitmap cropped = new Bitmap(cw, ch, PixelFormat.Format32bppArgb);
        using (Graphics g = Graphics.FromImage(cropped)) {
            g.Clear(Color.Transparent);
            g.CompositingMode = CompositingMode.SourceCopy;
            g.DrawImage(src, new Rectangle(pad, pad, maxX - minX + 1, maxY - minY + 1), new Rectangle(minX, minY, maxX - minX + 1, maxY - minY + 1), GraphicsUnit.Pixel);
        }
        src.Dispose();

        // Anchor X: weighted foot-base centroid (bottom 18% of opaque body), keeping stable grounding on boots!
        // Note: For death piles and wide attack swings we smoothly blend with scaled original anchor to preserve exact lunge direction.
        int footY0 = minY + (int)((maxY - minY) * 0.80);
        double sumX = 0, sumW = 0;
        for (int y = footY0; y <= maxY; y++) {
            for (int x = minX; x <= maxX; x++) {
                byte a = buf[y * st + x * 4 + 3];
                if (a >= 120) {
                    // Exclude thin bright slash tips when computing foot anchor
                    byte b = buf[y * st + x * 4], g = buf[y * st + x * 4 + 1], r = buf[y * st + x * 4 + 2];
                    if (r > 210 && g > 210 && b > 210) continue;
                    sumX += (x - minX + pad) * a;
                    sumW += a;
                }
            }
        }
        double footCx = sumW > 0 ? (sumX / sumW) : (cw * 0.5);
        double oldScaledAx = (cf.OldAx * 2.0) - minX + pad;
        double oldScaledAy = (cf.OldAy * 2.0) - minY + pad;

        cf.Painted = cropped;
        cf.OutW = cw;
        cf.OutH = ch;
        // Blend foot centroid strongly for idle/walk (eliminates jitter!), keep slight directionality for wide attacks/death
        if (cf.Anim.StartsWith("walk_") || cf.Anim == "idle") {
            cf.NewAx = Math.Round(footCx * 0.65 + oldScaledAx * 0.35, 1);
            cf.NewAy = (maxY - minY + 1) + pad;
        } else if (isDeath) {
            cf.NewAx = Math.Round(footCx * 0.35 + oldScaledAx * 0.65, 1);
            cf.NewAy = Math.Round(Math.Min(ch, oldScaledAy), 1);
        } else {
            cf.NewAx = Math.Round(footCx * 0.25 + oldScaledAx * 0.75, 1);
            cf.NewAy = (maxY - minY + 1) + pad;
        }
    }

    public static void Run(string srcSheetPath, string dstSheetPath, List<CavFrame> frames) {
        using (Bitmap sheet = (Bitmap)Image.FromFile(srcSheetPath)) {
            Bitmap idleRef = null;
            // First extract & paint idle[1] so we can repair distorted idle[3] cleanly!
            foreach (CavFrame cf in frames) {
                if (cf.Anim == "idle" && cf.Index == 1) {
                    using (Bitmap raw = sheet.Clone(new Rectangle(cf.SrcX, cf.SrcY, cf.SrcW, cf.SrcH), PixelFormat.Format32bppArgb)) {
                        idleRef = Upscale2x(raw, 2);
                    }
                    break;
                }
            }
            foreach (CavFrame cf in frames) {
                bool isDeath = cf.Anim == "death";
                bool preservePetals = isDeath || cf.Anim.StartsWith("attack_");
                Bitmap up;
                if (cf.Anim == "idle" && cf.Index == 3 && idleRef != null) {
                    // Replace distorted helmet idle[3] with clean breathing pose derived from idle[1]
                    up = MakeBreathingFrame(idleRef, 0.985f, 1.5f);
                } else {
                    using (Bitmap raw = sheet.Clone(new Rectangle(cf.SrcX, cf.SrcY, cf.SrcW, cf.SrcH), PixelFormat.Format32bppArgb)) {
                        up = Upscale2x(raw, 2);
                    }
                }
                Bitmap painted = PaintFrame(up, preservePetals);
                up.Dispose();
                CropAndAnchor(cf, painted, isDeath);
            }
            if (idleRef != null) idleRef.Dispose();
        }

        // Shelf-pack all 50 2x HD frames cleanly with 6px gutters (zero bleed between frames!)
        int maxRowW = 4096;
        int curX = 0, curY = 0, rowH = 0, gap = 6;
        int usedW = 0;
        List<CavFrame> ordered = new List<CavFrame>(frames);
        ordered.Sort((a, b) => b.OutH.CompareTo(a.OutH));
        foreach (CavFrame cf in ordered) {
            if (curX + cf.OutW > maxRowW && curX > 0) {
                curX = 0; curY += rowH + gap; rowH = 0;
            }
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
                foreach (CavFrame cf in frames) {
                    g.DrawImage(cf.Painted, cf.OutX, cf.OutY, cf.OutW, cf.OutH);
                    cf.Painted.Dispose();
                }
            }
            string tmp = dstSheetPath + ".tmp";
            atlas.Save(tmp, ImageFormat.Png);
        }
        if (File.Exists(dstSheetPath)) File.Delete(dstSheetPath);
        File.Move(dstSheetPath + ".tmp", dstSheetPath);
        Console.WriteLine(string.Format("PACKED {0} ({1}x{2}, {3} frames)", dstSheetPath, usedW, totalH, frames.Count));
    }
}
'@

$cp = New-Object System.CodeDom.Compiler.CompilerParameters
$cp.ReferencedAssemblies.Add('System.dll') | Out-Null
$cp.ReferencedAssemblies.Add('System.Drawing.dll') | Out-Null
Add-Type -TypeDefinition $code -CompilerParameters $cp

$scratch = 'C:\Users\armil\.gemini\antigravity\brain\d0f50c7c-9be3-4f99-88ff-8aff038cf09e\scratch'
$srcSheet = Join-Path $scratch 'backup_cavaliere\cavaliere_live.png'
$dstSheet = 'd:\vhargoth\assets\sprites\rose\cavaliere.png'

# Load existing ROSE_SPRITES.cavaliere rects cleanly via Node
$cavJson = node -e "const fs=require('fs'),s=fs.readFileSync('d:/vhargoth/js/data/roseSprites.js','utf8'),w={};new Function('window',s)(w);console.log(JSON.stringify(w.ROSE_SPRITES.cavaliere.anims));"
$cavAnims = $cavJson | ConvertFrom-Json
$list = New-Object 'System.Collections.Generic.List[CavFrame]'
foreach ($prop in $cavAnims.PSObject.Properties) {
    $an = $prop.Name; $arr = $prop.Value
    for ($i = 0; $i -lt $arr.Count; $i++) {
        $f = $arr[$i]
        $cf = New-Object CavFrame
        $cf.Anim = $an; $cf.Index = $i
        $cf.SrcX = [int]$f[0]; $cf.SrcY = [int]$f[1]; $cf.SrcW = [int]$f[2]; $cf.SrcH = [int]$f[3]
        $cf.OldAx = [double]$f[4]; $cf.OldAy = [double]$f[5]
        $list.Add($cf)
    }
}

[CavaliereRemaster]::Run($srcSheet, $dstSheet, $list)

# Build updated ONLY-cavaliere anims object and splice cleanly into roseSprites.js without touching regina/lupo/druido!
$newObj = [ordered]@{}
foreach ($prop in $cavAnims.PSObject.Properties) {
    $an = $prop.Name
    $items = @()
    foreach ($cf in ($list | Where-Object { $_.Anim -eq $an } | Sort-Object Index)) {
        $items += ,@($cf.OutX, $cf.OutY, $cf.OutW, $cf.OutH, $cf.NewAx, $cf.NewAy)
    }
    $newObj[$an] = $items
}
$newJson = ($newObj | ConvertTo-Json -Depth 4 -Compress)
$tmpJson = Join-Path $env:TEMP 'new_cav_anims.json'
[System.IO.File]::WriteAllText($tmpJson, $newJson, (New-Object System.Text.UTF8Encoding $false))

$patchJs = @'
const fs = require('fs');
const rsPath = 'd:/vhargoth/js/data/roseSprites.js';
const src = fs.readFileSync(rsPath, 'utf8');
const w = {}; new Function('window', src)(w);
const oldReg = JSON.stringify(w.ROSE_SPRITES.regina);
const oldLupo = JSON.stringify(w.ROSE_SPRITES.lupo);
const oldDruido = JSON.stringify(w.ROSE_SPRITES.druido);
const newCavAnims = JSON.parse(fs.readFileSync(process.argv[2], 'utf8').replace(/^\uFEFF/, ''));
w.ROSE_SPRITES.cavaliere.anims = newCavAnims;
if (JSON.stringify(w.ROSE_SPRITES.regina) !== oldReg) throw new Error('regina changed!');
if (JSON.stringify(w.ROSE_SPRITES.lupo) !== oldLupo) throw new Error('lupo changed!');
if (JSON.stringify(w.ROSE_SPRITES.druido) !== oldDruido) throw new Error('druido changed!');
// Preserve header comment exactly and emit ONE single non-shadowed declaration
const idx = src.indexOf('const ROSE_SPRITES');
const header = idx >= 0 ? src.slice(0, idx) : src.slice(0, src.indexOf('window.ROSE_SPRITES'));
const out = header + 'const ROSE_SPRITES = ' + JSON.stringify(w.ROSE_SPRITES) + ';\nwindow.ROSE_SPRITES = ROSE_SPRITES;\n';
fs.writeFileSync(rsPath, out, 'utf8');
console.log('UPDATED roseSprites.js (ONLY cavaliere; regina/lupo/druido unchanged!)');
'@
$tmpPatch = Join-Path $env:TEMP 'patch_cav.js'
[System.IO.File]::WriteAllText($tmpPatch, $patchJs, (New-Object System.Text.UTF8Encoding $false))
node $tmpPatch $tmpJson
Remove-Item $tmpJson, $tmpPatch -Force
