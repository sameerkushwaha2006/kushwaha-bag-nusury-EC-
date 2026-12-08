const sharp = require('sharp');
const { normalizePhoto } = require('../config/cloudinary');

async function describePhoto(file) {
  const normalized = await normalizePhoto(file);
  const data = await sharp(normalized).resize(12, 12, { fit: 'fill' }).removeAlpha().toColourspace('srgb').raw().toBuffer();
  const channels = [[], [], []];
  for (let index = 0; index < data.length; index += 3) {
    for (let channel = 0; channel < channels.length; channel++) channels[channel].push(data[index + channel] / 255);
  }
  const hasDetail = channels.some(channel => Math.max(...channel) - Math.min(...channel) >= 0.12);
  if (!hasDetail) return null;

  const descriptor = [];
  for (const channel of channels) {
    const bins = Array(8).fill(0);
    for (const level of channel) bins[Math.min(7, Math.floor(level * 8))]++;
    descriptor.push(...bins.map(count => count / channel.length));
  }
  for (let row = 0; row < 12; row += 3) {
    for (let column = 0; column < 12; column += 3) {
      for (const channel of channels) {
        let block = 0;
        for (let y = row; y < row + 3; y++) {
          for (let x = column; x < column + 3; x++) block += channel[y * 12 + x];
        }
        descriptor.push(block / 9);
      }
    }
  }
  return descriptor;
}

function distance(left, right) {
  if (left.length !== right.length) return Infinity;
  const histogram = left.slice(0, 24).reduce((sum, value, index) => sum + Math.abs(value - right[index]), 0) / 6;
  const placement = left.slice(24).reduce((sum, value, index) => sum + Math.abs(value - right[index + 24]), 0) / (left.length - 24);
  return histogram * 0.55 + placement * 0.45;
}

function matchPhoto(query, references) {
  const sorted = references.map(reference => ({ reference, distance: distance(query, reference.descriptor) }))
    .sort((a, b) => a.distance - b.distance);
  if (!sorted.length || sorted[0].distance > 0.18) return [];
  if (sorted[1] && sorted[1].distance - sorted[0].distance < 0.03) return [];
  return sorted.filter(item => item.distance <= 0.22).slice(0, 3).map(item => item.reference);
}

module.exports = { describePhoto, matchPhoto };
