function readPagination(query, defaultLimit, maximum) {
  const page = query.page === undefined ? 1 : Number(query.page);
  const limit = query.limit === undefined ? defaultLimit : Number(query.limit);
  const invalid = [query.page, query.limit].some(value => value !== undefined && (typeof value !== 'string' || !/^\d+$/.test(value)));
  if (invalid || !Number.isSafeInteger(page) || page < 1 || page > 10000 ||
      !Number.isSafeInteger(limit) || limit < 1 || limit > maximum) {
    throw Object.assign(new Error('Invalid page or page size'), { status: 400 });
  }
  return { page, limit, offset: (page - 1) * limit };
}

module.exports = { readPagination };
