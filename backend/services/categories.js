const Category = require('../models/Category');

const legacy = new Map(Object.entries({
  indoor: 'Indoor plants', outdoor: 'Outdoor plants', medicinal: 'Medicinal plants',
  seasonal: 'Seasonal plants', flowering: 'Flowering plants', fruit: 'Fruit trees',
  vegetable: 'Vegetable plants', succulents: 'Succulents', bonsai: 'Bonsai', herb: 'Herbs',
}));
const validSlug = value => typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value.length <= 64;

async function categories(includeInactive = false) {
  const catalogue = new Map([...legacy].map(([slug, name], position) => [slug, { slug, name, position, parent: null, active: true }]));
  const managed = await Category.find().select('slug name parent position active -_id').lean();
  for (const category of managed) catalogue.set(category.slug, category);
  return [...catalogue.values()]
    .filter(category => includeInactive || (category.active && (!category.parent || catalogue.get(category.parent)?.active)))
    .sort((a, b) => a.position - b.position || a.name.localeCompare(b.name));
}

module.exports = { categories, legacy, validSlug };
