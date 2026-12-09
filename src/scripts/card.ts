// Draws a quote as a 1080×1350 image (4:5, fits most feeds) and downloads it.
const W = 1080;
const H = 1350;
const M = 96;

function lines(ctx: CanvasRenderingContext2D, text: string, width: number, ja: boolean): string[] {
  const out: string[] = [];
  if (ja) {
    // Character by character, keeping closing punctuation off a line start.
    let line = '';
    for (const ch of text) {
      if (ctx.measureText(line + ch).width > width && line && !/[、。，．」』）！？ー]/.test(ch)) {
        out.push(line);
        line = ch;
      } else line += ch;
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
  const serif = o.ja ? '"Shippori Mincho", serif' : '"Newsreader Variable", Georgia, serif';
  const sans = o.ja ? '"IBM Plex Sans JP", sans-serif' : '"IBM Plex Sans", sans-serif';
  await Promise.all([document.fonts.load(`500 48px ${serif}`, o.text), document.fonts.load(`500 32px ${sans}`, o.name + o.source)]);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#e9ece6';
  ctx.fillRect(0, 0, W, H);

  // Portrait, toned like the site's plates.
  const img = new Image();
  img.src = o.portrait;
  await img.decode().catch(() => {});
  const P = 220;
  ctx.save();
  ctx.fillStyle = '#5c7a89';
  ctx.fillRect(M, M, P, P);
  ctx.globalCompositeOperation = 'luminosity';
  if (img.complete && img.naturalWidth) ctx.drawImage(img, M, M, P, P);
  ctx.restore();

  // The largest type size at which the quote fits the space left.
  const top = M + P + 80;
  const bottom = H - M - 210;
  const width = W - 2 * M;
  let size = 76;
  let ls: string[] = [];
  for (; size >= 30; size -= 2) {
    ctx.font = `${o.ja ? 500 : 400} ${size}px ${serif}`;
    ls = lines(ctx, o.ja ? `「${o.text}」` : `“${o.text}”`, width, o.ja);
    if (ls.length * size * 1.32 <= bottom - top) break;
  }
  ctx.fillStyle = '#17202b';
  ctx.textBaseline = 'top';
  ls.forEach((l, i) => ctx.fillText(l, M, top + i * size * 1.32));

  let y = top + ls.length * size * 1.32 + 48;
  ctx.font = `500 36px ${sans}`;
  ctx.fillText(o.name, M, y);
  y += 54;
  ctx.font = `400 26px ${sans}`;
  ctx.fillStyle = '#56606c';
  for (const l of lines(ctx, o.source, width, o.ja).slice(0, 2)) {
    ctx.fillText(l, M, y);
    y += 36;
  }

  // Footer: the seal and where the quote lives.
  ctx.fillStyle = '#b5352b';
  ctx.fillRect(M, H - M - 48, 48, 48);
  ctx.strokeStyle = '#e9ece6';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(M + 12, H - M - 23);
  ctx.lineTo(M + 21, H - M - 14);
  ctx.lineTo(M + 37, H - M - 34);
  ctx.stroke();
  ctx.fillStyle = '#56606c';
  ctx.font = `400 24px ${sans}`;
  ctx.fillText(o.url.replace(/^https?:\/\//, ''), M + 68, H - M - 36);

  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'));
  if (!blob) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `attested-${o.id}.png`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
