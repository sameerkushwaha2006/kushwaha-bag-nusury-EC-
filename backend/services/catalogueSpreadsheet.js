const { fromBufferPromise } = require('yauzl');
const { readSheet } = require('read-excel-file/node');

const maxExpandedBytes = 4 * 1024 * 1024;

async function readCatalogueSpreadsheet(buffer) {
  const zip = await fromBufferPromise(buffer, { strictFileNames: true, validateEntrySizes: true });
  const paths = new Set();
  let expandedBytes = 0;

  try {
    for await (const entry of zip.eachEntry()) {
      const path = entry.fileName;
      if (paths.has(path) || paths.size >= 128 || /\.(bin|exe)$/i.test(path))
        throw new Error('Invalid workbook archive');
      paths.add(path);
      if (expandedBytes + entry.uncompressedSize > maxExpandedBytes)
        throw new Error('Workbook is too large when expanded');
      if (path.endsWith('/')) continue;
      const stream = await zip.openReadStreamPromise(entry);
      const xml = [];
      for await (const chunk of stream) {
        expandedBytes += chunk.length;
        if (expandedBytes > maxExpandedBytes) throw new Error('Workbook is too large when expanded');
        if (/\.(xml|rels)$/i.test(path)) xml.push(chunk);
      }
      if (xml.length) {
        const document = Buffer.concat(xml).toString('utf8');
        if (/<!\s*(DOCTYPE|ENTITY)|<\s*(?:\w+:)?f(?:\s|\/?>)/i.test(document))
          throw new Error('Use plain values in the workbook');
        if (path.startsWith('xl/worksheets/')) {
          for (const [, column, row] of document.matchAll(/\br\s*=\s*["']([A-Z]*)(\d+)["']/gi)) {
            if (column.length > 1 || Number(row) > 201)
              throw new Error('Worksheet must fit within 26 columns and 201 rows');
          }
        }
      }
    }
  } finally {
    zip.close();
  }
  if (!paths.has('xl/workbook.xml')) throw new Error('Workbook is missing its index');
  return readSheet(buffer, 1);
}

module.exports = { readCatalogueSpreadsheet };
