
import { publicApi } from "./apiConfig";

const clean = (params) =>
  Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== null && value !== "",
    ),
  );

const list = (values) => (values?.length ? values.join(",") : undefined);

const slugParam = (slug) => (slug && slug !== "all" ? slug : undefined);

export const productService = {
  async fetchProducts({
    gender,
    category,
    subcategory,
    search,
    isNew,
    sort,
    limit,
    minPrice,
    maxPrice,
    sizes,
    colors,
    brands,
    materials,
    inStock,
  } = {}) {
    const params = clean({
      gender,
      category,
      subcategory: slugParam(subcategory),
      search,
      new: isNew !== undefined && isNew !== null ? String(isNew) : undefined,
      sort,
      limit,
      minPrice,
      maxPrice,
      sizes: list(sizes),
      colors: list(colors),
      brands: list(brands),
      materials: list(materials),
      inStock: inStock ? "true" : undefined,
    });
    const response = await publicApi.get("/products", { params });
    return response.data;
  },

  async fetchFilterOptions({ gender, category, subcategory, search } = {}) {
    const params = clean({
      gender,
      category,
      subcategory: slugParam(subcategory),
      search,
    });
    const response = await publicApi.get("/products/filters", { params });
    return response.data;
  },

  async fetchProductById(id) {
    const response = await publicApi.get(`/products/${id}`);
    return response.data;
  },

  async fetchProductStockById(id) {
    const response = await publicApi.get(`/products/${id}/stock`);
    return response.data;
  },
};