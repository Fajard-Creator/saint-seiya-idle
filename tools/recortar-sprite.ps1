<#
  Recorta um sprite gerado sobre fundo verde chroma (#00FF00) e salva PNG com transparencia real.
  - O fundo e encontrado por preenchimento a partir das bordas (verdes internos do personagem,
    como o fogo teal do peito, nao sao apagados).
  - Na borda, a transparencia e estimada pela quantidade de verde e o "vazamento" verde e removido.
  - Corta o espaco vazio, reduz para -Altura pixels e informa a ancora dos pes (x em fracao).
  Uso: powershell -ExecutionPolicy Bypass -File tools\recortar-sprite.ps1 -Entrada a.png -Saida b.png [-Altura 720]
#>
param(
  [Parameter(Mandatory = $true)][string]$Entrada,
  [Parameter(Mandatory = $true)][string]$Saida,
  [int]$Altura = 720,
  [double]$Escala = 0,       # >0: escala fixa (mesma para todas as poses do personagem); ignora -Altura
  [int]$Margem = 6
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
if (-not ('Recorte.Chroma' -as [type])) {  # (tipo novo exige processo novo do PowerShell)
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;
using System.Collections.Generic;
namespace Recorte {
public static class Chroma {
  static int Verde(byte r, byte g, byte b){ return g - Math.Max(r, b); }
  // devolve {x0,y0,x1,y1, ancoraX*1000}
  public static int[] Processar(string entrada, string saida, int altura, int margem, double escala){
    Bitmap src = new Bitmap(entrada);
    int w = src.Width, h = src.Height;
    Bitmap bmp = new Bitmap(w, h, PixelFormat.Format32bppArgb);
    using (Graphics g0 = Graphics.FromImage(bmp)) g0.DrawImage(src, 0, 0, w, h);
    src.Dispose();
    Rectangle rc = new Rectangle(0, 0, w, h);
    BitmapData bd = bmp.LockBits(rc, ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
    byte[] px = new byte[bd.Stride * h];
    Marshal.Copy(bd.Scan0, px, 0, px.Length);
    int st = bd.Stride;
    // 1) fundo: preenchimento a partir das bordas por pixels "bem verdes"
    bool[] fundo = new bool[w * h];
    Queue<int> q = new Queue<int>();
    Action<int,int> tenta = (x, y) => {
      int i = y * w + x; if (fundo[i]) return;
      int o = y * st + x * 4;
      if (Verde(px[o+2], px[o+1], px[o]) > 70 && px[o+1] > 120){ fundo[i] = true; q.Enqueue(i); }
    };
    for (int x = 0; x < w; x++){ tenta(x, 0); tenta(x, h - 1); }
    for (int y = 0; y < h; y++){ tenta(0, y); tenta(w - 1, y); }
    // bolsões fechados (entre asas, cabelo e corpo): sementes em qualquer verde chroma quase puro
    for (int y = 0; y < h; y++) for (int x = 0; x < w; x++){
      int o = y * st + x * 4;
      if (Verde(px[o+2], px[o+1], px[o]) > 165 && px[o+1] > 215) tenta(x, y);
    }
    while (q.Count > 0){
      int i = q.Dequeue(); int x = i % w, y = i / w;
      if (x > 0) tenta(x - 1, y); if (x < w - 1) tenta(x + 1, y);
      if (y > 0) tenta(x, y - 1); if (y < h - 1) tenta(x, y + 1);
    }
    // 2) faixa de borda: ate 3 px do fundo
    int[] dist = new int[w * h];
    for (int i = 0; i < w * h; i++) dist[i] = fundo[i] ? 0 : 99;
    for (int passo = 0; passo < 3; passo++){
      int[] nd = (int[])dist.Clone();
      for (int y = 1; y < h - 1; y++) for (int x = 1; x < w - 1; x++){
        int i = y * w + x; if (dist[i] == 0) continue;
        int m = Math.Min(Math.Min(dist[i-1], dist[i+1]), Math.Min(dist[i-w], dist[i+w]));
        if (m + 1 < nd[i]) nd[i] = m + 1;
      }
      dist = nd;
    }
    // 3) alfa e remocao do verde
    for (int y = 0; y < h; y++) for (int x = 0; x < w; x++){
      int i = y * w + x, o = y * st + x * 4;
      if (fundo[i]){ px[o] = px[o+1] = px[o+2] = px[o+3] = 0; continue; }
      byte b = px[o], g = px[o+1], r = px[o+2];
      int d = Verde(r, g, b);
      // fora da faixa de borda so trata fios finos misturados ao verde (azul baixo);
      // o fogo teal (azul alto) fica intacto
      if (dist[i] > 3 && !(d > 40 && b < g * 0.55)) continue;
      double a = d <= 0 ? 1.0 : Math.Max(0.0, 1.0 - d / 230.0);
      if (a < 0.04){ px[o] = px[o+1] = px[o+2] = px[o+3] = 0; continue; }
      double gf = (g - (1 - a) * 255) / a;
      double lim = Math.Max(r, b) + 12;
      if (gf > lim) gf = lim; if (gf < 0) gf = 0;
      px[o+1] = (byte)gf; px[o+3] = (byte)Math.Round(a * 255);
    }
    Marshal.Copy(px, 0, bd.Scan0, px.Length);
    bmp.UnlockBits(bd);
    // 4) caixa util
    int x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (int y = 0; y < h; y++) for (int x = 0; x < w; x++){
      if (px[y * st + x * 4 + 3] > 24){ if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    // chao: linha mais baixa com "largura de pe" (ignora pontas finas de armas que descem abaixo dos pes)
    int minLarg = Math.Max(20, (x1 - x0) / 40), chao = y1;
    for (int y = y1; y > y0; y--){ int c = 0; for (int x = x0; x <= x1; x++) if (px[y * st + x * 4 + 3] > 128) c++; if (c >= minLarg){ chao = y; break; } }
    // ancora x: media dos pixels opacos nos 14% de baixo da figura (pernas, pes e barra da capa)
    long soma = 0, n = 0; int faixa = Math.Max(6, (chao - y0) * 14 / 100);
    for (int y = chao - faixa; y <= chao; y++) for (int x = x0; x <= x1; x++) if (px[y * st + x * 4 + 3] > 128){ soma += x; n++; }
    double ax = n > 0 ? (double)soma / n : (x0 + x1) / 2.0;
    x0 = Math.Max(0, x0 - margem); y0 = Math.Max(0, y0 - margem); x1 = Math.Min(w - 1, x1 + margem); y1 = Math.Min(h - 1, y1 + 1);
    int cw = x1 - x0 + 1, ch = y1 - y0 + 1;
    double esc = escala > 0 ? escala : (altura > 0 ? (double)altura / ch : 1.0);
    int ow = (int)Math.Round(cw * esc), oh = (int)Math.Round(ch * esc);
    using (Bitmap outp = new Bitmap(ow, oh, PixelFormat.Format32bppArgb))
    using (Graphics g = Graphics.FromImage(outp)){
      g.InterpolationMode = System.Drawing.Drawing2D.InterpolationMode.HighQualityBicubic;
      g.PixelOffsetMode = System.Drawing.Drawing2D.PixelOffsetMode.HighQuality;
      g.CompositingMode = System.Drawing.Drawing2D.CompositingMode.SourceCopy;
      using (ImageAttributes ia = new ImageAttributes()){
        ia.SetWrapMode(System.Drawing.Drawing2D.WrapMode.TileFlipXY);
        g.DrawImage(bmp, new Rectangle(0, 0, ow, oh), x0, y0, cw, ch, GraphicsUnit.Pixel, ia);
      }
      outp.Save(saida, ImageFormat.Png);
    }
    bmp.Dispose();
    return new int[]{ x0, y0, x1, y1, (int)Math.Round((ax - x0) / cw * 1000), ow, oh, (int)Math.Round(ax), chao };
  }
}
}
'@
}
$e = (Resolve-Path $Entrada).Path
$s = [IO.Path]::GetFullPath($Saida)
New-Item -ItemType Directory -Force (Split-Path $s) | Out-Null
$r = [Recorte.Chroma]::Processar($e, $s, $Altura, $Margem, $Escala)
# metadados ao lado da imagem (lidos pelo embutir-assets.ps1 -> SPRITES_META): recorte e ancora em px da imagem gerada
$meta = '{"recorte":[' + $r[0] + ',' + $r[1] + ',' + $r[2] + ',' + $r[3] + '],"ancora":[' + $r[7] + ',' + $r[8] + '],"escala":' + ($Escala.ToString([Globalization.CultureInfo]::InvariantCulture)) + '}'
[IO.File]::WriteAllText(($s -replace '\.png$', '.json'), $meta)
"recorte: origem x$($r[0])-$($r[2]) y$($r[1])-$($r[3]) | chao y=$($r[8]) quadril x=$($r[7]) | saida $($r[5])x$($r[6]) -> $s"
