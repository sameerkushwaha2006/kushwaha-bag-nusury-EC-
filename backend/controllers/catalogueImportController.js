const mongoose = require('mongoose');
const { parse } = require('csv-parse/sync');
const Product = require('../models/Product');
const { categories } = require('../services/categories');
const { readCatalogueSpreadsheet } = require('../services/catalogueSpreadsheet');
const { isRupeeAmount } = require('../utils/money');

const columns = ['sku', 'name', 'category', 'price', 'discountPrice', 'botanicalName', 'description'];
const required = ['sku', 'name', 'category', 'price'];

function amount(value) {
  return typeof value === 'string' && /^\d+(\.\d{1,2})?$/.test(value) ? Number(value) : NaN;
}

exports.importProducts = async (req, res, next) => {
  const fail = (status, message) => res.status(status).json({ success: false, message });
  if (req.manager?.permissions && req.manager.permissions.pricing !== true)
    return fail(403, 'Pricing permission required to import products');
  const { csv } = req.body || {};
  const file = req.file;
  const excel = Boolean(file && /\.xlsx$/i.test(file.originalname));
  const csvText = file && !excel && /\.csv$/i.test(file.originalname) ? file.buffer.toString('utf8') : csv;
  if (!excel && (typeof csvText !== 'string' || !csvText.trim() || Buffer.byteLength(csvText) > 512 * 1024))
    return fail(400, 'Choose a CSV or XLSX file of up to 512 KB');
  function validateHeaders(headers) {
    if (new Set(headers).size !== headers.length || headers.some(header => !columns.includes(header)) ||
        required.some(header => !headers.includes(header))) throw new Error('Catalogue headers invalid');
    return headers;
  }
  let records;
  try {
    if (excel) {
      const [headers, ...rows] = await readCatalogueSpreadsheet(file.buffer);
      validateHeaders(headers);
      records = rows.flatMap((row, index) => row.every(cell => cell === null) ? [] : [{
        info: { lines: index + 2 },
        record: Object.fromEntries(headers.map((header, i) => {
          const cell = row[i];
          if (cell != null && typeof cell !== 'string' && !(['price', 'discountPrice'].includes(header) && typeof cell === 'number'))
            throw new Error('Enter SKU and category as text and prices as numbers');
          return [header, cell == null ? '' : String(cell).trim()];
        })),
      }]);
    } else {
      records = parse(csvText, { bom: true, trim: true, skip_empty_lines: true, info: true, max_record_size: 16384, columns: validateHeaders });
    }
  } catch {
    return fail(400, 'Invalid catalogue file. Use plain values and the headers sku, name, category and price.');
  }
  if (!records.length || records.length > 200) return fail(400, 'Import between 1 and 200 products at a time');
  try {
    const active = new Set((await categories()).map(category => category.slug));
    const skus = new Set();
    const products = [];
    for (const { record, info } of records) {
      const { name, category, botanicalName, description } = record;
      const sku = record.sku?.toUpperCase();
      const price = amount(record.price);
      const discountPrice = record.discountPrice ? amount(record.discountPrice) : 0;
      if (!sku || !/^[A-Z0-9][A-Z0-9_.-]{0,63}$/.test(sku) || skus.has(sku) ||
          !name || name.length > 120 || !active.has(category) || !isRupeeAmount(price) ||
          !isRupeeAmount(discountPrice) || discountPrice > price || botanicalName?.length > 120 || description?.length > 5000)
        return fail(400, `Invalid product or duplicate SKU at CSV line ${info.lines}`);
      skus.add(sku);
      products.push({ sku, name, category, price, discountPrice, botanicalName, description, isActive: false });
    }
    await mongoose.connection.transaction(session => Product.insertMany(products, { session }));
    res.status(201).json({ success: true, imported: products.length });
  } catch (err) {
    if (err.code === 11000) return fail(409, 'An imported SKU already exists. No products were saved.');
    next(err);
  }
};
