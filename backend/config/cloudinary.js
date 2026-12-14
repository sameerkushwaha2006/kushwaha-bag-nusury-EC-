const { pipeline } = require('node:stream');
const cloudinary = require('cloudinary').v2;
const multer = require('multer');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

const storage = {
  _handleFile(req, file, callback) {
    let completed = false;
    const finish = (error, data) => {
      if (completed) return;
      completed = true;
      callback(error, data);
    };
    const stream = cloudinary.uploader.upload_stream({
      folder: 'kushwaha-baag-plants',
      resource_type: 'image',
      allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
      transformation: [{ width: 800, height: 800, crop: 'limit' }]
    }, (error, result) => {
      if (error) return finish(error);
      return finish(null, { path: result.secure_url, filename: result.public_id, size: result.bytes });
    });
    pipeline(file.stream, stream, error => {
      if (error) finish(error);
    });
  },
  _removeFile(req, file, callback) {
    cloudinary.uploader.destroy(file.filename, error => callback(error));
  }
};

const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024, files: 5, fields: 30 } });

module.exports = { upload };
