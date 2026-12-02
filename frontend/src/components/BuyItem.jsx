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
        if (loading) return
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
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-50 pb-12">
            <header className="sticky top-0 z-40 bg-white/90 dark:bg-slate-900/90 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 md:px-6 py-4">
                <div className="max-w-4xl mx-auto flex items-center gap-3">
                    <button onClick={() => step > 1 ? setStep(step - 1) : navigate(-1)} className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Go back">
                        <FaArrowLeft />
                    </button>
                    <div>
                        <h1 className="font-extrabold text-lg">Checkout</h1>
                        <p className="text-xs text-slate-500 dark:text-slate-400">A simple, secure CampusKart checkout</p>
                    </div>
                </div>
            </header>

            <main className="max-w-4xl mx-auto p-4 md:p-6 space-y-6">
                <nav className="grid grid-cols-3 gap-2" aria-label="Checkout progress">
                    {steps.map(({ number, label, icon: Icon }) => (
                        <div key={number} className={`rounded-2xl border p-3 flex items-center gap-2 ${step === number ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40' : step > number ? 'border-emerald-300 bg-emerald-50 dark:bg-emerald-950/20' : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'}`}>
                            <span className={`w-8 h-8 shrink-0 rounded-full flex items-center justify-center ${step > number ? 'bg-emerald-600 text-white' : step === number ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>
                                {step > number ? <FaCheckCircle size={14} /> : <Icon size={14} />}
                            </span>
                            <span className="min-w-0">
                                <span className="block text-[10px] text-slate-500">STEP {number}</span>
                                <span className="block text-xs md:text-sm font-bold truncate">{label}</span>
                            </span>
                        </div>
                    ))}
                </nav>

                <section className={cardClass}>
                    <div className="flex gap-4 items-center">
                        <img src={item.coverImage} alt={item.title} className="w-20 h-20 md:w-24 md:h-24 rounded-2xl object-cover border border-slate-200 dark:border-slate-700" />
                        <div className="min-w-0 flex-1">
                            <h2 className="font-extrabold truncate">{item.title}</h2>
                            <p className="text-sm text-slate-500 mt-1">₹{unitPrice.toLocaleString('en-IN')} per item</p>
                            <p className="text-xs text-slate-400 mt-1">{item.quantity} available</p>
                            {negotiatedPrice !== null && <p className="text-[11px] font-bold text-emerald-600 mt-1">Accepted offer price applied</p>}
                        </div>
                    </div>
                </section>

                {step === 1 && (
                    <section className={cardClass + ' space-y-5'}>
                        <div>
                            <h2 className="text-xl font-extrabold">Choose your quantity</h2>
                            <p className="text-sm text-slate-500 mt-1">Select how many units you want to order.</p>
                        </div>
                        <div className="flex items-center justify-between gap-4 rounded-2xl bg-slate-50 dark:bg-slate-950 p-4">
                            <div>
                                <p className="font-bold">Quantity</p>
                                <p className="text-xs text-slate-500">Maximum {item.quantity} available</p>
                            </div>
                            <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
                                <button type="button" onClick={() => setQuantity(q => Math.max(1, q - 1))} className="w-11 h-11 font-bold hover:bg-slate-200 dark:hover:bg-slate-800" aria-label="Decrease quantity">−</button>
                                <span className="w-12 text-center font-extrabold tabular-nums">{quantity}</span>
                                <button type="button" onClick={() => setQuantity(q => Math.min(Number(item.quantity), q + 1))} className="w-11 h-11 font-bold hover:bg-slate-200 dark:hover:bg-slate-800" aria-label="Increase quantity" disabled={quantity >= Number(item.quantity)}>+</button>
                            </div>
                        </div>

                        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                            <label className="flex items-center gap-2 text-sm font-bold"><FaTag className="text-indigo-500" /> Have a coupon?</label>
                            <div className="flex gap-2">
                                <input value={couponCode} onChange={e => setCouponCode(e.target.value)} disabled={couponApplied} placeholder="Enter coupon code" className={fieldClass + ' uppercase'} />
                                {couponApplied ? (
                                    <button type="button" onClick={() => { setCouponApplied(false); setDiscountPercentage(0); setCouponCode('') }} className="px-4 rounded-xl bg-red-50 text-red-600 text-sm font-bold">Remove</button>
                                ) : (
                                    <button type="button" onClick={applyCoupon} disabled={applyingCoupon || !couponCode.trim()} className="px-4 rounded-xl bg-indigo-600 text-white text-sm font-bold disabled:opacity-50">{applyingCoupon ? 'Applying…' : 'Apply'}</button>
                                )}
                            </div>
                        </div>

                        <div className="space-y-2 border-t border-slate-100 dark:border-slate-800 pt-4">
                            <div className="flex justify-between text-sm text-slate-500"><span>Subtotal ({quantity} × ₹{unitPrice})</span><span>₹{subtotal.toLocaleString('en-IN')}</span></div>
                            {couponApplied && <div className="flex justify-between text-sm text-emerald-600"><span>Discount ({discountPercentage}%)</span><span>−₹{discountAmount.toLocaleString('en-IN')}</span></div>}
                            <div className="flex justify-between font-extrabold text-lg"><span>Total</span><span className="text-indigo-600">₹{finalTotal.toLocaleString('en-IN')}</span></div>
                        </div>
                        <button onClick={continueToDelivery} className="w-full h-12 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center justify-center gap-2">Continue to delivery <FaArrowRight /></button>
                    </section>
                )}

                {step === 2 && (
                    <section className={cardClass + ' space-y-5'}>
                        <div>
                            <h2 className="text-xl font-extrabold">Where should you meet?</h2>
                            <p className="text-sm text-slate-500 mt-1">Choose a campus meetup point or arrange a campus delivery.</p>
                        </div>
                        <div>
                            <label className="block text-sm font-bold mb-2"><FaTruck className="inline mr-2 text-indigo-500" />Fulfilment option</label>
                            <div className="grid sm:grid-cols-2 gap-3">
                                {[{ value: 'pickup', label: 'Self pickup', desc: 'Meet the seller at an agreed campus point' }, { value: 'campus_delivery', label: 'Campus delivery', desc: 'Ask the seller to bring it to your location' }].map(option => (
                                    <button key={option.value} type="button" onClick={() => setDeliveryType(option.value)} className={`text-left p-4 rounded-2xl border ${deliveryType === option.value ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40 ring-2 ring-indigo-500/10' : 'border-slate-200 dark:border-slate-700'}`}>
                                        <span className="block font-bold">{option.label}</span><span className="block text-xs text-slate-500 mt-1">{option.desc}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-bold mb-2"><FaMapMarkerAlt className="inline mr-2 text-indigo-500" />Meetup / delivery point</label>
                            {locations.length > 0 ? (
                                <select value={meetupLocation} onChange={e => setMeetupLocation(e.target.value)} className={fieldClass}>
                                    {locations.map((loc, index) => <option key={index} value={loc.locationName}>{loc.locationName}</option>)}
                                    <option value="other">Enter another point</option>
                                </select>
                            ) : null}
                            {(!locations.length || meetupLocation === 'other') && (
                                <input value={meetupLocation === 'other' ? '' : meetupLocation} onChange={e => setMeetupLocation(e.target.value)} placeholder="e.g. Main library entrance, Block A" className={fieldClass} />
                            )}
                        </div>
                        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                            <div><h3 className="font-bold">Pin the exact point (optional)</h3><p className="text-xs text-slate-500 mt-1">The pin helps the seller find you easily.</p></div>
                            <MapLocationPicker selectedLocation={selectedCoordinates} onSelect={({ lat, lng, address }) => { setSelectedCoordinates({ lat, lng }); setMeetupLocation(address) }} />
                            {selectedCoordinates && <div className="text-xs text-indigo-600 dark:text-indigo-300">Pinned: {meetupLocation} ({selectedCoordinates.lat}, {selectedCoordinates.lng}) <button type="button" onClick={() => setSelectedCoordinates(null)} className="underline font-bold ml-2">Clear pin</button></div>}
                        </div>
                        <div>
                            <label className="block text-sm font-bold mb-2">Instructions for the seller (optional)</label>
                            <textarea rows="3" value={deliveryInstructions} onChange={e => setDeliveryInstructions(e.target.value)} placeholder="Add a landmark, preferred time, or other useful details…" className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 text-sm outline-none focus:border-indigo-500" />
                        </div>
                        <div className="flex gap-3">
                            <button onClick={() => setStep(1)} className="h-12 px-5 rounded-xl border border-slate-200 dark:border-slate-700 font-bold">Back</button>
                            <button onClick={continueToPayment} className="h-12 flex-1 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center justify-center gap-2">Continue to payment <FaArrowRight /></button>
                        </div>
                    </section>
                )}

                {step === 3 && (
                    <section className={cardClass + ' space-y-5'}>
                        <div>
                            <h2 className="text-xl font-extrabold">Payment method</h2>
                            <p className="text-sm text-slate-500 mt-1">Choose how you plan to pay for this order.</p>
                        </div>
                        <div className="rounded-2xl border-2 border-emerald-500 bg-emerald-50 dark:bg-emerald-950/20 p-4 flex gap-3">
                            <span className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/50 flex items-center justify-center text-emerald-700"><FaMoneyBillWave /></span>
                            <div className="flex-1"><p className="font-extrabold">Pay at meetup (Cash)</p><p className="text-xs text-slate-600 dark:text-slate-300 mt-1">Place your order now and pay the seller in person when you receive the item.</p><span className="inline-block mt-2 text-[10px] font-extrabold tracking-wide text-emerald-700 dark:text-emerald-300">AVAILABLE NOW</span></div>
                            <FaCheckCircle className="text-emerald-600 mt-1" />
                        </div>
                        <div className="space-y-3">
                            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Online payment options</p>
                            <div className="grid sm:grid-cols-2 gap-3">
                                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 opacity-60"><div className="flex items-center gap-3"><FaUniversity className="text-xl" /><div><p className="font-bold text-sm">UPI</p><p className="text-xs text-slate-500">Google Pay, PhonePe, Paytm</p></div></div><span className="text-[10px] font-bold text-amber-600 mt-3 inline-block">COMING SOON</span></div>
                                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 opacity-60"><div className="flex items-center gap-3"><FaCreditCard className="text-xl" /><div><p className="font-bold text-sm">Credit / Debit card</p><p className="text-xs text-slate-500">Visa, Mastercard and RuPay</p></div></div><span className="text-[10px] font-bold text-amber-600 mt-3 inline-block">COMING SOON</span></div>
                            </div>
                        </div>
                        <div className="rounded-2xl bg-slate-50 dark:bg-slate-950 p-4 space-y-2">
                            <h3 className="font-extrabold">Order summary</h3>
                            <div className="flex justify-between text-sm text-slate-500"><span>{item.title} × {quantity}</span><span>₹{subtotal.toLocaleString('en-IN')}</span></div>
                            {couponApplied && <div className="flex justify-between text-sm text-emerald-600"><span>Coupon discount</span><span>−₹{discountAmount.toLocaleString('en-IN')}</span></div>}
                            <div className="flex justify-between border-t border-slate-200 dark:border-slate-800 pt-3 font-extrabold text-lg"><span>Total due at meetup</span><span className="text-indigo-600">₹{finalTotal.toLocaleString('en-IN')}</span></div>
                            <div className="text-xs text-slate-500 pt-1"><FaMapMarkerAlt className="inline mr-1" />{meetupLocation} · {deliveryType === 'pickup' ? 'Self pickup' : 'Campus delivery'}</div>
                        </div>
                        <div className="rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/20 p-3 text-xs text-amber-800 dark:text-amber-200">Online payments are not connected yet. No card or UPI details are requested and no online payment will be simulated. You can complete this demo order with payment at meetup.</div>
                        <div className="flex gap-3">
                            <button onClick={() => setStep(2)} disabled={loading} className="h-12 px-5 rounded-xl border border-slate-200 dark:border-slate-700 font-bold">Back</button>
                            <button onClick={placeOrder} disabled={loading} className="h-12 flex-1 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center justify-center gap-2 disabled:opacity-60">
                                {loading ? <><FaSpinner className="animate-spin" /> Placing order…</> : <>Place order · ₹{finalTotal.toLocaleString('en-IN')}</>}
                            </button>
                        </div>
                    </section>
                )}
            </main>
        </div>
    )
}

export default BuyItem
