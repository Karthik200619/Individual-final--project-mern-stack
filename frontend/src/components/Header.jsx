import React, { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router'
import { useAuth } from '../store/authStore'
import { FaShoppingBag, FaBell, FaSignOutAlt, FaUserCircle, FaTimes, FaChevronDown, FaSearch } from 'react-icons/fa'
import axios from 'axios'

function Header() {
  const { isAuthenticated, currentUser, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [marketSearch, setMarketSearch] = useState('')
  const [activeCoupons, setActiveCoupons] = useState([])
  const [couponBarDismissed, setCouponBarDismissed] = useState(false)
  const [notificationOpen, setNotificationOpen] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [todoOpen, setTodoOpen] = useState(false)

  useEffect(() => {
    document.documentElement.classList.remove('dark')
    document.documentElement.style.colorScheme = 'light'
    localStorage.setItem('theme', 'light')
  }, [])

  useEffect(() => {
    if (!isAuthenticated) {
      setNotifications([])
      setActiveCoupons([])
      return
    }
    const fetchNotifications = async () => {
      try {
        const res = await axios.get('https://individual-final-project-mern-stack.onrender.com/user-api/notifications', { withCredentials: true })
        setNotifications(res.data.payload || [])
      } catch (err) {
        console.error('Error fetching notifications for header:', err)
      }
    }
    const fetchCoupons = async () => {
      try {
        const res = await axios.get('https://individual-final-project-mern-stack.onrender.com/user-api/active-coupons', { withCredentials: true })
        setActiveCoupons(res.data.payload || [])
      } catch (err) {
        console.error('Error fetching active coupons for header:', err)
      }
    }
    fetchNotifications()
    fetchCoupons()
  }, [isAuthenticated])

  useEffect(() => {
    const params = new URLSearchParams(location.search)
    setMarketSearch(params.get('q') || '')
  }, [location.search])

  const submitMarketplaceSearch = (event) => {
    event.preventDefault()
    const params = new URLSearchParams(location.search)
    params.set('category', params.get('category') || 'ALL')
    if (marketSearch.trim()) params.set('q', marketSearch.trim())
    else params.delete('q')
    setTodoOpen(false)
    navigate('/userhome?' + params.toString())
  }

  const unreadCount = notifications.filter(note => !note.read).length

  const markNotificationRead = async (id) => {
    try {
      await axios.patch(`https://individual-final-project-mern-stack.onrender.com/user-api/notifications/${id}/read`, {}, { withCredentials: true })
      setNotifications(prev => prev.map(note => note._id === id ? { ...note, read: true } : note))
    } catch (err) {
      console.error('Failed to mark notification as read:', err)
    }
  }

  const onLogout = async () => {
    await logout()
    navigate('/')
  }

  return (
    <>
      {isAuthenticated && activeCoupons.length > 0 && !couponBarDismissed && (
        <div className="flex items-center justify-center gap-3 border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs font-semibold text-amber-950">
          <span>🎉 Use code <strong>{activeCoupons[0].code}</strong> for {activeCoupons[0].discountPercentage}% off{activeCoupons[0].category !== 'ALL' ? ` on ${activeCoupons[0].category}` : ''}{activeCoupons[0].minPrice > 0 ? ` orders above ₹${activeCoupons[0].minPrice}` : ''}.</span>
          <button onClick={() => setCouponBarDismissed(true)} aria-label="Dismiss coupon offer" className="rounded p-1 text-amber-800 hover:bg-amber-100"><FaTimes /></button>
        </div>
      )}
      <header className="sticky top-0 z-50 border-b border-stone-200 bg-white/95 px-4 py-3 sm:px-8 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <button type="button" onClick={() => navigate('/')} className="flex items-center gap-2 rounded-lg" aria-label="CampusKart home">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-600 text-sm text-white"><FaShoppingBag /></span>
            <span className="text-xl font-black tracking-[-0.06em] text-slate-950">CampusKart</span>
          </button>

          {isAuthenticated ? (
            <>
            <div className="ml-auto flex min-w-0 items-center gap-1.5 sm:ml-0 sm:gap-2">
              <span className="max-w-[112px] truncate text-right text-[11px] font-semibold leading-tight text-slate-700 sm:max-w-none sm:text-sm">Welcome back, {currentUser?.firstname || 'Student'}! 👋</span>
              <div className="relative">
                <button type="button" onClick={() => setNotificationOpen(prev => !prev)} className="relative rounded-full p-2.5 text-slate-600 transition hover:bg-slate-100 hover:text-orange-700" aria-label="View notifications">
                  <FaBell size={16} />
                  {unreadCount > 0 && <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">{unreadCount}</span>}
                </button>
                {notificationOpen && (
                  <div className="absolute right-0 mt-2 max-h-96 w-80 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
                    <div className="mb-3 flex items-center justify-between">
                      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">Notifications</h2>
                      <button type="button" onClick={() => setNotificationOpen(false)} className="rounded p-1 text-slate-500 hover:bg-slate-100" aria-label="Close notifications"><FaTimes /></button>
                    </div>
                    {notifications.length === 0 ? <p className="text-sm text-slate-500">No notifications yet.</p> : (
                      <ul className="space-y-2">
                        {notifications.slice(0, 6).map(note => (
                          <li key={note._id} className={`rounded-xl border p-3 ${note.read ? 'border-slate-200 bg-slate-50' : 'border-orange-200 bg-orange-50'}`}>
                            <div className="flex items-start justify-between gap-2">
                              <div><p className="text-sm font-bold text-slate-900">{note.title}</p><p className="mt-1 whitespace-pre-wrap text-xs text-slate-600">{note.message}</p></div>
                              {!note.read && <button type="button" onClick={() => markNotificationRead(note._id)} className="shrink-0 text-xs font-bold text-orange-700">Mark read</button>}
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
              <button type="button" onClick={() => navigate('/profile')} className="flex items-center justify-center rounded-full p-0.5 transition hover:ring-2 hover:ring-indigo-100" aria-label="Open profile" title="Profile">
                {currentUser?.profileImageUrl ? <img src={currentUser.profileImageUrl} alt="" className="h-8 w-8 rounded-full border border-slate-200 object-cover" /> : <FaUserCircle className="h-8 w-8 text-slate-400" />}
              </button>
              <button type="button" onClick={onLogout} aria-label="Log out" title="Log out" className="rounded-full p-2.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-700"><FaSignOutAlt size={16} /></button>
            </div>
            </>
          ) : (
            <nav className="flex items-center gap-2" aria-label="Guest navigation">
              <button type="button" onClick={() => navigate('/login')} className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-orange-700">Sign in</button>
              <button type="button" onClick={() => navigate('/register')} className="rounded-lg bg-orange-600 px-3.5 py-2 text-sm font-bold text-white transition hover:bg-orange-700">Get started</button>
            </nav>
          )}
        </div>
      </header>
      {isAuthenticated && (
        <nav className="sticky top-[88px] z-[60] border-b border-slate-700 bg-[#232f3e] text-white shadow-sm sm:top-[64px]" aria-label="Marketplace categories">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-y-1 px-2 sm:flex-nowrap sm:px-3">
            <div className="relative z-[70] hidden shrink-0 sm:block">
              <button type="button" onClick={() => setTodoOpen(value => !value)} aria-expanded={todoOpen}
                aria-controls="campuskart-todo-menu"
                className="flex items-center gap-2 border border-transparent px-3 py-3 text-sm font-bold hover:border-white/70">
                ☰ <span>To Do</span> <FaChevronDown size={10} />
              </button>
              {todoOpen && (
                <div id="campuskart-todo-menu" className="absolute left-0 top-full z-[80] mt-0 w-56 rounded-b-xl border border-slate-200 bg-white py-2 text-slate-800 shadow-xl">
                  {[
                    ['Browse & Buy', '/allproducts'],
                    ['Sell Item', '/additem'],
                    ['My Listings', '/myitems'],
                    ['My Orders', '/orders'],
                    ['Seller Orders', '/seller-orders'],
                    ['Offers & Bargaining', '/offers'],
                    ['Messages', '/messages'],
                    ['Cart', '/cart'],
                    ['Help & Support', '/help-center']
                  ].map(([label, path]) => (
                    <button key={path} type="button" onClick={() => { setTodoOpen(false); navigate(path) }}
                      className="block w-full px-4 py-2.5 text-left text-sm font-semibold hover:bg-orange-50 hover:text-orange-700">{label}</button>
                  ))}
                </div>
              )}
            </div>
            <div className="order-2 flex w-full min-w-0 items-center gap-1 overflow-x-auto border-t border-slate-600/70 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:hidden" aria-label="Mobile marketplace shortcuts">
              {[
                ['Home', '/userhome'], ['Explore', '/allproducts'], ['Sell', '/additem'],
                ['Listings', '/myitems'], ['Orders', '/orders'], ['Seller orders', '/seller-orders'],
                ['Offers', '/offers'], ['Messages', '/messages'], ['Help', '/help-center']
              ].map(([label, path]) => (
                <button key={path} type="button" onClick={() => navigate(path)}
                  className={`shrink-0 rounded-lg px-3 py-2 text-xs font-semibold transition ${location.pathname === path ? 'bg-orange-500 text-white' : 'text-white hover:bg-white/10'}`}>
                  {label}
                </button>
              ))}
            </div>
            <form onSubmit={submitMarketplaceSearch} className="order-3 flex w-full min-w-0 items-center overflow-hidden rounded-md bg-white sm:order-none sm:mx-2 sm:w-auto sm:min-w-[180px] sm:max-w-xs sm:flex-1">
              <input value={marketSearch} onChange={event => setMarketSearch(event.target.value)} aria-label="Search marketplace" placeholder="Search products..." className="h-9 min-w-0 flex-1 px-3 text-sm text-slate-800 outline-none" />
              <button type="submit" aria-label="Search" className="flex h-9 w-10 shrink-0 items-center justify-center bg-orange-500 text-white hover:bg-orange-600"><FaSearch size={14} /></button>
            </form>
            <div className="order-4 flex w-full min-w-0 items-center gap-0 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:order-none sm:w-auto sm:flex-1">
              {[
                ['All Listings', 'ALL'], ['Books', 'BOOKS'], ['Electronics', 'ELECTRONICS'], ['Fashion', 'FASHION'],
                ['Furniture', 'FURNITURE'], ['Sports', 'SPORTS'], ['Stationery', 'STATIONERY'], ['Others', 'OTHERS']
              ].map(([label, category]) => (
                <button key={category} type="button" onClick={() => { setTodoOpen(false); const params = new URLSearchParams(location.search); params.set('category', category); params.delete('q'); setMarketSearch(''); navigate('/userhome?' + params.toString()) }}
                  className="shrink-0 px-3 py-3 text-sm font-semibold text-slate-100 transition hover:border-b-2 hover:border-white hover:bg-white/10">
                  {label}
                </button>
              ))}
            </div>
          </div>
        </nav>
      )}
    </>
  )
}

export default Header
