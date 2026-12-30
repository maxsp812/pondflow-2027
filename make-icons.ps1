Add-Type -AssemblyName System.Drawing
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
function Make($size, $path) {
  $bmp = New-Object System.Drawing.Bitmap $size, $size
  $g = [System.Drawing.Graphics]::FromImage($bmp); $g.SmoothingMode = 'AntiAlias'
  $s = $size / 512.0
  $br = New-Object System.Drawing.Drawing2D.LinearGradientBrush ([System.Drawing.Point]::new(0,0)), ([System.Drawing.Point]::new(0,$size)), ([System.Drawing.Color]::FromArgb(191,234,255)), ([System.Drawing.Color]::FromArgb(47,155,216))
  $g.FillRectangle($br, 0, 0, $size, $size)
  function E($c, $x, $y, $rx, $ry) { $b = New-Object System.Drawing.SolidBrush $c; $g.FillEllipse($b, [single](($x-$rx)*$s), [single](($y-$ry)*$s), [single]($rx*2*$s), [single]($ry*2*$s)) }
  E ([System.Drawing.Color]::FromArgb(42,154,82)) 256 400 190 48
  E ([System.Drawing.Color]::FromArgb(71,194,110)) 256 390 190 44
  E ([System.Drawing.Color]::FromArgb(61,220,132)) 256 290 120 95
  E ([System.Drawing.Color]::FromArgb(201,247,217)) 256 320 72 52
  E ([System.Drawing.Color]::White) 186 190 48 48
  E ([System.Drawing.Color]::White) 326 190 48 48
  E ([System.Drawing.Color]::FromArgb(18,66,94)) 192 194 22 22
  E ([System.Drawing.Color]::FromArgb(18,66,94)) 320 194 22 22
  $pen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(18,66,94)), ([single](14*$s)); $pen.StartCap='Round'; $pen.EndCap='Round'
  $g.DrawBezier($pen, [single](190*$s),[single](270*$s),[single](220*$s),[single](320*$s),[single](292*$s),[single](320*$s),[single](322*$s),[single](270*$s))
  $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png); $g.Dispose(); $bmp.Dispose()
}
Make 192 "$root\icons\icon-192.png"; Make 512 "$root\icons\icon-512.png"; Make 180 "$root\icons\icon-180.png"
