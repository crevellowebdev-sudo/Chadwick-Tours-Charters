// Export the completed image-tool results; keep the supplied original sequence untouched.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import sharp from 'sharp';

const jobs = JSON.parse(await fs.readFile('.asset-review/sprinter-360-upscale-jobs.json', 'utf8'));
assert.equal(jobs.frames.length, 36, 'Complete all 36 enhancements before replacing the sequence.');
assert.equal(new Set(jobs.frames.map(job => job.frame)).size, 36);
for (let i = 0; i < 36; i++) {
  const job = jobs.frames.find(job => job.frame === String(i).padStart(2, '0'));
  assert.ok(job?.path, `Missing enhanced frame ${i}`);
  const metadata = await sharp(job.path).metadata();
  assert.ok(metadata.width >= 1472 && metadata.height >= 828, `Frame ${i}: insufficient resolution`);
}
const staging = '.asset-review/sprinter-360-hd';
await fs.mkdir(staging, { recursive: true });
let bytes = 0;
let darkestBackground = 255;
for (const job of jobs.frames) {
  const output = path.join(staging, `${job.frame}.webp`);
  const result = await sharp(job.path).resize(1472, 828, { fit: 'fill' }).webp({ quality: 88, effort: 6 }).toFile(output);
  bytes += result.size;
  // The original floating specks occur above the van; this strip excludes its roof antenna.
  const background = await sharp(output).extract({ left: 0, top: 0, width: 1472, height: 80 }).toBuffer();
  const stats = await sharp(background).stats();
  const minimum = Math.min(...stats.channels.slice(0, 3).map(channel => channel.min));
  assert.ok(minimum >= 220, `${job.frame}: unexpected dark mark in the empty upper background`);
  darkestBackground = Math.min(darkestBackground, minimum);
}
for (const job of jobs.frames) {
  await fs.copyFile(path.join(staging, `${job.frame}.webp`), `public/sprinter-360/frames/${job.frame}.webp`);
}
const report = {
  frameCount: 36, width: 1472, height: 828, totalBytes: bytes,
  method: 'Built-in image enhancement and background cleanup; WebP export at quality 88.',
  originals: 'mercedes-sprinter-360-viewer/sprinter-viewer/frames',
  upperBackgroundMinimumChannelValue: darkestBackground,
  prompt: jobs.prompt,
  note: 'AI enhancement reconstructs small details. Original files retained for comparison.'
};
await fs.writeFile('public/sprinter-360/upscale-info.json', JSON.stringify(report, null, 2) + '\n');
console.log(`Exported 36 cleaned Sprinter frames at 1472 x 828; ${(bytes / 1024 / 1024).toFixed(2)} MiB total. Upper-background checks passed.`);
