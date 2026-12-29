export async function picture(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const w = img.naturalWidth, h = img.naturalHeight;
    if (!w || !h) throw Error('Invalid photo.');
    const scale = Math.min(1, 1500 / Math.max(w, h), Math.sqrt(1900000 / (w * h)));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(w * scale));
    canvas.height = Math.max(1, Math.floor(h * scale));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return { data: canvas.toDataURL('image/jpeg', 0.82).split(',')[1], mimeType: 'image/jpeg' };
  } finally {
    URL.revokeObjectURL(url);
  }
}

let opening;
let prefix = '';
export function selectStorage(account) {
  prefix = account.signedIn ? account.scope + ':' : '';
}

function database() {
  if (!opening)
    opening = new Promise((resolve, reject) => {
      const req = indexedDB.open('hookyarn-originals', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('files');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  return opening;
}

export function original(key, action = 'get', value) {
  if (!key) return Promise.resolve();
  return fileEntry(prefix + key, action, value);
}

// Copy guest source files explicitly, without sharing subsequent writes or deletes.
export async function copyGuestFiles(items) {
  const copied = new Map();
  for (const item of items) {
    const key = item.sourceId;
    if (!key || copied.has(key)) continue;
    const source = await fileEntry(key, 'get');
    if (!source) throw Error('Original unavailable');
    const id = crypto.randomUUID();
    await original(id, 'put', source);
    copied.set(key, id);
  }
  return copied;
}
async function fileEntry(key, action, value) {
  if (!key) return;
  const db = await database();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('files', action === 'get' ? 'readonly' : 'readwrite');
    const table = tx.objectStore('files');
    const req = action === 'put' ? table.put(value, key) : table[action](key);
    tx.oncomplete = () => resolve(req.result);
    tx.onabort = () => reject(tx.error);
    tx.onerror = () => reject(tx.error);
  });
}

async function openPdf(file) {
  const pdf = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const { default: worker } = await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url');
  pdf.GlobalWorkerOptions.workerSrc = worker;
  return {
    pdf,
    doc: await pdf.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false })
      .promise,
  };
}

async function render(page, width) {
  const v = page.getViewport({ scale: 1 });
  const viewport = page.getViewport({ scale: width / Math.max(v.width, v.height) });
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
  return { canvas, viewport };
}

export async function pageImage(file, index) {
  const { doc } = await openPdf(file);
  try {
    const { canvas } = await render(await doc.getPage(index), 1900);
    return canvas.toDataURL('image/jpeg', 0.9);
  } finally {
    await doc.destroy();
  }
}

function imageRects(ops, OPS, viewport) {
  let matrix = new DOMMatrix(viewport.transform);
  const stack = [],
    rects = [];
  let clip = [0, 0, viewport.width, viewport.height],
    path;
  function bounds(points) {
    const pts = points.map(([x, y]) => matrix.transformPoint({ x, y }));
    const xs = pts.map((p) => p.x),
      ys = pts.map((p) => p.y);
    return [
      Math.max(clip[0], Math.min(...xs)),
      Math.max(clip[1], Math.min(...ys)),
      Math.min(clip[2], Math.max(...xs)),
      Math.min(clip[3], Math.max(...ys)),
    ];
  }
  for (let i = 0; i < ops.fnArray.length; i++) {
    const action = ops.fnArray[i],
      args = ops.argsArray[i];
    if (action === OPS.save || action === OPS.paintFormXObjectBegin) {
      stack.push({ matrix, clip });
      if (action === OPS.paintFormXObjectBegin && args?.[0])
        matrix = matrix.multiply(new DOMMatrix(args[0]));
    } else if (action === OPS.restore || action === OPS.paintFormXObjectEnd) {
      if (stack.length) ({ matrix, clip } = stack.pop());
    } else if (action === OPS.constructPath && args?.[2]?.length === 4) {
      const [a, b, c, d] = args[2];
      path = bounds([
        [a, b],
        [a, d],
        [c, b],
        [c, d],
      ]);
    } else if ((action === OPS.clip || action === OPS.eoClip) && path) {
      clip = path;
      path = null;
    } else if (action === OPS.transform) matrix = matrix.multiply(new DOMMatrix(args));
    else if (
      [OPS.paintImageXObject, OPS.paintInlineImageXObject, OPS.paintJpegXObject].includes(
        action
      )
    ) {
      const [x, y, right, bottom] = bounds([
        [0, 0],
        [0, 1],
        [1, 0],
        [1, 1],
      ]);
      const w = right - x,
        h = bottom - y;
      if (
        w >= 68 &&
        h >= 68 &&
        w * h > viewport.width * viewport.height * 0.008 &&
        !rects.some((box) => Math.abs(box.x - x) < 3 && Math.abs(box.y - y) < 3)
      )
        rects.push({ x, y, w, h });
    }
  }
  return rects.sort((a, b) => a.y - b.y || a.x - b.x);
}

function photoHint(rect, lines, page) {
  const delta = (l) =>
    Math.max(0, rect.y - l.y, l.y - rect.y - rect.h) +
    Math.max(0, rect.x - l.x, l.x - rect.x - rect.w) * 0.2;
  const nearest = lines.filter((l) => l.text.length > 2).sort((a, b) => delta(a) - delta(b));
  const caption = nearest.find(
    (l) =>
      delta(l) < 85 &&
      /finished (?:piece|item|product|project)|final (?:look|result)|(?:row|step|round)\s*#?\d+/i.test(
        l.text
      )
  );
  const above = lines
    .filter(
      (l) =>
        l.x >= rect.x - 90 &&
        l.x <= rect.x + rect.w + 15 &&
        l.y < rect.y + 5 &&
        l.y > rect.y - 130 &&
        l.text.length > 2
    )
    .slice(-3);
  const inside = nearest.find((l) => delta(l) < 4);
  const hint = (
    inside?.text ||
    above.map((l) => l.text).join(' ') ||
    caption?.text ||
    nearest[0]?.text ||
    'Page ' + page
  ).slice(0, 125);
  const row =
    Number(
      hint.match(/^(\d+)(?:st|nd|rd|th) row(?:$|:.*(?:fps|stitch))/i)?.[1] ||
        hint.match(/^(?:row|step|round)\s*#?(\d+)$/i)?.[1]
    ) || undefined;
  return {
    hint,
    row,
    finished: /finished (?:piece|item|product|project)|final (?:look|result)/i.test(hint),
  };
}

export async function readPdf(file, progress) {
  const { pdf, doc } = await openPdf(file);
  const media = [],
    images = [],
    lines = [],
    scans = [];
  try {
    if (doc.numPages > 50) throw Error('Choose a PDF section of up to 50 pages.');
    for (let i = 1; i <= doc.numPages; i++) {
      progress('Reading page ' + i + ' of ' + doc.numPages);
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      const v = page.getViewport({ scale: 1 });
      const vp = page.getViewport({ scale: 1500 / Math.max(v.width, v.height) });
      const words = content.items.filter((t) => t.str !== undefined);
      const text = words
        .map((t) => t.str + (t.hasEOL ? '\n' : ' '))
        .join('')
        .trim();
      const positions = words.map((t) => {
        const [x, y] = vp.convertToViewportPoint(t.transform[4], t.transform[5]);
        return { x, y, text: t.str.trim() };
      });
      const ops = await page.getOperatorList();
      const boxes = imageRects(ops, pdf.OPS, vp);
      const scanned =
        (text.length < 90 && (text.length > 0 || ops.fnArray.length > 18)) ||
        boxes.some((b) => b.w * b.h > vp.width * vp.height * 0.8 && text.length < 200);
      lines.push('\n[Source page ' + i + ']\n' + text);
      if (scanned || boxes.length) {
        const { canvas } = await render(page, 1500);
        if (!text && !boxes.length) {
          const px = canvas
            .getContext('2d')
            .getImageData(0, 0, canvas.width, canvas.height).data;
          if (!px.some((x) => x < 235)) {
            page.cleanup();
            canvas.width = 0;
            continue;
          }
        }
        if (scanned) {
          if (scans.length >= 5)
            throw Error(
              'Split this document into sections with at most five scanned pages each.'
            );
          const blob = await new Promise((resolve) =>
            canvas.toBlob(resolve, 'image/jpeg', 0.76)
          );
          images.push(await picture(blob));
          scans.push(i);
          lines.push('Scan ' + scans.length + ' shows source page ' + i + '.');
        }
        if (!boxes.length && scanned)
          boxes.push({ x: 0, y: 0, w: canvas.width, h: canvas.height });
        for (const rect of boxes) {
          const { x, y, w, h } = rect;
          const scale = Math.min(1, 1050 / Math.max(w, h));
          const crop = document.createElement('canvas');
          crop.width = w * scale;
          crop.height = h * scale;
          crop.getContext('2d').drawImage(canvas, x, y, w, h, 0, 0, crop.width, crop.height);
          const id = 'p' + i + '-' + (media.length + 1);
          const ref = {
            id,
            page: i,
            ...photoHint(rect, positions, i),
            url: crop.toDataURL('image/jpeg', 0.84),
          };
          if (i === 1 && boxes.length === 1 && !ref.row && !scanned) ref.finished = true;
          media.push(ref);
          lines.push('[Reference ' + id + ' on page ' + i + ' near: ' + ref.hint + ']');
          crop.width = 0;
        }
        canvas.width = 0;
      }
      page.cleanup();
    }
    return { source: lines.join('\n'), pdf: file, pages: doc.numPages, images, media };
  } finally {
    await doc.destroy();
  }
}
