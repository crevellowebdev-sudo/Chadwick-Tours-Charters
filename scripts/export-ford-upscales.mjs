// Encode the image tool's completed frame outputs for the website. Original sequence stays untouched.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import sharp from 'sharp';

const jobs = JSON.parse(await fs.readFile('.asset-review/ford-360-upscale-jobs.json', 'utf8'));
assert.equal(jobs.frames.length, 36, 'Finish all 36 frame enhancements before replacing the sequence.');
assert.equal(new Set(jobs.frames.map(job => job.frame)).size, 36);
for (let i = 0; i < 36; i++) {
  const job = jobs.frames.find(job => job.frame === String(i).padStart(2, '0'));
  assert.ok(job?.path, `Missing enhanced frame ${i}`);
  const metadata = await sharp(job.path).metadata();
  assert.ok(metadata.width >= 1092 && metadata.height >= 604, `Frame ${i} must have sufficient resolution`);
}
const staging = '.asset-review/ford-360-hd';
await fs.mkdir(staging, { recursive: true });
let bytes = 0;
for (const job of jobs.frames) {
  const output = path.join(staging, `${job.frame}.webp`);
  // Generated frames differ slightly in canvas size. Standardize without cropping the vehicle.
  const result = await sharp(job.path).resize(1092, 604, { fit: 'fill' }).webp({ quality: 88, effort: 6 }).toFile(output);
  bytes += result.size;
}
for (const job of jobs.frames) {
  await fs.copyFile(path.join(staging, `${job.frame}.webp`), `public/ford-360/frames/${job.frame}.webp`);
}
const report = {
  frameCount: 36, width: 1092, height: 604, totalBytes: bytes,
  method: 'Built-in image enhancement tool; WebP export at quality 88.',
  originals: 'ford-360-viewer/ford-viewer/frames',
  prompt: jobs.prompt,
  note: 'AI enhancement reconstructs small details; original source sequence retained for comparison.'
};
await fs.writeFile('public/ford-360/upscale-info.json', JSON.stringify(report, null, 2) + '\n');
console.log(`Exported 36 enhanced frames at 1092 × 604; ${(bytes / 1024 / 1024).toFixed(2)} MiB total.`);
