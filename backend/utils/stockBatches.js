function quantityInBatches(batches) {
  return batches.reduce((total, batch) => total + batch.quantity, 0);
}

function allocateBatches(batches, quantity) {
  const allocations = [];
  for (const batch of batches) {
    if (quantity <= 0) break;
    const used = Math.min(quantity, batch.quantity);
    if (used > 0) {
      allocations.push({ batchId: batch._id, batch: batch.batch, quantity: used });
      quantity -= used;
    }
  }
  return quantity > 0 ? null : allocations;
}

function allocateSaleStock(product, quantity) {
  const batches = product.stockBatches || [];
  const untracked = Math.max(0, product.stock - quantityInBatches(batches));
  return allocateBatches(batches, Math.max(0, quantity - untracked));
}

function inventoryRevision(product) {
  return product.stockRevision ? product.stockRevision : { $in: [null, 0] };
}

function batchQuantityChanges(allocations, direction) {
  const increments = {};
  const arrayFilters = [];
  for (const [index, allocation] of (allocations || []).entries()) {
    const identifier = `batch${index}`;
    increments[`stockBatches.$[${identifier}].quantity`] = allocation.quantity * direction;
    arrayFilters.push({ [`${identifier}._id`]: allocation.batchId });
  }
  return { increments, ...(arrayFilters.length ? { arrayFilters } : {}) };
}

function preserveTrackedStock(quantity) {
  return { $lte: [{ $sum: '$stockBatches.quantity' }, quantity] };
}

module.exports = {
  quantityInBatches, allocateBatches, allocateSaleStock, inventoryRevision, batchQuantityChanges, preserveTrackedStock
};
