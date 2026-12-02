import React from 'react'
import { Outlet, NavLink, useLocation } from 'react-router'
import Header from './Header'
import Footer from './Footer'
import ToastViewport from './ToastViewport'
import { useAuth } from '../store/authStore'
import { FaHome, FaPlusCircle, FaBoxOpen, FaShoppingCart, FaComments, FaTruck, FaQuestionCircle, FaCompass, FaHandshake } from 'react-icons/fa'

const userNavigation = [
  { to: '/userhome', label: 'Home dashboard', icon: FaHome, end: true },
  { to: '/allproducts', label: 'Explore marketplace', icon: FaCompass },
  { to: '/additem', label: 'Sell an item', icon: FaPlusCircle },
  { to: '/myitems', label: 'My listings', icon: FaBoxOpen },
  { to: '/orders', label: 'My orders', icon: FaShoppingCart },
  { to: '/seller-orders', label: 'Seller orders', icon: FaTruck },
  { to: '/offers', label: 'Offers & bargaining', icon: FaHandshake },
  { to: '/messages', label: 'Messages', icon: FaComments },
  { to: '/help-center', label: 'Help & support', icon: FaQuestionCircle },
]

function RootLayout() {
  const { isAuthenticated, currentUser } = useAuth()
  const location = useLocation()

  React.useEffect(() => {
    document.documentElement.classList.remove('dark')
    localStorage.setItem('theme', 'light')
  }, [])

  const showSidebar = isAuthenticated && currentUser?.role !== 'ADMIN' && !['/login', '/register'].includes(location.pathname)

  return (
    <div className="min-h-screen flex flex-col bg-[#faf9f7] text-slate-950 transition-colors duration-300">
      <Header />
      <div className="flex-1 w-full max-w-[1720px] mx-auto md:flex md:items-stretch">
        {showSidebar && (
          <aside className="hidden md:flex w-64 shrink-0 flex-col border-r border-stone-200 bg-[#fbfaf8] px-4 py-7">
            <div className="px-3 mb-6">
              <p className="text-[10px] font-black uppercase tracking-[0.22em] text-orange-700">Your campus</p>
              <h2 className="mt-2 text-xl font-black tracking-tight text-slate-950">Marketplace</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">Everything you need, close to home.</p>
            </div>
            <nav className="space-y-1.5" aria-label="Main sidebar navigation">
              {userNavigation.map(({ to, label, icon: Icon, end }) => (
                <NavLink key={to} to={to} end={end} className={({ isActive }) =>
                  `group flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${isActive
                    ? 'bg-orange-600 text-white shadow-lg shadow-orange-950/10'
                    : 'text-slate-700 hover:bg-orange-50 hover:text-orange-800'}`
                }>
                  <Icon className="shrink-0 text-base" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>
            <div className="mt-auto pt-8">
              <div className="rounded-2xl border border-orange-100 bg-orange-50 p-4">
                <p className="text-sm font-bold text-orange-950">Student-to-student</p>
                <p className="mt-1 text-xs leading-relaxed text-orange-900">Keep deals friendly. Meet in public campus spots and confirm details in chat.</p>
              </div>
            </div>
          </aside>
        )}
        <main className="min-w-0 flex-1 w-full px-4 py-5 md:px-8 md:py-9">
          <Outlet />
        </main>
      </div>
      <Footer />
      <ToastViewport />
    </div>
  )
}

export default RootLayout
