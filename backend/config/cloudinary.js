const cloudinary = require('cloudinary').v2;
const multer = require('multer');
const sharp = require('sharp');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const parseImages = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 5, fields: 32, fieldSize: 64 * 1024 },
}).array('images', 5);

async function normalizePhoto(buffer) {
  const options = { limitInputPixels: 24_000_000, failOn: 'warning' };
  const metadata = await sharp(buffer, options).metadata();
  if (!['jpeg', 'png', 'webp'].includes(metadata.format) || (metadata.pages || 1) > 1)
    throw new Error('Unsupported photo');
  return sharp(buffer, options).rotate().resize({ width: 800, height: 800, fit: 'inside', withoutEnlargement: true }).webp().toBuffer();
}

function storePhoto(buffer) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({ folder: 'kushwaha-baag-plants', resource_type: 'image' },
      (error, result) => error ? reject(error) : resolve(result));
    stream.end(buffer);
  });
}

async function discardUploads(assets) {
  const results = await Promise.allSettled(assets.map(asset => cloudinary.uploader.destroy(asset.public_id)));
  if (results.some(result => result.status === 'rejected')) console.error('Product photo cleanup requires review');
}

async function uploadPhotos(req, res, next) {
  const photos = [];
  try {
    for (const file of req.files || []) photos.push(await normalizePhoto(file.buffer));
  } catch {
    return res.status(400).json({ success: false, message: 'Choose valid JPEG, PNG or WebP photos' });
  }
  const assets = [];
  try {
    for (const photo of photos) assets.push(await storePhoto(photo));
  } catch {
    await discardUploads(assets);
    return res.status(502).json({ success: false, message: 'Photo storage unavailable' });
  }
  req.files = assets.map(asset => ({ path: asset.secure_url }));
  if (assets.length) res.once('finish', () => {
    if (res.statusCode >= 400) void discardUploads(assets);
  });
  next();
}

module.exports = { parseImages, uploadPhotos, normalizePhoto };
