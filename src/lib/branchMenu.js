function sortByOrder(list) {
  return [...list].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
}

function sortProducts(list) {
  return [...list].sort((a, b) => {
    const orderA = a.sort_order ?? 0;
    const orderB = b.sort_order ?? 0;
    if (orderA !== orderB) return orderA - orderB;
    return new Date(a.created_at || 0) - new Date(b.created_at || 0);
  });
}

export function buildBranchMenu({
  branch,
  branches = [],
  categories = [],
  products = [],
  exclusions = []
} = {}) {
  if (!branch) {
    return { categories: [], products: [] };
  }

  const allCategories = Array.isArray(categories) ? categories : [];
  const allProducts = Array.isArray(products) ? products : [];
  const allBranches = Array.isArray(branches) ? branches : [];
  const allExclusions = Array.isArray(exclusions) ? exclusions : [];

  const ownCategories = sortByOrder(
    allCategories.filter(c => c.branch_id === branch.id)
  ).map(c => ({ ...c, is_shared: false }));

  const ownProducts = sortProducts(
    allProducts.filter(p => p.branch_id === branch.id)
  ).map(p => ({ ...p, is_shared: false }));

  const defaultBranch = allBranches.find(b => b.is_default);
  const sharesDefault =
    !branch.is_default &&
    branch.use_default_menu !== false &&
    Boolean(defaultBranch) &&
    defaultBranch.id !== branch.id;

  if (!sharesDefault) {
    return { categories: ownCategories, products: ownProducts };
  }

  const excludedCategoryIds = new Set();
  const excludedProductIds = new Set();
  for (const ex of allExclusions) {
    if (ex?.category_id) excludedCategoryIds.add(ex.category_id);
    if (ex?.product_id) excludedProductIds.add(ex.product_id);
  }

  const sharedCategories = sortByOrder(
    allCategories.filter(
      c => c.branch_id === defaultBranch.id && !excludedCategoryIds.has(c.id)
    )
  ).map(c => ({ ...c, is_shared: true }));

  const sharedProducts = sortProducts(
    allProducts.filter(
      p =>
        p.branch_id === defaultBranch.id &&
        !excludedCategoryIds.has(p.category_id) &&
        !excludedProductIds.has(p.id)
    )
  ).map(p => ({ ...p, is_shared: true }));

  return {
    categories: [...sharedCategories, ...ownCategories],
    products: [...sharedProducts, ...ownProducts]
  };
}
