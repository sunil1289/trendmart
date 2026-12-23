// import { useParams } from 'react-router-dom'
// import { useState, useEffect } from 'react'
// import NoFoundPage from './NoFoundPage'
// import { useProducts } from '../hooks/useProducts'
// import { useSubcategories } from '../hooks/useCategories'
// import { HorizontalCarousel } from '../components/HorizontalCarousel'
// import { CategoryCard } from '../components/CategoryCard'
// import { VALID_GENDERS } from '../config'
// import { Loading } from '../components/Loading'
// import '../css/collectionsAndArrivals.css'
// import '../css/storefront.css'

// export default function CollectionsAndArrivalsPage() {
//   const { gender } = useParams()
//   const [itemsPerCarousel, setItemsPerCarousel] = useState(3)
//   const validGender = VALID_GENDERS.includes(gender)
//   const { data: products, isError, isLoading } = useProducts({ gender, isNew: true }, { enabled: validGender })
//   const { subcategories, isLoading: loadingCategories } = useSubcategories(gender)

//   useEffect(() => {
//     const updateItemsPerCarousel = () => {
//       if (window.innerWidth <= 576) {
//         setItemsPerCarousel(1)
//       } else if (window.innerWidth <= 768) {
//         setItemsPerCarousel(2)
//       } else {
//         setItemsPerCarousel(3)
//       }
//     }

//     window.addEventListener('resize', updateItemsPerCarousel)
//     updateItemsPerCarousel()

//     return () => window.removeEventListener('resize', updateItemsPerCarousel)
//   }, [])

//   if (!validGender) return <NoFoundPage />

//   if (isLoading || loadingCategories) return <Loading />

//   if (isError) return <div className="p-4">Error loading products</div>

//   return (
//     <div>
//       {products && products.length > 0 && (
//         <div className="arrivals-section">
//           <h1 className="page-title">Arrivals</h1>
//           <HorizontalCarousel products={products} itemsPerCarousel={itemsPerCarousel} />
//         </div>
//       )}

//       <div className="collections-section">
//         <h1 className="page-title">Categories</h1>
//         <div className="category-grid category-grid-padded">
//           <CategoryCard gender={gender} subcategory={{ id: 'all', slug: 'all', name: `All ${gender === 'men' ? 'men\'s' : 'women\'s'} clothing`, imageUrl: null, productCount: subcategories.reduce((n, s) => n + s.productCount, 0) }} />
//           {subcategories.map((sub) => (
//             <CategoryCard key={sub.id} gender={gender} subcategory={sub} />
//           ))}
//         </div>
//       </div>
//     </div>
//   )
// }

import { useParams } from "react-router-dom";
import { useState, useEffect } from "react";
import NoFoundPage from "./NoFoundPage";
import { useProducts } from "../hooks/useProducts";
import { useSubcategories } from "../hooks/useCategories";
import { HorizontalCarousel } from "../components/HorizontalCarousel";
import { CategoryCard } from "../components/CategoryCard";
import { VALID_GENDERS } from "../config";
import { Loading } from "../components/Loading";
import "../css/storefront.css";
import "../css/collectionsAndArrivals.css";

export default function CollectionsAndArrivalsPage() {
  const { gender } = useParams();
  const [itemsPerCarousel, setItemsPerCarousel] = useState(3);
  const validGender = VALID_GENDERS.includes(gender);
  const {
    data: products,
    isError,
    isLoading,
  } = useProducts({ gender, isNew: true }, { enabled: validGender });
  const { subcategories, isLoading: loadingCategories } =
    useSubcategories(gender);

  useEffect(() => {
    const updateItemsPerCarousel = () => {
      if (window.innerWidth <= 576) {
        setItemsPerCarousel(1);
      } else if (window.innerWidth <= 768) {
        setItemsPerCarousel(2);
      } else {
        setItemsPerCarousel(3);
      }
    };

    window.addEventListener("resize", updateItemsPerCarousel);
    updateItemsPerCarousel();

    return () => window.removeEventListener("resize", updateItemsPerCarousel);
  }, []);

  if (!validGender) return <NoFoundPage />;

  if (isLoading || loadingCategories) return <Loading />;

  if (isError) return <div className="p-4">Error loading products</div>;

  return (
    <div className="collections-page" key={gender}>
      {products && products.length > 0 && (
        <section className="arrivals-section">
          <h1 className="page-title">Arrivals</h1>
          <HorizontalCarousel
            products={products}
            itemsPerCarousel={itemsPerCarousel}
          />
        </section>
      )}

      <section className="collections-section">
        <h2 className="page-title">Categories</h2>
        <div className="category-grid category-grid-padded">
          <CategoryCard
            gender={gender}
            subcategory={{
              id: "all",
              slug: "all",
              name: `All ${gender === "men" ? "men's" : "women's"} clothing`,
              imageUrl: null,
              productCount: subcategories.reduce(
                (n, s) => n + s.productCount,
                0,
              ),
            }}
          />
          {subcategories.map((sub) => (
            <CategoryCard key={sub.id} gender={gender} subcategory={sub} />
          ))}
        </div>
      </section>
    </div>
  );
}
