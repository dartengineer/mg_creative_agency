import "server-only";
import { spawn, spawnSync } from "child_process";
import { promises as fs } from "fs";
import os from "os";
import path from "path";
import { randomUUID } from "crypto";
import sharp from "sharp";

/**
 * Watermarked previews (brief §7.1).
 * The watermark is burned into the pixels of the preview file itself — it is not a
 * removable website overlay. Text is drawn from a built-in pixel font, so it works on
 * serverless hosts that have no fonts installed.
 */

// 5×7 pixel font. "#" = pixel on.
const GLYPHS: Record<string, string[]> = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".###.", "#...#", "#....", "#....", "#....", "#...#", ".###."],
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".###.", "#...#", "#....", "#.###", "#...#", "#...#", ".####"],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: [".###.", "..#..", "..#..", "..#..", "..#..", "..#..", ".###."],
  J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  Q: [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "#.#.#", ".#.#."],
  X: ["#...#", "#...#", ".#.#.", "..#..", ".#.#.", "#...#", "#...#"],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
  "0": [".###.", "#...#", "#..##", "#.#.#", "##..#", "#...#", ".###."],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  "3": ["####.", "....#", "....#", ".###.", "....#", "....#", "####."],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
  "-": [".....", ".....", ".....", "#####", ".....", ".....", "....."],
  "·": [".....", ".....", ".....", "..#..", ".....", ".....", "....."],
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
};

/** SVG path data for `text` at `scale` px per font pixel (6 px advance per glyph). */
function textPath(text: string, scale: number) {
  let d = "";
  [...text.toUpperCase()].forEach((ch, i) => {
    const g = GLYPHS[ch] ?? GLYPHS[" "];
    g.forEach((row, y) =>
      [...row].forEach((px, x) => {
        if (px === "#") d += `M${(i * 6 + x) * scale} ${y * scale}h${scale}v${scale}h-${scale}z`;
      }),
    );
  });
  return { d, width: text.length * 6 * scale, height: 7 * scale };
}

/** Transparent overlay: diagonal rows of "MG CREATIVE AGENCY · PREVIEW · <label>". */
export function watermarkSvg(width: number, height: number, label = "") {
  const scale = Math.max(2, Math.round(Math.min(width, height) / 220));
  const text = `MG CREATIVE AGENCY · PREVIEW ${label ? `· ${label} ` : ""}· `;
  const t = textPath(text, scale);
  const diag = Math.ceil(Math.hypot(width, height));
  const rowGap = t.height * 9;
  const uses: string[] = [];
  for (let y = -diag; y < diag; y += rowGap) {
    const offset = ((y / rowGap) % 2) * (t.width / 2);
    for (let x = -diag - offset; x < diag; x += t.width) uses.push(`<use href="#t" x="${x}" y="${y}"/>`);
  }
  const rows = uses.join("");
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">` +
      `<defs><path id="t" d="${t.d}"/></defs>` +
      `<g transform="translate(${width / 2} ${height / 2}) rotate(-30)">` +
      `<g fill="#000" fill-opacity="0.22" transform="translate(${scale / 2} ${scale / 2})">${rows}</g>` +
      `<g fill="#fff" fill-opacity="0.42">${rows}</g>` +
      `</g></svg>`,
  );
}

/** Downscales to max 1600 px and burns the watermark in. Output: JPEG with metadata stripped. */
export async function watermarkImage(input: Buffer, label = "") {
  const base = await sharp(input, { failOn: "none", limitInputPixels: 268_402_689 })
    .rotate()
    .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
    .flatten({ background: "#ffffff" })
    .toBuffer({ resolveWithObject: true });
  const { width, height } = base.info;
  const data = await sharp(base.data)
    .composite([{ input: watermarkSvg(width, height, label), top: 0, left: 0 }])
    .jpeg({ quality: 78, mozjpeg: true })
    .toBuffer();
  return { data, mime: "image/jpeg", width, height };
}

/* ───────────────────────── Video (needs ffmpeg on the server) ───────────────────────── */

const FFMPEG = process.env.FFMPEG_PATH || "ffmpeg";
const FFPROBE = process.env.FFPROBE_PATH || "ffprobe";
let ffmpegOk: boolean | null = null;

/** True when ffmpeg is installed (e.g. local/self-hosted). Vercel has none → agency uploads a pre-watermarked preview. */
export function videoProcessingAvailable() {
  if (ffmpegOk === null) {
    try {
      ffmpegOk = spawnSync(FFMPEG, ["-version"], { timeout: 5000 }).status === 0 && spawnSync(FFPROBE, ["-version"], { timeout: 5000 }).status === 0;
    } catch {
      ffmpegOk = false;
    }
  }
  return ffmpegOk;
}

function run(cmd: string, args: string[], timeoutMs: number) {
  return new Promise<string>((resolve, reject) => {
    const p = spawn(cmd, args, { stdio: ["ignore", "pipe", "pipe"] });
    let out = "";
    let err = "";
    p.stdout.on("data", (c) => (out += c));
    p.stderr.on("data", (c) => (err = (err + c).slice(-2000)));
    const timer = setTimeout(() => p.kill("SIGKILL"), timeoutMs);
    p.on("error", reject);
    p.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0) resolve(out);
      else reject(new Error(`${cmd} failed (${code}): ${err}`));
    });
  });
}

/** Re-encodes to ≤1280 px wide H.264 with the watermark burned into every frame. */
export async function watermarkVideo(input: Buffer, label = "") {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "mgwm-"));
  const src = path.join(dir, `in-${randomUUID()}`);
  const png = path.join(dir, "wm.png");
  const out = path.join(dir, "out.mp4");
  try {
    await fs.writeFile(src, input);
    const probe = await run(FFPROBE, ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", src], 30_000);
    const [w0, h0] = probe.trim().split(",").map(Number);
    if (!w0 || !h0) throw new Error("Not a video file");
    const w = Math.min(1280, w0 - (w0 % 2));
    const h = Math.round((h0 * w) / w0 / 2) * 2;
    await sharp(watermarkSvg(w, h, label)).png().toFile(png);
    await run(
      FFMPEG,
      [
        "-y", "-i", src, "-i", png,
        "-filter_complex", `[0:v]scale=${w}:${h},setsar=1[v];[v][1:v]overlay=0:0[o]`,
        "-map", "[o]", "-map", "0:a?",
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "28", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart", out,
      ],
      15 * 60_000,
    );
    return { data: await fs.readFile(out), mime: "video/mp4" };
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}
