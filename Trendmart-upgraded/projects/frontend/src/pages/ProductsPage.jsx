import { Link, useParams } from "react-router-dom";
import NoFoundPage from "./NoFoundPage";
import BackButton from "../components/BackButton";
import ProductListing from "../components/ProductListing";
import { Loading } from "../components/Loading";
import { SECTIONS, VALID_GENDERS } from "../config";
import { useCategories } from "../hooks/useCategories";
import { useListingFilters } from "../hooks/useListingFilters";
import {
  categoriesOf,
  categoryPath,
  sectionPath,
  subcategoriesOf,
  subcategoryPath,
} from "../utils/catalog";
import "../css/storefront.css";
import "../css/productsPage.css";

const SECTION_TITLES = {
  women: "Women's collection",
  men: "Men's collection",
  other: "Other categories",
};

const resolvePage = (categories, { gender, categorySlug, subcategorySlug }) => {
  if (categorySlug) {
    const category = categories.find((item) => item.slug === categorySlug);
    if (!category) return null;
    return {
      section: category.gender,
      category,
      title: category.name,
      description: category.description,
      subcategories: category.subcategories,
      allPath: categoryPath(category),
      scope: { category: category.slug },
    };
  }

  if (!VALID_GENDERS.includes(gender)) return null;

  const inSection = categoriesOf(categories, gender);
  const all = subcategoriesOf(inSection);

  if (!subcategorySlug || subcategorySlug === "all") {
    return {
      section: gender,
      title: SECTION_TITLES[gender],
      subcategories: all,
      allPath: sectionPath(gender),
      scope: { gender },
    };
  }

  const current = all.find((item) => item.slug === subcategorySlug);
  if (!current) return null;
  const parent = inSection.find((item) => item.id === current.categoryId);
  const isOther = gender === "other";

  return {
    section: gender,
    category: isOther || inSection.length > 1 ? parent : undefined,
    current,
    title: isOther
      ? current.name
      : `${gender === "men" ? "Men's" : "Women's"} ${current.name}`,
    subcategories: isOther ? parent.subcategories : all,
    allPath: isOther ? categoryPath(parent) : sectionPath(gender),
    scope: { gender, subcategory: current.slug },
  };
};

export default function ProductsPage() {
  const params = useParams();
  const { data: categories = [], isLoading, isError } = useCategories();
  const [filters, update] = useListingFilters();

  if (isLoading) return <Loading />;
  if (isError)
    return (
      <div className="products-container">
        <BackButton />
        <div className="products-error" role="alert">
          Categories could not be loaded. Please refresh the page.
        </div>
      </div>
    );

  const page = resolvePage(categories, params);
  if (!page) return <NoFoundPage />;

  const sectionLabel = SECTIONS.find((item) => item.key === page.section).label;
  const crumbs = [
    { label: "Home", to: "/" },
    { label: sectionLabel, to: sectionPath(page.section) },
    page.category && {
      label: page.category.name,
      to: categoryPath(page.category),
    },
    page.current && { label: page.current.name },
  ].filter(Boolean);

  return (
    <div className="products-container">
      <BackButton fallback={page.current ? page.allPath : "/"} />

      <nav className="breadcrumbs" aria-label="Breadcrumb">
        {crumbs.map((crumb, index) =>
          index < crumbs.length - 1 ? (
            <Link key={crumb.label + index} to={crumb.to}>
              {crumb.label}
            </Link>
          ) : (
            <span key={crumb.label + index} aria-current="page">
              {crumb.label}
            </span>
          ),
        )}
      </nav>

      <header className="products-header">
        <h1>{page.title}</h1>
        {page.description && <p>{page.description}</p>}
      </header>

      {page.subcategories.length > 0 && (
        <nav className="subcategory-chips" aria-label="Subcategories">
          <Link
            to={page.allPath}
            className={`chip ${!page.current ? "active" : ""}`}
          >
            All
          </Link>
          {page.subcategories.map((sub) => (
            <Link
              key={sub.id}
              to={subcategoryPath(page.section, sub)}
              className={`chip ${page.current?.id === sub.id ? "active" : ""}`}
            >
              {sub.name}
            </Link>
          ))}
        </nav>
      )}

      <ProductListing
        scope={page.scope}
        filters={filters}
        onChange={update}
        placeholder={`Search in ${page.title.toLowerCase()}`}
      />
    </div>
  );
}
