import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import axios from 'axios'

import {
    FaPlusCircle,
    FaBoxOpen,
    FaShoppingCart,
    FaComments,
    FaSearch,
    FaGraduationCap,
    FaInbox,
    FaSpinner,
    FaChevronLeft,
    FaChevronRight
} from 'react-icons/fa'

import { useAuth } from '../store/authStore'

const actions = [
    {
        title: "Sell Item",
        icon: <FaPlusCircle />,
        path: '/additem',
        bg: 'rgba(99, 102, 241, 0.1)',
        color: '#6366f1'
    },
    {
        title: "My Listings",
        icon: <FaBoxOpen />,
        path: '/myitems',
        bg: 'rgba(16, 185, 129, 0.1)',
        color: '#10b981'
    },
    {
        title: "My Orders",
        icon: <FaShoppingCart />,
        path: '/orders',
        bg: 'rgba(245, 158, 11, 0.1)',
        color: '#f59e0b'
    },
    {
        title: "Messages",
        icon: <FaComments />,
        path: '/messages',
        bg: 'rgba(239, 68, 68, 0.1)',
        color: '#ef4444'
    }
]

const categories = [
    { key: 'ALL', label: '🌟 All Listings' },
    { key: 'BOOKS', label: '📚 Books' },
    { key: 'ELECTRONICS', label: '💻 Electronics' },
    { key: 'FASHION', label: '👕 Fashion' },
    { key: 'FURNITURE', label: '🛋️ Furniture' },
    { key: 'SPORTS', label: '⚽ Sports' },
    { key: 'STATIONERY', label: '✏️ Stationery' },
    { key: 'OTHERS', label: '📦 Others' }
]

const LIMIT = 10

function UserHome() {
    const { currentUser } = useAuth()
    const navigate = useNavigate()

    const [items, setItems] = useState([])
    const [search, setSearch] = useState('')
    const [loading, setLoading] = useState(false)
    const [selectedCategory, setSelectedCategory] = useState('ALL')

    // Numbered pagination states
    const [currentPage, setCurrentPage] = useState(1)
    const [totalPages, setTotalPages] = useState(1)
    const [totalItems, setTotalItems] = useState(0)
    const [aiResults, setAiResults] = useState(null)

    // Fetch one page of products. Category and page changes use the backend pagination.
    useEffect(() => {
        if (aiResults !== null) return
        const getItems = async () => {
            try {
                setLoading(true)
                const res = await axios.get('https://individual-final-project-mern-stack.onrender.com/user-api/items', {
                    params: { limit: LIMIT, page: currentPage, category: selectedCategory },
                    withCredentials: true
                })
                const payload = res.data.payload || {}
                setItems(payload.items || [])
                setTotalPages(payload.pagination?.totalPages || 1)
                setTotalItems(payload.pagination?.totalItems || 0)
            } catch (err) {
                console.error('Unable to fetch marketplace products:', err)
            } finally {
                setLoading(false)
            }
        }
        getItems()
    }, [currentPage, selectedCategory, aiResults])

    useEffect(() => {
        setCurrentPage(1)
    }, [selectedCategory])

    // AI search results are paginated locally; normal listings use backend pagination.
    const searchWithAI = async (value) => {
        setSearch(value)
        setCurrentPage(1)
        if (value.trim() === '') {
            setAiResults(null)
            return
        }
        try {
            setLoading(true)
            const res = await axios.post(
                'https://individual-final-project-mern-stack.onrender.com/user-api/aisearch',
                { query: value },
                { withCredentials: true }
            )
            setAiResults(res.data.payload || [])
        } catch (err) {
            console.error('AI product search failed:', err)
            setAiResults([])
        } finally {
            setLoading(false)
        }
    }

    const sourceItems = aiResults !== null ? aiResults : items
    const filteredItems = selectedCategory === 'ALL'
        ? sourceItems
        : sourceItems.filter(item => item.category === selectedCategory)
    const visibleItems = aiResults !== null
        ? filteredItems.slice((currentPage - 1) * LIMIT, currentPage * LIMIT)
        : filteredItems
    const displayedTotalPages = aiResults !== null
        ? Math.max(1, Math.ceil(filteredItems.length / LIMIT))
        : totalPages
    const displayedTotalItems = aiResults !== null ? filteredItems.length : totalItems

    const changePage = (page) => {
        setCurrentPage(Math.max(1, Math.min(displayedTotalPages, page)))
        window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    return (
        <div className="space-y-8">

            {/* Top Greeting Dashboard Header */}
            <div className="p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 !bg-white dark:!bg-slate-900 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative overflow-hidden transition-all duration-300">
                <div className="absolute inset-0 opacity-5 dark:opacity-10 bg-[radial-gradient(#6366f1_1px,transparent_1px)]" style={{ backgroundSize: '16px 16px' }}></div>

                <div className="relative z-10 space-y-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 animate-pulse-soft">
                        <FaGraduationCap /> Verified Student Member
                    </span>
                    <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-slate-50">
                        Welcome back, {currentUser?.firstname || 'Student'}! 👋
                    </h1>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Find great deals, swap resources, and connect with your campus marketplace.
                    </p>
                </div>

                <div className="relative z-10 flex gap-4 w-full md:w-auto">
                    <div className="flex-1 md:flex-initial p-4 rounded-2xl bg-indigo-500/5 border border-indigo-500/10 text-center">
                        <span className="block text-xl font-bold text-indigo-600 dark:text-indigo-400">
                            {displayedTotalItems}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                            Loaded Deals
                        </span>
                    </div>
                    <div className="flex-1 md:flex-initial p-4 rounded-2xl bg-teal-500/5 border border-teal-500/10 text-center">
                        <span className="block text-xl font-bold text-teal-600 dark:text-teal-400">
                            Safe
                        </span>
                        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                            Quad Delivery
                        </span>
                    </div>
                </div>
            </div>

            {/* Campus marketplace visual banner */}
            <section className="relative isolate overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-700 shadow-lg">
                <img
                    src="https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1800&q=85"
                    alt="Students collaborating on campus"
                    className="absolute inset-0 -z-20 h-full w-full object-cover"
                    loading="eager"
                />
                <div className="absolute inset-0 -z-10 bg-gradient-to-r from-slate-950/95 via-slate-950/75 to-indigo-950/35" />
                <div className="max-w-2xl px-6 py-10 md:px-10 md:py-14">
                    <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold text-indigo-100 backdrop-blur">
                        <span className="h-2 w-2 rounded-full bg-emerald-400" /> Made for campus life
                    </span>
                    <h2 className="mt-4 text-2xl font-black leading-tight text-white md:text-4xl">Good finds. Great people. <span className="text-indigo-300">Your campus.</span></h2>
                    <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-100 md:text-base">Find a second life for useful things, discover student deals, and coordinate your next handoff right here in your campus community.</p>
                    <div className="mt-6 flex flex-wrap gap-3">
                        <button onClick={() => navigate('/allproducts')} className="rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-slate-950 shadow-lg transition hover:-translate-y-0.5 hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">Explore listings →</button>
                        <button onClick={() => navigate('/additem')} className="rounded-xl border border-white/40 bg-white/10 px-5 py-3 text-sm font-bold text-white backdrop-blur transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">Sell something</button>
                    </div>
                </div>
            </section>

            {/* Quick Actions Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {actions.map((item, index) => (
                    <div
                        key={index}
                        onClick={() => navigate(item.path)}
                        className="!bg-white dark:!bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl flex items-center gap-4 cursor-pointer hover:shadow-md hover:-translate-y-0.5 transition duration-300 group"
                    >
                        <div
                            className="w-12 h-12 rounded-xl flex items-center justify-center text-xl transition-transform group-hover:scale-110"
                            style={{ background: item.bg, color: item.color }}
                        >
                            {item.icon}
                        </div>
                        <div>
                            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 transition group-hover:text-indigo-500">
                                {item.title}
                            </h3>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                Access fast
                            </p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Search and CTA */}
            <div className="space-y-4">
                <div className="flex flex-col md:flex-row gap-4 items-center">
                    <div className="relative flex-1 w-full">
                        <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-gray-400">
                            <FaSearch size={14} />
                        </span>
                        <input
                            value={search}
                            onChange={(e) => searchWithAI(e.target.value)}
                            className="w-full h-12 pl-12 pr-4 border border-slate-200 dark:border-slate-800 !bg-white dark:!bg-slate-900 text-slate-900 dark:text-slate-50 rounded-2xl text-sm focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-50 transition"
                            placeholder="Describe what you want... (e.g., 'physics textbook under 500')"
                        />
                    </div>
                    <button
                        onClick={() => navigate('/additem')}
                        className="w-full md:w-auto h-12 px-6 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-md shadow-indigo-100 dark:shadow-none flex items-center justify-center gap-2 whitespace-nowrap active:scale-95 transition"
                    >
                        <FaPlusCircle /> List a New Product
                    </button>
                </div>

                {loading && (
                    <div className="bg-indigo-500/5 border border-indigo-500/10 text-indigo-600 dark:text-indigo-400 px-4 py-3.5 rounded-2xl text-sm font-medium animate-pulse flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-indigo-500 animate-ping"></span>
                        Searching matching products...
                    </div>
                )}
            </div>

            {/* Category Pills */}
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
                {categories.map((cat) => (
                    <button
                        key={cat.key}
                        onClick={() => setSelectedCategory(cat.key)}
                        className={`px-4 py-2 rounded-full text-xs font-bold transition whitespace-nowrap border
                        ${selectedCategory === cat.key
                                ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm shadow-indigo-100 dark:shadow-none'
                                : '!bg-white dark:!bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:text-indigo-500 hover:border-indigo-300'
                            }`}
                    >
                        {cat.label}
                    </button>
                ))}
            </div>

            {/* Product Grid */}
            <div>
                {visibleItems.length === 0 && !loading ? (
                    <div className="text-center py-16 px-4 border border-dashed border-slate-200 dark:border-slate-800 !bg-white dark:!bg-slate-900 rounded-3xl max-w-md mx-auto">
                        <div className="w-16 h-16 rounded-full bg-indigo-50 dark:bg-indigo-950/20 text-indigo-500 flex items-center justify-center text-2xl mx-auto mb-4">
                            <FaInbox />
                        </div>
                        <h3 className="font-extrabold text-slate-900 dark:text-slate-50 text-lg mb-1">No products found</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-6">
                            We couldn't find any products matching your selection. Try browsing another category or clearing your search.
                        </p>
                        <button
                            onClick={() => { setSelectedCategory('ALL'); searchWithAI('') }}
                            className="px-4 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-full transition"
                        >
                            Reset Filters
                        </button>
                    </div>
                ) : (
                    <div className="space-y-8">
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                            {visibleItems.map((item) => (
                                <div
                                    key={item._id}
                                    onClick={() => navigate(`/item/${item._id}`)}
                                    className="!bg-white dark:!bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm hover:shadow-lg dark:hover:shadow-indigo-950/20 hover:-translate-y-1 transition duration-300 flex flex-col h-full group"
                                >
                                    <div className="relative overflow-hidden aspect-[4/3] bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
                                        <img
                                            src={item.coverImage}
                                            alt={item.title}
                                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                        />
                                        <span className="absolute top-3 left-3 text-[9px] font-extrabold tracking-wider bg-black/60 backdrop-blur-md text-white px-2 py-1 rounded-full uppercase">
                                            {item.category}
                                        </span>
                                    </div>

                                    <div className="p-4 flex flex-col justify-between flex-grow">
                                        <div>
                                            <div className="flex justify-between items-start gap-2 mb-1.5">
                                                <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 leading-snug group-hover:text-indigo-500 transition line-clamp-1">
                                                    {item.title}
                                                </h3>
                                                <p className="text-sm font-extrabold text-indigo-500 whitespace-nowrap">
                                                    ₹{item.price}
                                                </p>
                                            </div>
                                            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed mb-4">
                                                {item.description}
                                            </p>
                                        </div>

                                        <div className="flex justify-between items-center pt-3 border-t border-slate-200 dark:border-slate-800 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                                            <span className="flex items-center gap-1">
                                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                                Qty: {item.quantity}
                                            </span>
                                            <span>Active Listing</span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Numbered pagination */}
                        {displayedTotalPages > 1 && (
                            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-200 pt-5">
                                <p className="text-xs text-slate-500">
                                    Showing <strong>{(currentPage - 1) * LIMIT + 1}</strong>–<strong>{Math.min(currentPage * LIMIT, displayedTotalItems)}</strong> of <strong>{displayedTotalItems}</strong> products
                                </p>
                                <nav className="flex items-center gap-1.5" aria-label="Product pages">
                                    <button type="button" onClick={() => changePage(currentPage - 1)} disabled={currentPage === 1 || loading}
                                        className="h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-700 hover:border-orange-400 disabled:opacity-40 disabled:cursor-not-allowed">
                                        <FaChevronLeft className="inline mr-1" size={11}/> Previous
                                    </button>
                                    {Array.from({ length: displayedTotalPages }, (_, i) => i + 1)
                                        .filter(page => page === 1 || page === displayedTotalPages || Math.abs(page - currentPage) <= 1)
                                        .reduce((acc, page, index, arr) => {
                                            if (index > 0 && page - arr[index - 1] > 1) acc.push('ellipsis-' + page)
                                            acc.push(page)
                                            return acc
                                        }, [])
                                        .map(page => typeof page === 'string'
                                            ? <span key={page} className="px-1 text-slate-400">…</span>
                                            : <button key={page} type="button" onClick={() => changePage(page)} aria-current={currentPage === page ? 'page' : undefined}
                                                className={`h-10 min-w-10 rounded-xl border px-3 text-sm font-extrabold transition ${currentPage === page ? 'border-orange-600 bg-orange-600 text-white shadow-sm' : 'border-slate-200 bg-white text-slate-700 hover:border-orange-400 hover:text-orange-700'}`}>
                                                {page}
                                            </button>
                                        )}
                                    <button type="button" onClick={() => changePage(currentPage + 1)} disabled={currentPage === displayedTotalPages || loading}
                                        className="h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-700 hover:border-orange-400 disabled:opacity-40 disabled:cursor-not-allowed">
                                        Next <FaChevronRight className="inline ml-1" size={11}/>
                                    </button>
                                </nav>
                            </div>
                        )}
                        {displayedTotalPages <= 1 && displayedTotalItems > 0 && (
                            <p className="text-center text-xs text-slate-400 pt-3">Showing all {displayedTotalItems} products</p>
                        )}
                    </div>
                )}
            </div>
        </div>
    )
}

export default UserHome