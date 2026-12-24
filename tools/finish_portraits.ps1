param(
  [string]$Root = "d:\vhargoth"
)
$ErrorActionPreference = "Stop"

$cs = @"
using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;

public class FinishPortraits {
    public class ImgBuf {
        public int W, H;
        public byte[] B;
        public ImgBuf(int w, int h) { W = w; H = h; B = new byte[w * h * 4]; }
        public int Idx(int x, int y) { return (y * W + x) * 4; }
    }
    static ImgBuf Load(string p) {
        using (var s = new Bitmap(p)) {
            var r = new ImgBuf(s.Width, s.Height);
            using (var b = new Bitmap(s.Width, s.Height, PixelFormat.Format32bppArgb)) {
                using (var g = Graphics.FromImage(b)) g.DrawImage(s, 0, 0, s.Width, s.Height);
                var d = b.LockBits(new Rectangle(0, 0, s.Width, s.Height), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
                Marshal.Copy(d.Scan0, r.B, 0, r.B.Length);
                b.UnlockBits(d);
            }
            return r;
        }
    }
    static void Save(ImgBuf img, string p) {
        using (var b = new Bitmap(img.W, img.H, PixelFormat.Format32bppArgb)) {
            var d = b.LockBits(new Rectangle(0, 0, img.W, img.H), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
            Marshal.Copy(img.B, 0, d.Scan0, img.B.Length);
            b.UnlockBits(d);
            b.Save(p, ImageFormat.Png);
        }
    }
    static ImgBuf Trim(ImgBuf src, int pad) {
        int x0 = src.W, x1 = -1, y0 = src.H, y1 = -1;
        for (int y = 0; y < src.H; y++) for (int x = 0; x < src.W; x++) {
            if (src.B[src.Idx(x, y) + 3] > 20) {
                if (x < x0) x0 = x; if (x > x1) x1 = x;
                if (y < y0) y0 = y; if (y > y1) y1 = y;
            }
        }
        if (x1 < x0) return src;
        int nw = (x1 - x0 + 1) + pad * 2, nh = (y1 - y0 + 1) + pad * 2;
        var res = new ImgBuf(nw, nh);
        for (int y = y0; y <= y1; y++) for (int x = x0; x <= x1; x++) {
            int si = src.Idx(x, y), di = res.Idx(x - x0 + pad, y - y0 + pad);
            res.B[di + 0] = src.B[si + 0]; res.B[di + 1] = src.B[si + 1];
            res.B[di + 2] = src.B[si + 2]; res.B[di + 3] = src.B[si + 3];
        }
        return res;
    }

    public static void Run(string spDir) {
        // 1. Stitch rabbia_back.png (+ edran_back.png) using the back-view left half on right edge of rabbia_q34.png
        string rqPath = Path.Combine(spDir, "rabbia_q34.png");
        string rbPath = Path.Combine(spDir, "rabbia_back.png");
        var rq = Load(rqPath);
        var rb = Load(rbPath);
        // Find clean vertical gap column between profile axe (x~195..220) and back-view cape (x~202..225)
        int splitX = 200, minCol = int.MaxValue;
        for (int x = 185; x < Math.Min(235, rq.W); x++) {
            int cnt = 0; for (int y = 0; y < rq.H; y++) if (rq.B[rq.Idx(x, y) + 3] > 40) cnt++;
            if (cnt < minCol) { minCol = cnt; splitX = x; }
        }
        Console.WriteLine("  rabbia_q34 splitX=" + splitX + " (colOpaque=" + minCol + "), rq=" + rq.W + "x" + rq.H + ", rb=" + rb.W + "x" + rb.H);
        int leftW = rq.W - splitX;
        int outH = Math.Max(rq.H, rb.H);
        var stitched = new ImgBuf(leftW + rb.W, outH);
        for (int y = 0; y < rq.H; y++) for (int x = splitX; x < rq.W; x++) {
            int si = rq.Idx(x, y), di = stitched.Idx(x - splitX, y);
            stitched.B[di + 0] = rq.B[si + 0]; stitched.B[di + 1] = rq.B[si + 1];
            stitched.B[di + 2] = rq.B[si + 2]; stitched.B[di + 3] = rq.B[si + 3];
        }
        for (int y = 0; y < rb.H; y++) for (int x = 0; x < rb.W; x++) {
            int si = rb.Idx(x, y), di = stitched.Idx(leftW + x, y);
            stitched.B[di + 0] = rb.B[si + 0]; stitched.B[di + 1] = rb.B[si + 1];
            stitched.B[di + 2] = rb.B[si + 2]; stitched.B[di + 3] = rb.B[si + 3];
        }
        var rbClean = Trim(stitched, 2);
        Save(rbClean, rbPath);
        File.Copy(rbPath, Path.Combine(spDir, "edran_back.png"), true);
        Console.WriteLine("  stitched rabbia_back.png & edran_back.png -> " + rbClean.W + "x" + rbClean.H);

        // 2. Clean rabbia_q34.png (+ edran_q34.png): keep left profile knight (x < splitX + axe margin if separated)
        // Find where back-view cape starts solidly after the axe
        int cutRight = splitX;
        var rqOnly = new ImgBuf(rq.W, rq.H);
        for (int y = 0; y < rq.H; y++) for (int x = 0; x < cutRight; x++) {
            int si = rq.Idx(x, y), di = rqOnly.Idx(x, y);
            rqOnly.B[di + 0] = rq.B[si + 0]; rqOnly.B[di + 1] = rq.B[si + 1];
            rqOnly.B[di + 2] = rq.B[si + 2]; rqOnly.B[di + 3] = rq.B[si + 3];
        }
        // Clear any stray horizontal stub on extreme right edge of profile knight
        var rqClean = Trim(rqOnly, 2);
        Save(rqClean, rqPath);
        File.Copy(rqPath, Path.Combine(spDir, "edran_q34.png"), true);
        Console.WriteLine("  cleaned rabbia_q34.png & edran_q34.png -> " + rqClean.W + "x" + rqClean.H);

        // 3. Clean paura_front.png (+ angelo_luce_front.png): remove detached left-side inset boxes (x < 112)
        string pfPath = Path.Combine(spDir, "paura_front.png");
        var pf = Load(pfPath);
        for (int y = 0; y < pf.H; y++) for (int x = 0; x < Math.Min(112, pf.W); x++) pf.B[pf.Idx(x, y) + 3] = 0;
        var pfClean = Trim(pf, 2);
        Save(pfClean, pfPath);
        File.Copy(pfPath, Path.Combine(spDir, "angelo_luce_front.png"), true);
        Console.WriteLine("  cleaned paura_front.png & angelo_luce_front.png -> " + pfClean.W + "x" + pfClean.H);

        // 4. Clean invidia_q34.png (+ ombra_equilibrio_q34.png): remove detached top-left claw sketch (y < 126)
        string iqPath = Path.Combine(spDir, "invidia_q34.png");
        var iq = Load(iqPath);
        for (int y = 0; y < Math.Min(126, iq.H); y++) for (int x = 0; x < iq.W; x++) iq.B[iq.Idx(x, y) + 3] = 0;
        var iqClean = Trim(iq, 2);
        Save(iqClean, iqPath);
        File.Copy(iqPath, Path.Combine(spDir, "ombra_equilibrio_q34.png"), true);
        Console.WriteLine("  cleaned invidia_q34.png & ombra_equilibrio_q34.png -> " + iqClean.W + "x" + iqClean.H);
    }
}
"@
Add-Type -TypeDefinition $cs -ReferencedAssemblies System.Drawing
[FinishPortraits]::Run((Join-Path $Root "assets\sprites"))
