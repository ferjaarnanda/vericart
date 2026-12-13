import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const root = process.cwd();
const rawDir = path.join(root, "public", "produk", "raw");
const outDir = path.join(root, "public", "produk");

const SUPPORTED_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif"]);
const CANVAS_SIZE = 1024;
const PADDING = 102; // ~10% margin on each side -> 820x820 product box (~80% frame)
const INNER_SIZE = CANVAS_SIZE - PADDING * 2;
const JPEG_QUALITY = 85;
const WHITE = { r: 255, g: 255, b: 255, alpha: 1 };

/**
 * If all 4 corners share a uniform near-white/light-gray studio backdrop
 * (e.g. #F6F6F6 or #EFEFEF), flood-fill border-connected backdrop pixels
 * to pure #FFFFFF so padding never leaves a visible rectangular seam.
 */
async function whitenUniformStudioBackdrop(inputBuffer) {
  const { data, info } = await sharp(inputBuffer)
    .flatten({ background: WHITE })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height, channels } = info;
  if (channels !== 3 || width < 16 || height < 16) return inputBuffer;

  const px = (x, y) => {
    const i = (y * width + x) * 3;
    return [data[i], data[i + 1], data[i + 2]];
  };

  const corners = [
    px(0, 0),
    px(width - 1, 0),
    px(0, height - 1),
    px(width - 1, height - 1),
  ];

  const isOffWhiteNeutral = ([r, g, b]) =>
    r >= 228 &&
    g >= 228 &&
    b >= 228 &&
    Math.min(r, g, b) < 252 &&
    Math.max(r, g, b) - Math.min(r, g, b) <= 8;

  if (!corners.every(isOffWhiteNeutral)) {
    return inputBuffer;
  }

  const bgR = Math.round(corners.reduce((s, c) => s + c[0], 0) / 4);
  const bgG = Math.round(corners.reduce((s, c) => s + c[1], 0) / 4);
  const bgB = Math.round(corners.reduce((s, c) => s + c[2], 0) / 4);

  const cornersMatch = corners.every(
    ([r, g, b]) =>
      Math.abs(r - bgR) <= 6 &&
      Math.abs(g - bgG) <= 6 &&
      Math.abs(b - bgB) <= 6
  );
  if (!cornersMatch) return inputBuffer;

  const out = Buffer.from(data);
  const visited = new Uint8Array(width * height);
  const queue = new Int32Array(width * height);
  let head = 0;
  let tail = 0;

  const tol = 8;
  const matchesBg = (idx) => {
    const o = idx * 3;
    const r = out[o];
    const g = out[o + 1];
    const b = out[o + 2];
    return (
      Math.abs(r - bgR) <= tol &&
      Math.abs(g - bgG) <= tol &&
      Math.abs(b - bgB) <= tol
    );
  };

  const enqueue = (x, y) => {
    const idx = y * width + x;
    if (visited[idx]) return;
    if (!matchesBg(idx)) return;
    visited[idx] = 1;
    queue[tail++] = idx;
  };

  for (let x = 0; x < width; x++) {
    enqueue(x, 0);
    enqueue(x, height - 1);
  }
  for (let y = 1; y < height - 1; y++) {
    enqueue(0, y);
    enqueue(width - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    const o = idx * 3;
    out[o] = 255;
    out[o + 1] = 255;
    out[o + 2] = 255;

    const x = idx % width;
    const y = (idx - x) / width;
    if (x > 0) enqueue(x - 1, y);
    if (x + 1 < width) enqueue(x + 1, y);
    if (y > 0) enqueue(x, y - 1);
    if (y + 1 < height) enqueue(x, y + 1);
  }

  return sharp(out, { raw: { width, height, channels: 3 } })
    .png()
    .toBuffer();
}

fs.mkdirSync(rawDir, { recursive: true });
fs.mkdirSync(outDir, { recursive: true });

const files = fs
  .readdirSync(rawDir)
  .filter((name) => SUPPORTED_EXTS.has(path.extname(name).toLowerCase()))
  .sort();

if (files.length === 0) {
  console.log("No raw images found in public/produk/raw/.");
  process.exit(0);
}

const results = [];

for (const filename of files) {
  const ext = path.extname(filename);
  const slug = path.basename(filename, ext);
  const inputPath = path.join(rawDir, filename);
  const outputFilename = `${slug}.jpg`;
  const outputPath = path.join(outDir, outputFilename);

  try {
    const rotatedBuffer = await sharp(inputPath).rotate().toBuffer();
    const meta = await sharp(rotatedBuffer).metadata();
    const rawW = meta.width ?? 0;
    const rawH = meta.height ?? 0;

    const normalizedBuffer = await whitenUniformStudioBackdrop(rotatedBuffer);

    // Trim uniform borders safely; fall back to untrimmed if trim collapses the image
    let workingBuffer;
    try {
      const trimmed = await sharp(normalizedBuffer)
        .trim({ threshold: 14 })
        .toBuffer({ resolveWithObject: true });

      if (trimmed.info.width >= 80 && trimmed.info.height >= 80) {
        workingBuffer = trimmed.data;
      } else {
        workingBuffer = normalizedBuffer;
      }
    } catch {
      workingBuffer = normalizedBuffer;
    }

    await sharp(workingBuffer)
      .flatten({ background: WHITE })
      .resize(INNER_SIZE, INNER_SIZE, {
        fit: "contain",
        background: WHITE,
      })
      .extend({
        top: PADDING,
        bottom: PADDING,
        left: PADDING,
        right: PADDING,
        background: WHITE,
      })
      .jpeg({ quality: JPEG_QUALITY, mozjpeg: true })
      .toFile(outputPath);

    const outMeta = await sharp(outputPath).metadata();
    const stat = fs.statSync(outputPath);

    results.push({
      slug,
      raw: `${filename} (${rawW}x${rawH})`,
      output: `${outputFilename} (${outMeta.width}x${outMeta.height})`,
      sizeKb: `${(stat.size / 1024).toFixed(1)} KB`,
      status: "OK",
    });
  } catch (err) {
    results.push({
      slug,
      raw: filename,
      output: "-",
      sizeKb: "-",
      status: `ERROR: ${err instanceof Error ? err.message : String(err)}`,
    });
  }
}

const colWidths = {
  slug: Math.max(4, ...results.map((r) => r.slug.length)),
  raw: Math.max(10, ...results.map((r) => r.raw.length)),
  output: Math.max(10, ...results.map((r) => r.output.length)),
  sizeKb: Math.max(7, ...results.map((r) => r.sizeKb.length)),
  status: Math.max(6, ...results.map((r) => r.status.length)),
};

const pad = (str, len) => String(str).padEnd(len, " ");
const header = [
  pad("Slug", colWidths.slug),
  pad("Raw Source", colWidths.raw),
  pad("Output", colWidths.output),
  pad("Size", colWidths.sizeKb),
  pad("Status", colWidths.status),
].join(" | ");
const divider = [
  "-".repeat(colWidths.slug),
  "-".repeat(colWidths.raw),
  "-".repeat(colWidths.output),
  "-".repeat(colWidths.sizeKb),
  "-".repeat(colWidths.status),
].join("-+-");

console.log(`\nProcessed ${results.length} raw image(s) -> public/produk/\n`);
console.log(header);
console.log(divider);
for (const r of results) {
  console.log(
    [
      pad(r.slug, colWidths.slug),
      pad(r.raw, colWidths.raw),
      pad(r.output, colWidths.output),
      pad(r.sizeKb, colWidths.sizeKb),
      pad(r.status, colWidths.status),
    ].join(" | ")
  );
}
console.log("");

const failed = results.filter((r) => r.status !== "OK");
if (failed.length > 0) {
  process.exitCode = 1;
} else {
  // Invalidate Next.js image optimizer disk cache so replaced photos are never served stale
  const nextImageCache = path.join(root, ".next", "cache", "images");
  if (fs.existsSync(nextImageCache)) {
    fs.rmSync(nextImageCache, { recursive: true, force: true });
    console.log("Cleared .next/cache/images so Next.js re-optimizes updated photos.\n");
  }
}
