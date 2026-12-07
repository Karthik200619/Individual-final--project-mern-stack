import React, { useEffect, useMemo, useState } from 'react'
import MapLocationPicker from './MapLocationPicker'
import axios from 'axios'
import { showToast } from '../utils/toast'
import { useParams, useNavigate } from 'react-router'
import {
    FaArrowLeft,
    FaArrowRight,
    FaMapMarkerAlt,
    FaMoneyBillWave,
    FaTruck,
    FaTag,
    FaSpinner,
    FaCheckCircle,
    FaBox,
    FaCreditCard,
    FaUniversity
} from 'react-icons/fa'

const API = 'https://individual-final-project-mern-stack.onrender.com'

const fieldClass = 'w-full h-11 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-50 rounded-xl px-3 outline-none text-sm focus:border-indigo-500'
const cardClass = 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 md:p-6 shadow-sm'

function BuyItem() {
    const { itemId } = useParams()
    const navigate = useNavigate()
    const [item, setItem] = useState(null)
    const [quantity, setQuantity] = useState(1)
    const [offerId, setOfferId] = useState('')
    const [negotiatedPrice, setNegotiatedPrice] = useState(null)
    const [deliveryType, setDeliveryType] = useState('pickup')
    const [meetupLocation, setMeetupLocation] = useState('')
    const [selectedCoordinates, setSelectedCoordinates] = useState(null)
    const [deliveryInstructions, setDeliveryInstructions] = useState('')
    const [locations, setLocations] = useState([])
    const [loading, setLoading] = useState(false)
    const [step, setStep] = useState(1)
    const [couponCode, setCouponCode] = useState('')
    const [discountPercentage, setDiscountPercentage] = useState(0)
    const [couponApplied, setCouponApplied] = useState(false)
    const [applyingCoupon, setApplyingCoupon] = useState(false)

    useEffect(() => {
        const queryParams = new URLSearchParams(window.location.search)
        const qtyParam = Number(queryParams.get('quantity'))
        const selectedOfferId = queryParams.get('offerId') || ''
        setOfferId(selectedOfferId)
        if (Number.isFinite(qtyParam) && qtyParam > 0) setQuantity(qtyParam)

        const getItem = async () => {
            try {
                const res = await axios.get(`${API}/user-api/item/${itemId}`, { withCredentials: true })
                const fetchedItem = res.data.payload
                setItem(fetchedItem)

                if (selectedOfferId) {
                    const offersRes = await axios.get(`${API}/user-api/offers/mine`, { withCredentials: true })
                    const acceptedOffer = (offersRes.data.payload || []).find(offer =>
                        offer._id === selectedOfferId &&
                        offer.status === 'accepted' &&
                        (offer.item?._id || offer.item) === itemId
                    )
                    if (!acceptedOffer) {
                        showToast('That offer is no longer accepted. Check your offers for the latest status.', 'error')
                        navigate('/offers')
                        return
                    }
                    setNegotiatedPrice(Number(acceptedOffer.offeredPrice))
                    setQuantity(Number(acceptedOffer.quantity))
                }

                const preferredLocations = fetchedItem.seller?.campus?.preferredDeliveryLocations || []
                const supportedLocations = preferredLocations.filter(loc =>
                    (loc.categorySupport || []).includes(fetchedItem.category)
                )
                setLocations(supportedLocations)
                if (supportedLocations.length) setMeetupLocation(supportedLocations[0].locationName)
            } catch (err) {
                console.error(err)
                showToast(err.response?.data?.message || 'Could not load this listing. Please try again.', 'error')
            }
        }
        getItem()
    }, [itemId, navigate])

    const unitPrice = negotiatedPrice ?? Number(item?.price || 0)
    const subtotal = unitPrice * quantity
    const discountAmount = Math.round((subtotal * discountPercentage) / 100)
    const finalTotal = subtotal - discountAmount

    const steps = [
        { number: 1, label: 'Order details', icon: FaBox },
        { number: 2, label: 'Delivery point', icon: FaMapMarkerAlt },
        { number: 3, label: 'Payment', icon: FaCreditCard }
    ]

    const applyCoupon = async () => {
        if (!couponCode.trim() || !item) return
        try {
            setApplyingCoupon(true)
            const res = await axios.post(`${API}/user-api/discount/apply`, {
                code: couponCode,
                itemId: item._id,
                subtotal
            }, { withCredentials: true })
            setDiscountPercentage(res.data.payload.discountPercentage)
            setCouponApplied(true)
            showToast(`Coupon applied! ${res.data.payload.discountPercentage}% discount applied.`, 'success')
        } catch (err) {
            showToast(err.response?.data?.message || 'Invalid coupon code', 'error')
            setDiscountPercentage(0)
            setCouponApplied(false)
        } finally {
            setApplyingCoupon(false)
        }
    }

    const continueToDelivery = () => {
        if (Number(item?.quantity) <= 0) { showToast('This item is out of stock and cannot be purchased.', 'error'); return }
        if (!Number.isInteger(quantity) || quantity < 1 || quantity > Number(item.quantity)) {
            showToast(`Choose a quantity between 1 and ${item.quantity}.`, 'error')
            return
        }
        setStep(2)
        window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    const continueToPayment = () => {
        if (!meetupLocation.trim()) {
            showToast('Choose or enter a meetup/delivery point first.', 'error')
            return
        }
        setStep(3)
        window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    const placeOrder = async () => {
        if (loading || Number(item?.quantity) <= 0 || quantity < 1 || quantity > Number(item?.quantity)) {
            showToast('This item is out of stock or the selected quantity is unavailable.', 'error')
            return
        }
        try {
            setLoading(true)
            await axios.post(`${API}/user-api/buyitem/${itemId}`, {
                quantity,
                offerId: offerId || undefined,
                deliveryType,
                meetupLocation,
                locationCoordinates: selectedCoordinates,
                paymentMethod: 'cash',
                deliveryInstructions,
                discountCode: couponApplied ? couponCode.toUpperCase().trim() : undefined
            }, { withCredentials: true })

            try {
                await axios.delete(`${API}/user-api/cart/remove/${itemId}`, { withCredentials: true })
            } catch (cartErr) {
                console.log('Cart item was not present or could not be removed:', cartErr.message)
            }

            showToast('Order placed! Payment is due in person at the meetup.', 'success')
            navigate('/orders')
        } catch (err) {
            console.error(err)
            showToast(err.response?.data?.message || 'Failed to place order', 'error')
        } finally {
            setLoading(false)
        }
    }

    if (!item) {
        return (
            <div className='min-h-screen flex items-center justify-center dark:bg-slate-950 text-slate-800 dark:text-slate-200'>
                <FaSpinner className="animate-spin text-indigo-600 text-3xl" />
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-[#f7f7f5] dark:bg-slate-950 text-slate-900 dark:text-slate-50 pb-10">
            <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
                <div className="max-w-7xl mx-auto px-4 md:px-7 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <button onClick={() => step > 1 ? setStep(step - 1) : navigate(-1)} className="w-10 h-10 rounded-full border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-800" aria-label="Go back"><FaArrowLeft /></button>
                        <div><h1 className="text-xl font-extrabold tracking-tight">CampusKart Checkout</h1><p className="text-xs text-slate-500">Review your item and complete your order</p></div>
                    </div>
                    <span className="hidden sm:inline-flex items-center gap-2 text-xs font-semibold text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-2 rounded-full"><FaCheckCircle /> Campus meetup checkout</span>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-4 md:px-7 py-6 md:py-8">
                <div className="grid grid-cols-1 lg:grid-cols-[250px_minmax(0,1fr)_320px] gap-5 xl:gap-7 items-start">
                    <aside className="space-y-4">
                        <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
                            <h2 className="font-extrabold mb-4">Your item</h2>
                            <div className="flex gap-3 items-center">
                                <img src={item.coverImage} alt={item.title} className="w-20 h-20 rounded-xl object-cover bg-slate-100" />
                                <div className="min-w-0"><p className="font-bold text-sm leading-snug">{item.title}</p><p className={`text-xs font-semibold mt-1 ${Number(item.quantity) > 0 ? "text-emerald-600" : "text-red-600"}`}>{Number(item.quantity) > 0 ? `In stock · ${item.quantity} available` : "Out of Stock"}</p><p className="font-extrabold mt-1">₹{unitPrice.toLocaleString('en-IN')}</p></div>
                            </div>
                            {negotiatedPrice !== null && <p className="mt-3 text-xs text-emerald-700 bg-emerald-50 dark:bg-emerald-950/30 rounded-lg p-2">Accepted offer price applied</p>}
                        </section>
                        <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
                            <h2 className="font-extrabold mb-3">Checkout steps</h2>
                            <div className="space-y-2">
                                {steps.map(({ number, label, icon: Icon }) => (
                                    <button key={number} type="button" onClick={() => number < step ? setStep(number) : number === step ? null : undefined} className={`w-full flex items-center gap-3 p-3 rounded-xl text-left transition ${step === number ? 'bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-900' : step > number ? 'bg-emerald-50 dark:bg-emerald-950/20' : 'bg-slate-50 dark:bg-slate-800/60'}`}>
                                        <span className={`w-8 h-8 rounded-full flex items-center justify-center ${step === number ? 'bg-orange-600 text-white' : step > number ? 'bg-emerald-600 text-white' : 'bg-white dark:bg-slate-700 text-slate-500'}`}>{step > number ? <FaCheckCircle size={14} /> : <Icon size={14} />}</span>
                                        <span className="text-sm font-bold">{label}</span>
                                    </button>
                                ))}
                            </div>
                        </section>
                    </aside>

                    <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                        <div className="p-5 md:p-7 border-b border-slate-100 dark:border-slate-800">
                            <p className="text-xs uppercase tracking-[.16em] font-bold text-orange-600">Step {step} of 3</p>
                            <h2 className="text-2xl font-extrabold mt-1">{step === 1 ? 'Order details' : step === 2 ? 'Delivery location' : 'Payment method'}</h2>
                            <p className="text-sm text-slate-500 mt-1">{step === 1 ? 'Choose the quantity and check your order total.' : step === 2 ? 'Choose where you and the seller will meet.' : 'Choose how you will pay the seller.'}</p>
                        </div>

                        {step === 1 && (
                            <div className="p-5 md:p-7 space-y-6">
                                <div className="flex flex-col sm:flex-row gap-5">
                                    <img src={item.coverImage} alt={item.title} className="w-full sm:w-44 h-48 sm:h-44 rounded-xl object-cover bg-slate-100" />
                                    <div className="flex-1 flex flex-col justify-center">
                                        <h3 className="text-xl font-extrabold">{item.title}</h3>
                                        <p className="text-sm text-slate-500 mt-2">Seller: {item.seller?.name || item.seller?.username || 'CampusKart seller'}</p>
                                        <p className={`text-sm font-semibold mt-1 ${Number(item.quantity) > 0 ? "text-emerald-600" : "text-red-600"}`}>{Number(item.quantity) > 0 ? "In Stock" : "Out of Stock"}</p>
                                        <p className="text-2xl font-extrabold mt-3">₹{unitPrice.toLocaleString('en-IN')}</p>
                                    </div>
                                </div>
                                <div className="border-t border-slate-100 dark:border-slate-800 pt-5">
                                    <div className="flex items-center justify-between gap-4"><div><h3 className="font-bold">Quantity</h3><p className="text-xs text-slate-500 mt-1">Select up to {item.quantity} available</p></div>
                                        <div className="flex items-center gap-3"><button type="button" onClick={() => setQuantity(q => Math.max(1, q - 1))} className="w-10 h-10 rounded-lg border border-slate-200 dark:border-slate-700 font-bold">−</button><span className="font-extrabold w-5 text-center">{quantity}</span><button type="button" onClick={() => setQuantity(q => Math.min(Number(item.quantity), q + 1))} disabled={quantity >= Number(item.quantity)} className="w-10 h-10 rounded-lg border border-slate-200 dark:border-slate-700 font-bold disabled:opacity-40">+</button></div>
                                    </div>
                                </div>
                                <div className="border-t border-slate-100 dark:border-slate-800 pt-5 space-y-3">
                                    <label className="block font-bold text-sm"><FaTag className="inline text-orange-600 mr-2" />Discount code</label>
                                    <div className="flex gap-2"><input value={couponCode} onChange={e => setCouponCode(e.target.value)} disabled={couponApplied} placeholder="Enter coupon code" className={fieldClass + ' uppercase'} />{couponApplied ? <button type="button" onClick={() => { setCouponApplied(false); setDiscountPercentage(0); setCouponCode('') }} className="px-4 rounded-xl bg-red-50 text-red-600 text-sm font-bold">Remove</button> : <button type="button" onClick={applyCoupon} disabled={applyingCoupon || !couponCode.trim()} className="px-4 rounded-xl bg-orange-600 text-white text-sm font-bold disabled:opacity-50">{applyingCoupon ? 'Applying…' : 'Apply'}</button>}</div>
                                </div>
                                <button onClick={continueToDelivery} disabled={Number(item.quantity) <= 0} className="w-full h-12 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold flex items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-40">{Number(item.quantity) <= 0 ? "Out of Stock" : <>Continue to delivery <FaArrowRight /></>}</button>
                            </div>
                        )}

                        {step === 2 && (
                            <div className="p-5 md:p-7 space-y-5">
                                <div><label className="block text-sm font-bold mb-2"><FaTruck className="inline mr-2 text-orange-600" />Fulfilment option</label><div className="grid sm:grid-cols-2 gap-3">{[{ value: 'pickup', label: 'Self pickup', desc: 'Meet the seller at a campus point' }, { value: 'campus_delivery', label: 'Campus delivery', desc: 'Ask the seller to bring it to you' }].map(option => <button key={option.value} type="button" onClick={() => setDeliveryType(option.value)} className={`text-left p-4 rounded-xl border ${deliveryType === option.value ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/30' : 'border-slate-200 dark:border-slate-700'}`}><span className="block font-bold">{option.label}</span><span className="text-xs text-slate-500">{option.desc}</span></button>)}</div></div>
                                <div><label className="block text-sm font-bold mb-2"><FaMapMarkerAlt className="inline mr-2 text-orange-600" />Meetup / delivery point</label>{locations.length > 0 ? <select value={meetupLocation} onChange={e => setMeetupLocation(e.target.value)} className={fieldClass}>{locations.map((loc, index) => <option key={index} value={loc.locationName}>{loc.locationName}</option>)}<option value="other">Enter another point</option></select> : null}{(!locations.length || meetupLocation === 'other') && <input value={meetupLocation === 'other' ? '' : meetupLocation} onChange={e => setMeetupLocation(e.target.value)} placeholder="e.g. Main library entrance, Block A" className={fieldClass} />}</div>
                                <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-3"><div><h3 className="font-bold">Pin the exact point (optional)</h3><p className="text-xs text-slate-500 mt-1">Help the seller find your meetup spot.</p></div><MapLocationPicker selectedLocation={selectedCoordinates} onSelect={({ lat, lng, address }) => { setSelectedCoordinates({ lat, lng }); setMeetupLocation(address) }} />{selectedCoordinates && <p className="text-xs text-orange-700">Pinned: {meetupLocation} <button type="button" onClick={() => setSelectedCoordinates(null)} className="underline font-bold ml-2">Clear pin</button></p>}</div>
                                <div><label className="block text-sm font-bold mb-2">Instructions for seller (optional)</label><textarea rows="3" value={deliveryInstructions} onChange={e => setDeliveryInstructions(e.target.value)} placeholder="Add a landmark or preferred time…" className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 text-sm outline-none focus:border-orange-500" /></div>
                                <div className="flex gap-3"><button onClick={() => setStep(1)} className="h-12 px-5 rounded-xl border border-slate-200 dark:border-slate-700 font-bold">Back</button><button onClick={continueToPayment} className="h-12 flex-1 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold">Continue to payment <FaArrowRight className="inline ml-2" /></button></div>
                            </div>
                        )}

                        {step === 3 && (
                            <div className="p-5 md:p-7 space-y-5">
                                <div className="rounded-xl border-2 border-orange-500 bg-orange-50 dark:bg-orange-950/20 p-4 flex gap-3"><span className="w-10 h-10 rounded-xl bg-orange-100 dark:bg-orange-900/50 flex items-center justify-center text-orange-700"><FaMoneyBillWave /></span><div className="flex-1"><p className="font-extrabold">Cash at meetup</p><p className="text-xs text-slate-600 dark:text-slate-300 mt-1">Pay the seller in person when you receive your item.</p><span className="inline-block mt-2 text-[10px] font-extrabold tracking-wide text-emerald-700">AVAILABLE NOW</span></div><FaCheckCircle className="text-orange-600 mt-1" /></div>
                                <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 opacity-70"><div className="flex items-center gap-3"><FaCreditCard className="text-xl" /><div><p className="font-bold text-sm">UPI / Card payments</p><p className="text-xs text-slate-500">Online payment integration is not connected yet.</p></div></div><span className="text-[10px] font-bold text-amber-600 mt-3 inline-block">COMING SOON</span></div>
                                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-4"><p className="font-bold">Meetup details</p><p className="text-sm text-slate-600 dark:text-slate-300 mt-2"><FaMapMarkerAlt className="inline mr-2 text-orange-600" />{meetupLocation} · {deliveryType === 'pickup' ? 'Self pickup' : 'Campus delivery'}</p></div>
                                <p className="text-xs text-slate-500">No card or UPI details are collected. No online payment is simulated.</p>
                                <div className="flex gap-3"><button onClick={() => setStep(2)} disabled={loading} className="h-12 px-5 rounded-xl border border-slate-200 dark:border-slate-700 font-bold">Back</button><button onClick={placeOrder} disabled={loading || Number(item.quantity) <= 0 || quantity > Number(item.quantity)} className="h-12 flex-1 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold disabled:opacity-60">{loading ? <><FaSpinner className="inline animate-spin mr-2" />Placing order…</> : Number(item.quantity) <= 0 ? 'Out of Stock' : <>Place order · ₹{finalTotal.toLocaleString('en-IN')}</>}</button></div>
                            </div>
                        )}
                    </section>

                    <aside className="space-y-4 lg:sticky lg:top-6">
                        <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
                            <h2 className="font-extrabold text-lg">Order info</h2>
                            <div className="flex justify-between gap-3 text-sm text-slate-500 mt-5"><span>Subtotal ({quantity} item{quantity === 1 ? '' : 's'})</span><span className="font-semibold text-slate-900 dark:text-white">₹{subtotal.toLocaleString('en-IN')}</span></div>
                            {couponApplied && <div className="flex justify-between gap-3 text-sm text-emerald-600 mt-3"><span>Discount ({discountPercentage}%)</span><span>−₹{discountAmount.toLocaleString('en-IN')}</span></div>}
                            <div className="flex justify-between gap-3 text-sm text-slate-500 mt-3"><span>Meetup / delivery fee</span><span className="font-semibold text-emerald-600">₹0.00</span></div>
                            <div className="border-t border-slate-100 dark:border-slate-800 mt-5 pt-4 flex items-end justify-between"><div><p className="text-xs text-slate-500">Total payment</p><p className="text-2xl font-extrabold mt-1">₹{finalTotal.toLocaleString('en-IN')}</p></div><span className="text-[10px] font-bold text-orange-700 bg-orange-50 dark:bg-orange-950/40 px-2 py-1 rounded-full">PAY AT MEETUP</span></div>
                        </section>
                        <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
                            <h3 className="font-extrabold">Delivery location</h3>
                            <div className="flex items-start gap-3 mt-3"><span className="w-9 h-9 shrink-0 rounded-lg bg-orange-50 dark:bg-orange-950/40 text-orange-600 flex items-center justify-center"><FaMapMarkerAlt /></span><div className="min-w-0"><p className="text-sm font-semibold break-words">{meetupLocation || 'Choose a meetup point'}</p><p className="text-xs text-slate-500 mt-1">{deliveryType === 'pickup' ? 'Self pickup' : 'Campus delivery'}</p></div></div>
                            {step === 1 && <button type="button" onClick={() => setStep(2)} className="text-xs font-bold text-orange-600 mt-3">Add delivery details <FaArrowRight className="inline ml-1" /></button>}
                        </section>
                        <div className="flex items-center gap-2 text-xs text-slate-500 px-1"><FaCheckCircle className="text-emerald-600" /> You pay the seller directly at the meetup.</div>
                    </aside>
                </div>
            </main>
        </div>
    )

}

export default BuyItem
