import { useState, useEffect, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  MapPin,
  Package,
  Truck,
  CheckCircle2,
  Calendar,
  CreditCard,
  AlertCircle,
  RefreshCw,
  Plus,
  Bike,
  Clock,
} from 'lucide-react';
import { useDispatch } from 'react-redux';
import { apiClient, getApiErrorMessage } from '../../api/client';
import { NormalizedDeliveryOption, SavedAddress, UnifiedQuoteGroup } from '../../types';
import { addToast, setCartCount } from '../../store/uiSlice';
import { useLogisticsConfig } from '../../hooks/useLogisticsConfig';
import { ConfirmDialog } from '../../components/ConfirmDialog';

type PreferenceMode = 'RECOMMENDED' | 'CHEAPEST' | 'FASTEST' | 'ALL';

export function CheckoutPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const { data: logisticsConfig } = useLogisticsConfig();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedAddress, setSelectedAddress] = useState<SavedAddress | null>(null);
  const [showNewAddressForm, setShowNewAddressForm] = useState(false);
  const [newAddr, setNewAddr] = useState({
    label: 'Delivery Address',
    contactName: '',
    phone: '',
    addressLine1: '',
    addressLine2: '',
    landmark: '',
    city: '',
    state: 'West Bengal',
    pincode: '',
    latitude: '' as string | number,
    longitude: '' as string | number,
  });

  const [paymentMethod, setPaymentMethod] = useState<'PREPAID_MOCK' | 'COD_MOCK'>('PREPAID_MOCK');
  const [quotes, setQuotes] = useState<UnifiedQuoteGroup[]>([]);
  const [loadingQuotes, setLoadingQuotes] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [preferenceMode, setPreferenceMode] = useState<PreferenceMode>('RECOMMENDED');
  const [preferredDate, setPreferredDate] = useState<string>('');
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [idempotencyKey] = useState(() => `chk-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
  const [liveConfirmOpen, setLiveConfirmOpen] = useState(false);

  const { data: addressesData } = useQuery({
    queryKey: ['addresses'],
    queryFn: async () => {
      const res = await apiClient.get('/addresses');
      return res.data.data.addresses as SavedAddress[];
    },
  });

  const { data: cartData, isLoading: loadingCart } = useQuery({
    queryKey: ['cart'],
    queryFn: async () => {
      const res = await apiClient.get('/cart');
      return res.data.data as {
        sellerGroups: Array<{
          groupKey: string;
          sellerId: string;
          sellerName: string;
          pickupAddressId: string;
          pickupCity: string;
          pickupState: string;
          pickupPincode: string;
          groupSubtotal: number;
          parcelDetails: {
            weightGrams: number;
            weightKg: number;
            lengthCm: number;
            breadthCm: number;
            heightCm: number;
            declaredValue: number;
          };
          items: Array<{
            productId: { _id: string; title: string; price: number };
            quantity: number;
          }>;
        }>;
        subtotal: number;
        totalItems: number;
      };
    },
  });

  useEffect(() => {
    if (addressesData && addressesData.length > 0 && !selectedAddress) {
      const def = addressesData.find((a) => a.isDefault) || addressesData[0];
      setSelectedAddress(def);
    }
  }, [addressesData, selectedAddress]);

  const handleGeocodeNewAddr = async () => {
    if (!newAddr.pincode || !newAddr.city) return;
    try {
      const res = await apiClient.post('/locations/geocode', {
        addressLine1: newAddr.addressLine1 || newAddr.city,
        city: newAddr.city,
        state: newAddr.state,
        pincode: newAddr.pincode,
        landmark: newAddr.landmark,
      });
      if (res.data.data.found) {
        setNewAddr((prev) => ({
          ...prev,
          latitude: res.data.data.latitude,
          longitude: res.data.data.longitude,
        }));
        dispatch(addToast({ type: 'success', message: 'Coordinates verified for locality' }));
      } else {
        dispatch(addToast({ type: 'info', message: res.data.data.notes }));
      }
    } catch (err) {
      dispatch(addToast({ type: 'error', message: getApiErrorMessage(err) }));
    }
  };

  const handleSaveNewAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: Record<string, unknown> = {
        ...newAddr,
        isDefault: true,
      };
      if (newAddr.latitude !== '' && newAddr.longitude !== '') {
        payload.latitude = Number(newAddr.latitude);
        payload.longitude = Number(newAddr.longitude);
        payload.geocodingStatus = 'verified';
      } else {
        delete payload.latitude;
        delete payload.longitude;
      }
      const res = await apiClient.post('/addresses', payload);
      queryClient.invalidateQueries({ queryKey: ['addresses'] });
      setSelectedAddress(res.data.data.address);
      setShowNewAddressForm(false);
      dispatch(addToast({ type: 'success', message: 'Delivery address saved' }));
    } catch (err) {
      dispatch(addToast({ type: 'error', message: getApiErrorMessage(err) }));
    }
  };

  const fetchQuotes = async (overridePayment?: 'PREPAID_MOCK' | 'COD_MOCK') => {
    if (!selectedAddress || !cartData?.sellerGroups.length) return;
    setLoadingQuotes(true);
    setQuoteError(null);
    const activePayment = overridePayment || paymentMethod;

    try {
      const res = await apiClient.post('/logistics/delivery-options', {
        deliveryAddress: {
          addressLine1: selectedAddress.addressLine1,
          city: selectedAddress.city,
          state: selectedAddress.state,
          pincode: selectedAddress.pincode,
          latitude: selectedAddress.latitude ?? null,
          longitude: selectedAddress.longitude ?? null,
        },
        paymentMethod: activePayment.includes('COD') ? 'COD' : 'PREPAID',
        groups: cartData.sellerGroups.map((g) => ({
          sellerId: g.sellerId,
          pickupAddressId: g.pickupAddressId,
          items: g.items.map((i) => ({
            productId: i.productId._id,
            quantity: i.quantity,
          })),
        })),
      });

      const fetchedQuotes = res.data.data.quotes as UnifiedQuoteGroup[];
      setQuotes(fetchedQuotes);

      const nextSelected: Record<string, string> = {};
      for (const q of fetchedQuotes) {
        if (q.options.length > 0) {
          const rec =
            q.options.find((o) => o.recommendationTags.includes('RECOMMENDED')) || q.options[0];
          nextSelected[q.unifiedQuoteId] = rec.quoteId;
        }
      }
      setSelectedOptions(nextSelected);
      setStep(2);
    } catch (err) {
      setQuoteError(getApiErrorMessage(err));
      dispatch(addToast({ type: 'error', message: getApiErrorMessage(err) }));
    } finally {
      setLoadingQuotes(false);
    }
  };

  const sortOptions = (options: NormalizedDeliveryOption[]): NormalizedDeliveryOption[] => {
    if (preferenceMode === 'CHEAPEST') {
      return [...options].sort((a, b) => a.estimatedChargePaise - b.estimatedChargePaise);
    }
    if (preferenceMode === 'FASTEST') {
      return [...options].sort(
        (a, b) =>
          (a.estimatedTotalMinutes ?? 99999) - (b.estimatedTotalMinutes ?? 99999) ||
          a.estimatedChargePaise - b.estimatedChargePaise
      );
    }
    if (preferenceMode === 'RECOMMENDED') {
      return [...options].sort((a, b) => {
        const aRec = a.recommendationTags.includes('RECOMMENDED') ? 1 : 0;
        const bRec = b.recommendationTags.includes('RECOMMENDED') ? 1 : 0;
        if (aRec !== bRec) return bRec - aRec;
        return a.estimatedChargePaise - b.estimatedChargePaise;
      });
    }
    return options;
  };

  const totalShippingInr = useMemo(() => {
    const totalPaise = quotes.reduce((sum, q) => {
      const optId = selectedOptions[q.unifiedQuoteId];
      const opt = q.options.find((x) => x.quoteId === optId);
      return sum + (opt?.estimatedChargePaise || 0);
    }, 0);
    return Math.round(totalPaise / 100);
  }, [quotes, selectedOptions]);

  const allServiceableAndSelected = useMemo(() => {
    if (quotes.length === 0) return false;
    return quotes.every((q) => q.serviceable && Boolean(selectedOptions[q.unifiedQuoteId]));
  }, [quotes, selectedOptions]);

  const submitOrder = async () => {
    if (!selectedAddress || !cartData) return;
    setSubmittingOrder(true);
    try {
      const res = await apiClient.post('/orders', {
        idempotencyKey,
        paymentMethod,
        deliveryAddress: {
          contactName: selectedAddress.contactName,
          phone: selectedAddress.phone,
          addressLine1: selectedAddress.addressLine1,
          addressLine2: selectedAddress.addressLine2,
          landmark: selectedAddress.landmark,
          city: selectedAddress.city,
          state: selectedAddress.state,
          pincode: selectedAddress.pincode,
          country: 'India',
          latitude: selectedAddress.latitude,
          longitude: selectedAddress.longitude,
        },
        fulfillments: quotes.map((q) => {
          const group = cartData.sellerGroups.find(
            (g) => g.sellerId === q.sellerId && g.pickupAddressId === q.pickupAddressId
          )!;
          return {
            sellerId: q.sellerId,
            pickupAddressId: q.pickupAddressId,
            unifiedQuoteId: q.unifiedQuoteId,
            selectedOptionQuoteId: selectedOptions[q.unifiedQuoteId],
            items: group.items.map((i) => ({
              productId: i.productId._id,
              quantity: i.quantity,
            })),
          };
        }),
        clearCart: true,
      });

      dispatch(setCartCount(0));
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      dispatch(addToast({ type: 'success', message: 'Order placed successfully!' }));
      navigate(`/orders/${res.data.data.order._id}`);
    } catch (err) {
      const msg = getApiErrorMessage(err);
      dispatch(addToast({ type: 'error', message: msg }));
      if (msg.toLowerCase().includes('expired')) {
        await fetchQuotes();
      }
    } finally {
      setSubmittingOrder(false);
    }
  };

  const handleConfirmClick = () => {
    if (
      logisticsConfig?.shiprocketMode === 'live_write' ||
      logisticsConfig?.porterMode === 'live_write'
    ) {
      setLiveConfirmOpen(true);
    } else {
      submitOrder();
    }
  };

  if (loadingCart) {
    return <div className="max-w-6xl mx-auto p-8 text-slate-500">Loading checkout...</div>;
  }

  if (!cartData?.sellerGroups.length) {
    return (
      <div className="max-w-3xl mx-auto p-10 text-center bg-white rounded-2xl border border-slate-200 mt-8">
        <p className="text-slate-600 mb-4">Your cart is empty.</p>
        <button
          onClick={() => navigate('/')}
          className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium"
        >
          Browse Books
        </button>
      </div>
    );
  }

  const grandTotal = (cartData.subtotal || 0) + totalShippingInr;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Hybrid Multi-Vendor Checkout</h1>

      {/* Stepper */}
      <div className="flex items-center gap-2 mb-8 text-xs sm:text-sm font-medium">
        <button
          onClick={() => setStep(1)}
          className={`px-3.5 py-2 rounded-lg border ${
            step === 1 ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-700 border-slate-200'
          }`}
        >
          1. Delivery Address
        </button>
        <span className="text-slate-400">→</span>
        <button
          onClick={() => quotes.length > 0 && setStep(2)}
          disabled={quotes.length === 0}
          className={`px-3.5 py-2 rounded-lg border disabled:opacity-50 ${
            step === 2 ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-700 border-slate-200'
          }`}
        >
          2. Express &amp; Standard Delivery
        </button>
        <span className="text-slate-400">→</span>
        <button
          onClick={() => allServiceableAndSelected && setStep(3)}
          disabled={!allServiceableAndSelected}
          className={`px-3.5 py-2 rounded-lg border disabled:opacity-50 ${
            step === 3 ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-700 border-slate-200'
          }`}
        >
          3. Payment &amp; Confirm
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-6">
          {/* STEP 1 */}
          {step === 1 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-indigo-600" />
                  <span>Select Delivery Address</span>
                </h2>
                <button
                  onClick={() => setShowNewAddressForm(!showNewAddressForm)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add New Address</span>
                </button>
              </div>

              {showNewAddressForm && (
                <form onSubmit={handleSaveNewAddress} className="mb-6 p-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <input
                    required
                    placeholder="Contact Name"
                    value={newAddr.contactName}
                    onChange={(e) => setNewAddr({ ...newAddr, contactName: e.target.value })}
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  />
                  <input
                    required
                    placeholder="10-digit Mobile"
                    value={newAddr.phone}
                    onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })}
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  />
                  <input
                    required
                    placeholder="Address Line 1"
                    value={newAddr.addressLine1}
                    onChange={(e) => setNewAddr({ ...newAddr, addressLine1: e.target.value })}
                    className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  />
                  <input
                    placeholder="Landmark (optional)"
                    value={newAddr.landmark}
                    onChange={(e) => setNewAddr({ ...newAddr, landmark: e.target.value })}
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  />
                  <input
                    required
                    placeholder="City (e.g., Kolkata or Naihati)"
                    value={newAddr.city}
                    onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  />
                  <input
                    required
                    maxLength={6}
                    placeholder="6-digit PIN (e.g., 700016)"
                    value={newAddr.pincode}
                    onChange={(e) => setNewAddr({ ...newAddr, pincode: e.target.value })}
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleGeocodeNewAddr}
                      className="px-3 py-2 rounded-lg bg-slate-800 text-white text-xs font-medium"
                    >
                      Verify Locality Coords
                    </button>
                    {newAddr.latitude !== '' && (
                      <span className="text-xs text-emerald-700 font-mono">
                        {Number(newAddr.latitude).toFixed(3)}, {Number(newAddr.longitude).toFixed(3)}
                      </span>
                    )}
                  </div>
                  <div className="sm:col-span-2 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowNewAddressForm(false)}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium"
                    >
                      Save Address
                    </button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(addressesData || []).map((addr) => {
                  const active = selectedAddress?._id === addr._id;
                  return (
                    <button
                      key={addr._id}
                      type="button"
                      onClick={() => setSelectedAddress(addr)}
                      className={`text-left p-4 rounded-xl border transition-all ${
                        active
                          ? 'border-indigo-600 bg-indigo-50/40 ring-1 ring-indigo-600'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-bold uppercase text-indigo-700">{addr.label}</span>
                        {active && <CheckCircle2 className="w-4 h-4 text-indigo-600" />}
                      </div>
                      <p className="text-sm font-semibold text-slate-900">{addr.contactName}</p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {addr.addressLine1}, {addr.city}, {addr.state} - <strong>{addr.pincode}</strong>
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        {typeof addr.latitude === 'number'
                          ? `GPS Verified (${addr.latitude.toFixed(3)}, ${addr.longitude?.toFixed(3)})`
                          : 'PIN-only (Porter requires coordinates)'}
                      </p>
                    </button>
                  );
                })}
              </div>

              {quoteError && (
                <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{quoteError}</span>
                </div>
              )}

              <div className="mt-6 flex justify-end">
                <button
                  onClick={() => fetchQuotes()}
                  disabled={!selectedAddress || loadingQuotes}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold"
                >
                  {loadingQuotes ? 'Checking Porter & Shiprocket...' : 'Fetch Delivery Options'}
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: UNIFIED DELIVERY OPTIONS */}
          {step === 2 && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-slate-600 mr-1">Sort:</span>
                  {(['RECOMMENDED', 'CHEAPEST', 'FASTEST', 'ALL'] as PreferenceMode[]).map((mode) => (
                    <button
                      key={mode}
                      onClick={() => setPreferenceMode(mode)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                        preferenceMode === mode
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {mode === 'RECOMMENDED'
                        ? 'Recommended'
                        : mode === 'CHEAPEST'
                          ? 'Lowest Cost'
                          : mode === 'FASTEST'
                            ? 'Fastest ETA'
                            : 'All Options'}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <Calendar className="w-4 h-4 text-slate-500" />
                  <span className="text-slate-600 font-medium">Preferred Date:</span>
                  <input
                    type="date"
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
              </div>

              {quotes.map((quote, idx) => {
                const sorted = sortOptions(quote.options);
                const porterOpts = sorted.filter((o) => o.provider === 'porter');
                const srOpts = sorted.filter((o) => o.provider === 'shiprocket');

                return (
                  <div key={quote.unifiedQuoteId} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-2 pb-4 border-b border-slate-100">
                      <div>
                        <span className="text-xs font-bold uppercase text-indigo-600">
                          Fulfillment {idx + 1} • {quote.sellerName}
                        </span>
                        <h3 className="text-sm font-semibold text-slate-900 mt-0.5">
                          {quote.pickupCity} ({quote.pickupPincode}) → {quote.deliveryCity} ({quote.deliveryPincode})
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-3 flex-wrap">
                          {quote.distanceKm !== null && (
                            <span>
                              Distance: <strong>{quote.distanceKm} km</strong> ({quote.distanceSource})
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            Seller Prep: ~{quote.sellerPreparationMinutes} mins
                          </span>
                        </p>
                      </div>
                      <div className="text-xs text-slate-500 flex items-center gap-1.5 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200">
                        <Package className="w-3.5 h-3.5" />
                        <span>{quote.parcelDetails.weightKg} kg</span>
                      </div>
                    </div>

                    {/* Hyperlocal Express (Porter) Section */}
                    {porterOpts.length > 0 ? (
                      <div className="space-y-2">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
                          <Bike className="w-4 h-4" />
                          <span>Express Local Delivery (Porter)</span>
                        </h4>
                        <div className="grid grid-cols-1 gap-3">
                          {porterOpts.map((opt) => {
                            const isSelected = selectedOptions[quote.unifiedQuoteId] === opt.quoteId;
                            return (
                              <label
                                key={opt.quoteId}
                                className={`cursor-pointer p-4 rounded-xl border transition-all flex items-start gap-3 ${
                                  isSelected
                                    ? 'border-emerald-600 bg-emerald-50/40 ring-1 ring-emerald-600'
                                    : 'border-emerald-200 hover:border-emerald-300'
                                }`}
                              >
                                <input
                                  type="radio"
                                  name={`opt-${quote.unifiedQuoteId}`}
                                  checked={isSelected}
                                  onChange={() =>
                                    setSelectedOptions((prev) => ({
                                      ...prev,
                                      [quote.unifiedQuoteId]: opt.quoteId,
                                    }))
                                  }
                                  className="mt-1"
                                />
                                <div className="flex-1">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-semibold text-sm text-slate-900">{opt.serviceName}</span>
                                    <span className="font-bold text-sm text-emerald-700">
                                      ₹{(opt.estimatedChargePaise / 100).toFixed(2)}
                                    </span>
                                  </div>
                                  <p className="text-xs text-slate-600 mt-1">
                                    Est. arrival: <strong>{opt.estimatedTotalMinutes} mins</strong> (Prep + Pickup + {opt.estimatedTransitMinutes}m ride) • {opt.transportMode}
                                  </p>
                                  <div className="mt-2 flex flex-wrap gap-1.5">
                                    {opt.recommendationTags.map((tag) => (
                                      <span key={tag} className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                                        {tag.replace(/_/g, ' ')}
                                      </span>
                                    ))}
                                    {opt.isMock && (
                                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-medium">
                                        Simulated
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                        <strong>Porter Express Unavailable:</strong> {quote.eligibility.porter.explanation}
                      </div>
                    )}

                    {/* Standard Courier (Shiprocket) Section */}
                    {srOpts.length > 0 && (
                      <div className="space-y-2 pt-2">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-700 flex items-center gap-1.5">
                          <Truck className="w-4 h-4" />
                          <span>Standard Courier Delivery (Shiprocket)</span>
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {srOpts.map((opt) => {
                            const isSelected = selectedOptions[quote.unifiedQuoteId] === opt.quoteId;
                            const meetsPref =
                              preferredDate && opt.estimatedDeliveryDate && opt.estimatedDeliveryDate <= preferredDate;

                            return (
                              <label
                                key={opt.quoteId}
                                className={`cursor-pointer p-4 rounded-xl border transition-all flex items-start gap-3 ${
                                  isSelected
                                    ? 'border-indigo-600 bg-indigo-50/40 ring-1 ring-indigo-600'
                                    : meetsPref
                                      ? 'border-emerald-400 bg-emerald-50/20'
                                      : 'border-slate-200 hover:border-slate-300'
                                }`}
                              >
                                <input
                                  type="radio"
                                  name={`opt-${quote.unifiedQuoteId}`}
                                  checked={isSelected}
                                  onChange={() =>
                                    setSelectedOptions((prev) => ({
                                      ...prev,
                                      [quote.unifiedQuoteId]: opt.quoteId,
                                    }))
                                  }
                                  className="mt-1"
                                />
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-semibold text-sm text-slate-900 truncate">
                                      {opt.serviceName}
                                    </span>
                                    <span className="font-bold text-sm text-slate-900">
                                      ₹{(opt.estimatedChargePaise / 100).toFixed(2)}
                                    </span>
                                  </div>
                                  <p className="text-xs text-slate-600 mt-1">
                                    Est. {opt.estimatedDeliveryDays} days (by {opt.estimatedDeliveryDate}) • {opt.transportMode}
                                  </p>
                                  <div className="mt-2 flex flex-wrap gap-1.5">
                                    {opt.recommendationTags.map((tag) => (
                                      <span key={tag} className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 text-[10px] font-bold">
                                        {tag.replace(/_/g, ' ')}
                                      </span>
                                    ))}
                                    {meetsPref && (
                                      <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                                        MEETS PREFERRED DATE
                                      </span>
                                    )}
                                    {opt.isMock && (
                                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-medium">
                                        Simulated
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {!quote.serviceable && (
                      <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs">
                        Neither Porter nor Shiprocket is available for this fulfillment route. Please update your delivery address.
                      </div>
                    )}
                  </div>
                );
              })}

              <div className="flex items-center justify-between">
                <button
                  onClick={() => fetchQuotes()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 text-sm text-slate-700 hover:bg-slate-50"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Refresh Quotes</span>
                </button>
                <button
                  onClick={() => setStep(3)}
                  disabled={!allServiceableAndSelected}
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold"
                >
                  Continue to Payment
                </button>
              </div>
            </div>
          )}

          {/* STEP 3 */}
          {step === 3 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-indigo-600" />
                <span>Simulated Payment Method</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label
                  className={`cursor-pointer p-4 rounded-xl border ${
                    paymentMethod === 'PREPAID_MOCK'
                      ? 'border-indigo-600 bg-indigo-50/40 ring-1 ring-indigo-600'
                      : 'border-slate-200'
                  }`}
                >
                  <input
                    type="radio"
                    name="pay"
                    checked={paymentMethod === 'PREPAID_MOCK'}
                    onChange={() => {
                      setPaymentMethod('PREPAID_MOCK');
                      fetchQuotes('PREPAID_MOCK');
                    }}
                    className="mr-2"
                  />
                  <span className="font-semibold text-sm text-slate-900">Mock Prepaid Payment</span>
                  <p className="text-xs text-slate-500 mt-1">
                    Eligible for both Porter Hyperlocal Express and Shiprocket couriers.
                  </p>
                </label>

                <label
                  className={`cursor-pointer p-4 rounded-xl border ${
                    paymentMethod === 'COD_MOCK'
                      ? 'border-indigo-600 bg-indigo-50/40 ring-1 ring-indigo-600'
                      : 'border-slate-200'
                  }`}
                >
                  <input
                    type="radio"
                    name="pay"
                    checked={paymentMethod === 'COD_MOCK'}
                    onChange={() => {
                      setPaymentMethod('COD_MOCK');
                      fetchQuotes('COD_MOCK');
                    }}
                    className="mr-2"
                  />
                  <span className="font-semibold text-sm text-slate-900">Cash on Delivery (Simulated)</span>
                  <p className="text-xs text-slate-500 mt-1">
                    Excludes Porter (prepaid-only) and refreshes eligible Shiprocket COD couriers.
                  </p>
                </label>
              </div>

              <div className="pt-4 border-t border-slate-200 flex justify-between items-center">
                <button
                  onClick={() => setStep(2)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm text-slate-700"
                >
                  Back
                </button>
                <button
                  onClick={handleConfirmClick}
                  disabled={submittingOrder || !allServiceableAndSelected}
                  className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold text-sm"
                >
                  {submittingOrder ? 'Placing Order...' : `Confirm & Place Order (₹${grandTotal})`}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Summary Sidebar */}
        <div className="lg:col-span-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sticky top-24">
            <h2 className="text-base font-bold text-slate-900 mb-4">Order Summary</h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Books Subtotal</span>
                <span>₹{cartData.subtotal}</span>
              </div>

              {quotes.map((q, i) => {
                const opt = q.options.find((x) => x.quoteId === selectedOptions[q.unifiedQuoteId]);
                return (
                  <div key={q.unifiedQuoteId} className="flex justify-between text-xs text-slate-600">
                    <span className="truncate pr-2">
                      Fulfillment {i + 1} ({opt ? `${opt.provider.toUpperCase()}: ${opt.serviceName}` : 'Select'})
                    </span>
                    <span className="font-medium shrink-0">
                      {opt ? `₹${(opt.estimatedChargePaise / 100).toFixed(2)}` : '—'}
                    </span>
                  </div>
                );
              })}

              <div className="flex justify-between text-slate-600 pt-2 border-t border-slate-100">
                <span>Total Shipping</span>
                <span>₹{totalShippingInr}</span>
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-between font-bold text-slate-900 text-base">
                <span>Grand Total</span>
                <span>₹{grandTotal}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={liveConfirmOpen}
        title="Confirm Live Shipment Order"
        description={`Live writes are enabled. Confirm placing order to ${selectedAddress?.city} (${selectedAddress?.pincode}) for ₹${grandTotal}?`}
        confirmLabel="Yes, Place Order"
        danger
        onConfirm={() => {
          setLiveConfirmOpen(false);
          submitOrder();
        }}
        onCancel={() => setLiveConfirmOpen(false)}
      />
    </div>
  );
}
