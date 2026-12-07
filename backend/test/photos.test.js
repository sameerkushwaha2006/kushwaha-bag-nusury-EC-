const { test } = require('node:test');
const assert = require('node:assert/strict');
const sharp = require('sharp');
const cloudinary = require('cloudinary').v2;
const { normalizePhoto, uploadPhotos } = require('../config/cloudinary');

test('product photos are decoded, resized and re-encoded from allowed formats', async () => {
  for (const format of ['jpeg', 'png', 'webp']) {
    const buffer = await sharp({ create: { width: 900, height: 450, channels: 3, background: 'green' } }).toFormat(format).toBuffer();
    const metadata = await sharp(await normalizePhoto(buffer)).metadata();
    assert.equal(metadata.format, 'webp');
    assert.equal(metadata.width, 800);
    assert.equal(metadata.height, 400);
  }
  await assert.rejects(normalizePhoto(Buffer.from('plain text')));
});

test('provider failure removes previously stored photos', async t => {
  const { Writable } = require('node:stream');
  const buffer = await sharp({ create: { width: 2, height: 2, channels: 3, background: 'green' } }).png().toBuffer();
  let calls = 0;
  t.mock.method(cloudinary.uploader, 'upload_stream', (_opts, callback) => new Writable({
    write(_chunk, _encoding, done) { done(); },
    final(done) {
      if (++calls === 1) callback(null, { public_id: 'fixture-id', secure_url: 'https://example.invalid/photo' });
      else callback(new Error('fixture unavailable'));
      done();
    }
  }));
  const discarded = t.mock.method(cloudinary.uploader, 'destroy', async () => {});
  let status;
  const res = { status(code) { status = code; return this; }, json() {} };
  await uploadPhotos({ files: [{ buffer }, { buffer }] }, res, () => assert.fail('Unexpected success'));
  assert.equal(status, 502);
  assert.equal(discarded.mock.calls[0].arguments[0], 'fixture-id');
});
