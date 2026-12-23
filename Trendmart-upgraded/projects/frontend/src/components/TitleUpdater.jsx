import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { capitalize } from '../utils/utils'

export default function TitleUpdater() {
  const location = useLocation()

  useEffect(() => {
    const parts = location.pathname.split('/').filter(Boolean)
    const titles = { search: 'Search', checkout: 'Checkout', profile: 'My account', orders: 'My orders',
      'about-us': 'About us', faq: 'FAQ', 'contact-us': 'Contact us', terms: 'Terms' }

    let title = 'Home'
    if (parts.length === 1) title = titles[parts[0]] || `${capitalize(parts[0])}`
    else if (parts.length === 2 && parts[0] === 'orders') title = 'Order details'
    else if (parts.length >= 2) title = `${capitalize(parts[0])}'s ${capitalize(parts[1].replace(/-/g, ' '))}`
    document.title = `${title} | TRENDMART`
  }, [location])

  return null
}
