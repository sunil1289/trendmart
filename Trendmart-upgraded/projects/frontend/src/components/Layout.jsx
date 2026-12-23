import Header from './Header'
import Footer from './Footer'
import TitleUpdater from './TitleUpdater'
import { Outlet, useLocation } from 'react-router-dom'
import { useEffect } from 'react'

export default function Layout() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) return
    document.documentElement.style.scrollBehavior = 'auto'

    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'auto',
    })
  }, [pathname])

  return (
    <div className='layout-container'>
      <TitleUpdater />
      <Header />
      <main>
        <div className='main-content'>
          <Outlet />
        </div>
      </main>
      <Footer />
    </div>
  )
}