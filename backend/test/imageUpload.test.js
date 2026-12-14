const assert = require('node:assert/strict');
const { once } = require('node:events');
const { Writable } = require('node:stream');
const test = require('node:test');
const express = require('express');
const cloudinary = require('cloudinary').v2;
const { upload } = require('../config/cloudinary');

test('staff image upload forwards a file stream and preserves the stored image URL', async t => {
  t.mock.method(cloudinary.uploader, 'upload_stream', (options, callback) => {
    assert.equal(options.resource_type, 'image');
    assert.equal(options.folder, 'kushwaha-baag-plants');
    let length = 0;
    return new Writable({
      write(chunk, encoding, done) { length += chunk.length; done(); },
      final(done) {
        callback(null, { secure_url: 'https://example.test/plant.jpg', public_id: 'plant', bytes: length });
        done();
      }
    });
  });
  const app = express();
  app.post('/upload', upload.array('images', 5), (req, res) => res.json(req.files));
  const server = app.listen(0, '127.0.0.1');
  t.after(() => new Promise(resolve => server.close(resolve)));
  await once(server, 'listening');

  const body = new FormData();
  const fixture = new Uint8Array([255, 216, 255, 217]);
  body.append('images', new Blob([fixture], { type: 'image/jpeg' }), 'plant.jpg');
  const response = await fetch(`http://127.0.0.1:${server.address().port}/upload`, { method: 'POST', body });
  assert.equal(response.status, 200);
  const [file] = await response.json();
  assert.equal(file.path, 'https://example.test/plant.jpg');
  assert.equal(file.size, fixture.length);
});
