const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const rootDir = path.resolve(__dirname, "..");
const srcJpg = path.join(rootDir, "public", "assets", "gemini-pet.jpg");
const outDir = __dirname;
const png256 = path.join(outDir, "icon.png");
const png48 = path.join(outDir, "_tmp48.png");
const png32 = path.join(outDir, "_tmp32.png");
const png16 = path.join(outDir, "_tmp16.png");
const outIco = path.join(outDir, "icon.ico");

const psScript = `
Add-Type -AssemblyName System.Drawing
$src = [System.Drawing.Image]::FromFile('${srcJpg.replace(/'/g, "''")}')
$w = $src.Width
$h = $src.Height
$cropSize = [int]([Math]::Min($w * 0.72, $h * 0.54))
$cx = [int](($w - $cropSize) / 2)
$cy = [int]($h * 0.02)
$rect = New-Object System.Drawing.Rectangle($cx, $cy, $cropSize, $cropSize)

function Save-AvatarPng($size, $outPath) {
  $bmp = New-Object System.Drawing.Bitmap($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.Clear([System.Drawing.Color]::Transparent)

  # Rounded cosmic badge background so tray icon stands out on both light & dark Windows taskbars
  $pad = [float]([Math]::Max(1, $size * 0.04))
  $inner = [float]($size - $pad * 2)
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $r = [float]($size * 0.26)
  $path.AddArc($pad, $pad, $r*2, $r*2, 180, 90)
  $path.AddArc($pad + $inner - $r*2, $pad, $r*2, $r*2, 270, 90)
  $path.AddArc($pad + $inner - $r*2, $pad + $inner - $r*2, $r*2, $r*2, 0, 90)
  $path.AddArc($pad, $pad + $inner - $r*2, $r*2, $r*2, 90, 90)
  $path.CloseFigure()

  $bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    (New-Object System.Drawing.PointF(0, 0)),
    (New-Object System.Drawing.PointF($size, $size)),
    [System.Drawing.Color]::FromArgb(255, 29, 21, 74),
    [System.Drawing.Color]::FromArgb(255, 88, 28, 135)
  )
  $g.FillPath($bgBrush, $path)
  $g.SetClip($path)

  # Draw cropped head portrait and key out exterior white background pixels via temp bitmap
  $tmp = New-Object System.Drawing.Bitmap($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $gt = [System.Drawing.Graphics]::FromImage($tmp)
  $gt.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $gt.DrawImage($src, (New-Object System.Drawing.Rectangle(0, 0, $size, $size)), $rect, [System.Drawing.GraphicsUnit]::Pixel)
  $gt.Dispose()

  for ($y = 0; $y -lt $size; $y++) {
    for ($x = 0; $x -lt $size; $x++) {
      $c = $tmp.GetPixel($x, $y)
      if ($c.R -ge 238 -and $c.G -ge 238 -and $c.B -ge 238) {
        $tmp.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(0, 0, 0, 0))
      }
    }
  }
  $g.DrawImage($tmp, 0, 0, $size, $size)
  $tmp.Dispose()
  $g.ResetClip()

  $penWidth = [float]([Math]::Max(1.2, $size * 0.045))
  $pen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(235, 192, 132, 252), $penWidth)
  $g.DrawPath($pen, $path)

  $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $pen.Dispose()
  $bgBrush.Dispose()
  $path.Dispose()
  $g.Dispose()
  $bmp.Dispose()
}

Save-AvatarPng 256 '${png256.replace(/'/g, "''")}'
Save-AvatarPng 48 '${png48.replace(/'/g, "''")}'
Save-AvatarPng 32 '${png32.replace(/'/g, "''")}'
Save-AvatarPng 16 '${png16.replace(/'/g, "''")}'
$src.Dispose()
`;

execFileSync("powershell.exe", ["-NoProfile", "-Command", psScript], {
  stdio: "inherit",
});

// Pack 16, 32, 48, 256 PNGs into a standard multi-resolution Windows ICO file
const frames = [
  { size: 16, buf: fs.readFileSync(png16) },
  { size: 32, buf: fs.readFileSync(png32) },
  { size: 48, buf: fs.readFileSync(png48) },
  { size: 256, buf: fs.readFileSync(png256) },
];

const headerSize = 6 + frames.length * 16;
let offset = headerSize;
const header = Buffer.alloc(headerSize);
header.writeUInt16LE(0, 0); // Reserved
header.writeUInt16LE(1, 2); // ICO type = 1
header.writeUInt16LE(frames.length, 4);

frames.forEach((f, idx) => {
  const entryOffset = 6 + idx * 16;
  header.writeUInt8(f.size === 256 ? 0 : f.size, entryOffset);
  header.writeUInt8(f.size === 256 ? 0 : f.size, entryOffset + 1);
  header.writeUInt8(0, entryOffset + 2); // Palette
  header.writeUInt8(0, entryOffset + 3); // Reserved
  header.writeUInt16LE(1, entryOffset + 4); // Color planes
  header.writeUInt16LE(32, entryOffset + 6); // Bits per pixel
  header.writeUInt32LE(f.buf.length, entryOffset + 8);
  header.writeUInt32LE(offset, entryOffset + 12);
  offset += f.buf.length;
});

fs.writeFileSync(outIco, Buffer.concat([header, ...frames.map((f) => f.buf)]));
for (const tmp of [png48, png32, png16]) {
  if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
}
console.log("Generated icon.png and icon.ico successfully!");
