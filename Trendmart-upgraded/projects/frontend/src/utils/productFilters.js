export const SORT_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "name", label: "Name A-Z" },
];

export const LIST_FILTERS = [
  { key: "sizes", label: "Size" },
  { key: "colors", label: "Colour" },
  { key: "brands", label: "Brand" },
  { key: "materials", label: "Material" },
];

export const CLEARED_FILTERS = {
  min: "",
  max: "",
  sizes: [],
  colors: [],
  brands: [],
  materials: [],
  inStock: false,
  isNew: false,
};

const toList = (value) =>
  value
    ? value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean)
    : [];

const toPrice = (value) => {
  if (value === null || value === undefined || value === "") return "";
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? String(number) : "";
};

export const orderPrices = (min, max) =>
  min !== "" && max !== "" && Number(min) > Number(max)
    ? { min: max, max: min }
    : { min, max };

export const readFilters = (params) => {
  const sort = params.get("sort");
  return {
    q: (params.get("q") || "").trim(),
    sort: SORT_OPTIONS.some((option) => option.value === sort)
      ? sort
      : "newest",
    min: toPrice(params.get("min")),
    max: toPrice(params.get("max")),
    sizes: toList(params.get("sizes")),
    colors: toList(params.get("colors")),
    brands: toList(params.get("brands")),
    materials: toList(params.get("materials")),
    inStock: params.get("stock") === "1",
    isNew: params.get("new") === "1",
  };
};

export const writeFilters = (filters) => {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.sort && filters.sort !== "newest")
    params.set("sort", filters.sort);
  if (toPrice(filters.min) !== "") params.set("min", toPrice(filters.min));
  if (toPrice(filters.max) !== "") params.set("max", toPrice(filters.max));
  LIST_FILTERS.forEach(({ key }) => {
    if (filters[key].length) params.set(key, filters[key].join(","));
  });
  if (filters.inStock) params.set("stock", "1");
  if (filters.isNew) params.set("new", "1");
  return params;
};

export const toApiFilters = (filters) => ({
  search: filters.q || undefined,
  sort: filters.sort,
  minPrice: filters.min !== "" ? Number(filters.min) : undefined,
  maxPrice: filters.max !== "" ? Number(filters.max) : undefined,
  sizes: filters.sizes.length ? filters.sizes : undefined,
  colors: filters.colors.length ? filters.colors : undefined,
  brands: filters.brands.length ? filters.brands : undefined,
  materials: filters.materials.length ? filters.materials : undefined,
  inStock: filters.inStock || undefined,
  isNew: filters.isNew || undefined,
});

export const countActive = (filters) =>
  (filters.min !== "" || filters.max !== "" ? 1 : 0) +
  LIST_FILTERS.reduce((total, { key }) => total + filters[key].length, 0) +
  (filters.inStock ? 1 : 0) +
  (filters.isNew ? 1 : 0);