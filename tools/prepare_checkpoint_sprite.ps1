# Vargoth - Prepare Checkpoint Sprite from uploaded RGBA artwork (540x720)
# Preserves exact visual design, colors, textures, and transparency using premultiplied-alpha HighQualityBicubic.
param(
    [string]$Src = 'C:\Users\armil\.gemini\antigravity\brain\d0f50c7c-9be3-4f99-88ff-8aff038cf09e\.user_uploaded\media_1798106674829_796286e6.png',
    [string]$Dst = 'd:\vhargoth\assets\sprites\checkpoint.png',
    [int]$TargetW = 540,
    [int]$TargetH = 720
)
$ErrorActionPreference = 'Stop'

$cs = @'
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

public static class CheckpointPrep {
    public static void Run(string srcPath, string dstPath, int tw, int th) {
        using (Bitmap src = (Bitmap)Image.FromFile(srcPath)) {
            int sw = src.Width, sh = src.Height;
            Bitmap psrc = new Bitmap(sw, sh, PixelFormat.Format32bppPArgb);
            using (Graphics g = Graphics.FromImage(psrc)) {
                g.Clear(Color.Transparent);
                g.CompositingMode = CompositingMode.SourceCopy;
                g.DrawImage(src, 0, 0, sw, sh);
            }
            Bitmap pdst = new Bitmap(tw, th, PixelFormat.Format32bppPArgb);
            using (Graphics g = Graphics.FromImage(pdst)) {
                g.Clear(Color.Transparent);
                g.CompositingQuality = CompositingQuality.HighQuality;
                g.InterpolationMode = InterpolationMode.HighQualityBicubic;
                g.SmoothingMode = SmoothingMode.HighQuality;
                g.PixelOffsetMode = PixelOffsetMode.HighQuality;
                using (ImageAttributes ia = new ImageAttributes()) {
                    ia.SetWrapMode(WrapMode.TileFlipXY);
                    g.DrawImage(psrc, new Rectangle(0, 0, tw, th), 0, 0, sw, sh, GraphicsUnit.Pixel, ia);
                }
            }
            psrc.Dispose();

            Bitmap dst = new Bitmap(tw, th, PixelFormat.Format32bppArgb);
            using (Graphics g = Graphics.FromImage(dst)) {
                g.Clear(Color.Transparent);
                g.CompositingMode = CompositingMode.SourceCopy;
                g.DrawImage(pdst, 0, 0, tw, th);
            }
            pdst.Dispose();

            // Measure tight solid base Y (alpha >= 200) and glowing amber crystal centroid
            BitmapData bd = dst.LockBits(new Rectangle(0, 0, tw, th), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
            int st = bd.Stride;
            byte[] buf = new byte[st * th];
            Marshal.Copy(bd.Scan0, buf, 0, buf.Length);
            dst.UnlockBits(bd);

            int minX = tw, maxX = -1, minY = th, maxY = -1, solidMaxY = -1;
            double cxSum = 0, cySum = 0, cwSum = 0;
            for (int y = 0; y < th; y++) {
                for (int x = 0; x < tw; x++) {
                    int i = y * st + x * 4;
                    int b = buf[i], gr = buf[i + 1], r = buf[i + 2], a = buf[i + 3];
                    if (a > 10) {
                        if (x < minX) minX = x; if (x > maxX) maxX = x;
                        if (y < minY) minY = y; if (y > maxY) maxY = y;
                    }
                    if (a >= 200 && y > solidMaxY) solidMaxY = y;
                    // Amber crystal glow detector in central arch band
                    if (a >= 220 && x > tw * 0.30 && x < tw * 0.70 && y > th * 0.32 && y < th * 0.65) {
                        if (r >= 235 && gr >= 180 && (r - b) >= 50) {
                            double wt = (r - b) / 255.0 * (gr / 255.0);
                            cxSum += x * wt; cySum += y * wt; cwSum += wt;
                        }
                    }
                }
            }
            double baseNormY = (solidMaxY + 1.0) / th;
            double crystalNormX = cwSum > 0 ? (cxSum / cwSum) / tw : 0.485;
            double crystalNormY = cwSum > 0 ? (cySum / cwSum) / th : 0.485;

            string tmp = dstPath + ".tmp";
            dst.Save(tmp, ImageFormat.Png);
            dst.Dispose();
            if (System.IO.File.Exists(dstPath)) System.IO.File.Delete(dstPath);
            System.IO.File.Move(tmp, dstPath);

            Console.WriteLine(string.Format("SAVED {0} ({1}x{2})", dstPath, tw, th));
            Console.WriteLine(string.Format("BBOX x={0}..{1} y={2}..{3} solidMaxY={4}", minX, maxX, minY, maxY, solidMaxY));
            Console.WriteLine(string.Format(System.Globalization.CultureInfo.InvariantCulture,
                "NORMS baseNormY={0:F4} crystalNormX={1:F4} crystalNormY={2:F4}", baseNormY, crystalNormX, crystalNormY));
        }
    }
}
'@

$cp = New-Object System.CodeDom.Compiler.CompilerParameters
$cp.ReferencedAssemblies.Add('System.dll') | Out-Null
$cp.ReferencedAssemblies.Add('System.Drawing.dll') | Out-Null
Add-Type -TypeDefinition $cs -CompilerParameters $cp

[CheckpointPrep]::Run($Src, $Dst, $TargetW, $TargetH)
