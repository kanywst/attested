// Draws a quote as a 1080×1350 image (4:5, fits most feeds) and downloads it.
const W = 1080;
const H = 1350;
const M = 96;

export function lines(ctx: CanvasRenderingContext2D, text: string, width: number, ja: boolean): string[] {
  const out: string[] = [];
  if (ja) {
    // Character by character. Closing punctuation never starts a line:
    // the character before it moves down with it, so nothing overruns.
    let line = '';
    for (const ch of text) {
      if (ctx.measureText(line + ch).width <= width || !line) line += ch;
      else if (/[、。，．」』）！？ー]/.test(ch)) {
        const chars = [...line];
        const last = chars.pop()!;
        out.push(chars.join(''));
        line = last + ch;
      } else {
        out.push(line);
        line = ch;
      }
    }
    if (line) out.push(line);
    return out;
  }
  let line = '';
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > width && line) {
      out.push(line);
      line = word;
    } else line = next;
  }
  if (line) out.push(line);
  return out;
}

export async function saveCard(o: { text: string; name: string; source: string; portrait: string; url: string; id: string; ja: boolean }) {
  const serif = o.ja ? '"Shippori Mincho B1", serif' : '"Bodoni Moda Variable", Didot, serif';
  const sans = o.ja ? '"Zen Kaku Gothic New", sans-serif' : '"Schibsted Grotesk Variable", sans-serif';
  await Promise.all([
    document.fonts.load(`500 48px ${serif}`, o.text),
    document.fonts.load(`500 32px ${sans}`, o.name + o.source),
    document.fonts.load('500 44px "Bodoni Moda Variable"', 'Attested.“'),
  ]);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const paper = '#e8ebe6';
  const ink = '#141b24';
  const slate = '#5b6470';
  const mark = '#c2361f';
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, W, H);

  // Portrait in the site's two inks: grey level mapped from ink to paper.
  const img = new Image();
  img.src = o.portrait;
  await img.decode().catch(() => {});
  const P = 248;
  if (img.complete && img.naturalWidth) {
    ctx.drawImage(img, M, M, P, P);
    const d = ctx.getImageData(M, M, P, P);
    const lo = [20, 27, 36];
    const hi = [219, 224, 219];
    for (let i = 0; i < d.data.length; i += 4) {
      const g = (0.2126 * d.data[i] + 0.7152 * d.data[i + 1] + 0.0722 * d.data[i + 2]) / 255;
      for (let c = 0; c < 3; c++) d.data[i + c] = lo[c] + (hi[c] - lo[c]) * g;
    }
    ctx.putImageData(d, M, M);
  }
  ctx.textBaseline = 'top';

  // The same vermilion opening mark as the site, on the plate's edge.
  if (!o.ja) {
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = mark;
    ctx.font = `400 300px ${serif}`;
    ctx.fillText('“', M + P - 64, M - 24);
    ctx.restore();
  }

  // The largest type size at which the quote fits the space left.
  const top = M + P + 84;
  const bottom = H - M - 290;
  const width = W - 2 * M;
  const lh = o.ja ? 1.5 : 1.12;
  let size = o.ja ? 96 : 150;
  let ls: string[] = [];
  for (; size >= 30; size -= 2) {
    ctx.font = `${o.ja ? 500 : 400} ${size}px ${serif}`;
    ls = lines(ctx, o.ja ? `「${o.text}」` : o.text, width, o.ja);
    if (ls.length * size * lh <= bottom - top) break;
  }
  // Set from the foot up, so a short quote leaves air under the portrait.
  const y0 = bottom - ls.length * size * lh;
  ctx.fillStyle = ink;
  // An opening bracket hangs into the margin so the text edge stays straight.
  ls.forEach((l, i) => ctx.fillText(l, l.startsWith('「') ? M - size * 0.5 : M, y0 + i * size * lh));

  let y = bottom + 52;
  ctx.font = `500 38px ${sans}`;
  ctx.fillText(o.name, M, y);
  y += 56;
  ctx.font = `400 27px ${sans}`;
  ctx.fillStyle = slate;
  for (const l of lines(ctx, o.source, width, o.ja).slice(0, 2)) {
    ctx.fillText(l, M, y);
    y += 38;
  }

  // Footer: the check, where the quote lives, and the wordmark.
  ctx.fillStyle = ink;
  ctx.fillRect(M, H - M - 2, W - 2 * M, 2);
  ctx.strokeStyle = mark;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(M + 2, H - M - 46);
  ctx.lineTo(M + 13, H - M - 35);
  ctx.lineTo(M + 32, H - M - 58);
  ctx.stroke();
  ctx.fillStyle = slate;
  ctx.font = `400 24px ${sans}`;
  ctx.fillText(o.url.replace(/^https?:\/\//, ''), M + 50, H - M - 60);
  ctx.font = `500 44px "Bodoni Moda Variable", Didot, serif`;
  ctx.textAlign = 'right';
  const wm = 'Attested';
  ctx.fillStyle = mark;
  ctx.fillText('.', W - M, H - M - 74);
  ctx.fillStyle = ink;
  ctx.fillText(wm, W - M - ctx.measureText('.').width, H - M - 74);
  ctx.textAlign = 'left';

  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'));
  if (!blob) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `attested-${o.id}.png`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
