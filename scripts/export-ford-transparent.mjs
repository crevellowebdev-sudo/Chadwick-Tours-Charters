import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import sharp from 'sharp';

const jobs = JSON.parse(await fs.readFile('.asset-review/ford-360-transparent-jobs.json', 'utf8'));
assert.equal(jobs.frames.length, 36, 'Complete all 36 transparent cutouts before replacing the viewer.');
assert.equal(new Set(jobs.frames.map(job => job.frame)).size, 36);
const staging = '.asset-review/ford-360-transparent';
const backup = '.asset-review/ford-360-before-transparency';
await fs.mkdir(staging, { recursive: true });
await fs.mkdir(backup, { recursive: true });
let totalBytes = 0;
const inputs = [];
for (let index = 0; index < 36; index++) {
  const frame = String(index).padStart(2, '0');
  const job = jobs.frames.find(job => job.frame === frame);
  assert.ok(job?.path, `Missing frame ${frame}`);
  const metadata = await sharp(job.path).metadata();
  assert.ok(metadata.hasAlpha, `Frame ${frame} requires an alpha channel`);
  const output = path.join(staging, `${frame}.webp`);
  const result = await sharp(job.path).resize(1092, 604, { fit: 'fill' })
    .webp({ quality: 92, alphaQuality: 100, effort: 6 }).toFile(output);
  const { data, info } = await sharp(output).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let transparent = 0;
  let opaque = 0;
  for (let pixel = 3; pixel < data.length; pixel += 4) {
    if (data[pixel] === 0) transparent++;
    // Imagegen cutouts commonly use alpha 254 for solid surfaces.
    if (data[pixel] >= 250) opaque++;
  }
  assert.ok(transparent > info.width * info.height * 0.25, `${frame}: background must be removed`);
  assert.ok(opaque > info.width * info.height * 0.1, `${frame}: retain opaque vehicle pixels`);
  for (const [x, y] of [[0, 0], [info.width - 1, 0], [0, info.height - 1], [info.width - 1, info.height - 1]]) {
    assert.equal(data[(y * info.width + x) * 4 + 3], 0, `${frame}: corners must be clear`);
  }
  totalBytes += result.size;
  inputs.push({ input: await sharp(output).resize(273, 151).png().toBuffer(), left: index % 6 * 273, top: Math.floor(index / 6) * 151 });
}
// Keep the opaque enhanced sequence for rollback; only publish after all files validate.
for (const job of jobs.frames) {
  const filename = `${job.frame}.webp`;
  try { await fs.copyFile(path.join('public/ford-360/frames', filename), path.join(backup, filename), fs.constants.COPYFILE_EXCL); }
  catch (error) { if (error.code !== 'EEXIST') throw error; }
  await fs.copyFile(path.join(staging, filename), path.join('public/ford-360/frames', filename));
}
await sharp({ create: { width: 1638, height: 906, channels: 4, background: '#b9c9dc' } })
  .composite(inputs).png().toFile('.asset-review/ford-360-transparent-contact-sheet.png');
await fs.writeFile('public/ford-360/transparency-info.json', JSON.stringify({
  frameCount: 36, width: 1092, height: 604, totalBytes,
  method: 'Built-in imagegen background extraction; WebP with alpha at quality 92.',
  prompt: jobs.prompt, opaqueBackup: backup,
  note: 'Background, floor shadows and detached artifacts removed from all rotation frames.'
}, null, 2) + '\n');
console.log(`Exported 36 transparent Ford frames; ${(totalBytes / 1024 / 1024).toFixed(2)} MiB total.`);
