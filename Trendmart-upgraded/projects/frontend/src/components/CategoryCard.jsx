import { Link } from 'react-router-dom'
import { imageUrl } from '../utils/utils'

/** Tile for a subcategory (T-Shirts, Dresses, ...) built from database data. */
export function CategoryCard({ gender, subcategory }) {
  return (
    <Link to={`/${gender}/${subcategory.slug}`} className="category-card text-decoration-none">
      <div className="category-card-image">
        {subcategory.imageUrl
          ? <img src={imageUrl(subcategory.imageUrl)} alt={subcategory.name} loading="lazy" />
          : <span className="category-card-placeholder">{subcategory.name.charAt(0)}</span>}
      </div>
      <div className="category-card-body">
        <span className="category-card-name">{subcategory.name}</span>
        <span className="category-card-count">{subcategory.productCount} {subcategory.productCount === 1 ? 'item' : 'items'}</span>
      </div>
    </Link>
  )
}
