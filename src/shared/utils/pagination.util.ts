export const getPagination = (query: any) => {
  const page = Math.max(parseInt(query.page) || 1, 1);
  const limit = Math.min(parseInt(query.limit) || 10, 100);

  return {
    skip: (page - 1) * limit,
    take: limit,
    page,
    limit,
  };
};
