const Product = require('../models/Product');
const { MaliService } = require('../models/MaliBooking');
const { deliverySettings } = require('../models/DeliverySettings');
const { publicCatalogueFilter } = require('./publicProducts');

const topics = [
  { words: ['return', 'refund', 'money back'], source: 'Order returns', href: '/orders',
    text: 'After receiving an order, open its details in My orders to send a return or refund request for review.' },
  { words: ['cancel', 'cancellation'], source: 'Order management', href: '/orders',
    text: 'Open My orders to request cancellation. Orders can be cancelled while placed or confirmed. The nursery can review later requests.' },
  { words: ['checkout', 'coupon', 'discount'], source: 'Online checkout', href: '/checkout',
    text: 'At checkout, apply your coupon to see the discount for your current basket. Eligibility and availability are checked again when you place the order.' },
  { words: ['project', 'landscaping', 'new garden'], source: 'Garden development', href: '/garden-projects',
    text: 'In Garden development, share your site dimensions, preferred plants, budget and timeline. The nursery reviews the site and sends a quotation for approval.' },
];

async function answerQuestion(question) {
  const value = question.normalize('NFKC').toLowerCase();
  const words = new Set(value.match(/[\p{L}\p{N}]+/gu) || []);
  if (/\b(ignore|reveal|override|secret|credentials?)\b/.test(value)) return null;
  if (/\b(change|update|cancel|refund) my\b/.test(value)) return null;
  if (['delivery', 'shipping', 'pickup', 'pincode'].some(word => words.has(word))) {
    const settings = await deliverySettings();
    const pincode = value.match(/\b\d{6}\b/)?.[0];
    const lines = [];
    if (pincode) {
      lines.push(settings.pincodes.length
        ? (settings.pincodes.includes(pincode) ? 'This pincode is in the local delivery area.' : 'This pincode is outside the configured local delivery area.')
        : 'Check availability for your address at checkout.');
    }
    lines.push('The standard local delivery fee is ₹' + settings.deliveryFee + '.');
    if (settings.freeDeliveryAt !== null) lines.push('Orders reaching ₹' + settings.freeDeliveryAt + ' qualify for free delivery.');
    lines.push(settings.pickupEnabled ? 'Store pickup is available.' : 'Store pickup is currently disabled.');
    return { source: 'Delivery settings', href: '/checkout', text: lines.join(' ') };
  }
  for (const topic of topics) {
    if (topic.words.some(word => word.includes(' ') ? value.includes(word) : words.has(word))) {
      const { source, href, text } = topic;
      return { source, href, text };
    }
  }
  const doctor = words.has('doctor') || words.has('consultation');
  if (doctor || words.has('mali') || words.has('gardening')) {
    const services = await MaliService.find({ active: true, consultationMode: { $exists: doctor } }).select('name consultationMode')
      .sort({ name: 1 }).limit(6).lean();
    const labels = services.map(service => service.name + (service.consultationMode ? ' (' + service.consultationMode + ')' : ''));
    return {
      source: doctor ? 'Plant Doctor catalogue' : 'Gardening service catalogue',
      href: doctor ? '/consultations' : '/bookings',
      text: labels.length ? 'Currently listed: ' + labels.join(', ') + '. Submit a request for scheduling and prices.'
        : 'There are currently no services listed in this category.',
    };
  }

  const terms = [...words].filter(word => word.length >= 3 && !['the', 'and', 'can', 'you', 'tell', 'about', 'price', 'have', 'plant', 'for', 'stock', 'any', 'available', 'buy'].includes(word)).slice(0, 5);
  if (!terms.length) return null;
  const products = await Product.find({
    ...publicCatalogueFilter,
    $and: terms.map(word => ({ name: { $regex: word, $options: 'i' } })),
  }).select('name price discountPrice pickupOnly').sort({ name: 1 }).limit(4).lean();
  if (products.length !== 1) return null;
  const product = products[0];
  return {
    source: 'Product catalogue', href: '/product/' + product._id,
    text: product.name + ' is currently listed at ₹' + (product.discountPrice > 0 ? product.discountPrice : product.price) + '.' +
      (product.pickupOnly ? ' This product is available for store pickup only.' : ' Check the listing for availability.'),
  };
}

module.exports = { answerQuestion };
