export const SHOP_SECTION_ID = "shop-by-category";

export const sectionPath = (section) => `/${section}`;

export const categoryPath = (category) => `/category/${category.slug}`;

export const subcategoryPath = (section, subcategory) =>
  `/${section}/${subcategory.slug}`;

export const categoriesOf = (categories, section) =>
  categories.filter((category) => category.gender === section);

export const subcategoriesOf = (categories) =>
  categories.flatMap((category) => category.subcategories);