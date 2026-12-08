import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  MapPin,
  Package,
  ShoppingCart,
  Truck,
  Zap,
  CheckCircle2,
  AlertCircle,
  Bike,
} from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { apiClient, getApiErrorMessage } from '../../api/client';
import { Product, UnifiedQuoteGroup } from '../../types';
import { RootState } from '../../store';
import { addToast, setCartCount } from '../../store/uiSlice';

export function ProductDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector((s: RootState) => s.auth);

  const [pincode, setPincode] = useState('700016');
  const [localityHint, setLocalityHint] = useState('Park Street, Kolkata');
  const [checkingPin, setCheckingPin] = useState(false);
  const [deliveryResult, setDeliveryResult] = useState<UnifiedQuoteGroup | null>(null);
  const [pinError, setPinError] = useState<string | null>(null);
  const [showAllCouriers, setShowAllCouriers] = useState(false);

  const { data: product, isLoading } = useQuery({
    queryKey: ['product', id],
    queryFn: async () => {
      const res = await apiClient.get(`/products/${id}`);
      return res.data.data.product as Product;
    },
  });

  const handleCheckPincode = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError(null);
    if (!/^[1-9][0-9]{5}$/.test(pincode)) {
      setPinError('Enter a valid 6-digit Indian PIN code');
      return;
    }
    if (!product) return;

    setCheckingPin(true);
    try {
      // Check if buyer has a saved address matching this PIN with verified coordinates
      const savedMatch = user?.savedAddresses?.find((a) => a.pincode === pincode && typeof a.latitude === 'number');
      let latitude = savedMatch?.latitude ?? null;
      let longitude = savedMatch?.longitude ?? null;

      if (latitude === null && localityHint.trim()) {
        const geoRes = await apiClient.post('/locations/geocode', {
          addressLine1: localityHint,
          city: localityHint,
          pincode,
        });
        if (geoRes.data.data.found) {
          latitude = geoRes.data.data.latitude;
          longitude = geoRes.data.data.longitude;
        }
      }

      const res = await apiClient.post('/logistics/delivery-options', {
        deliveryAddress: {
          addressLine1: savedMatch?.addressLine1 || localityHint || `PIN ${pincode}`,
          city: savedMatch?.city || localityHint || 'West Bengal',
          pincode,
          latitude,
          longitude,
        },
        paymentMethod: 'PREPAID',
        groups: [
          {
            sellerId: product.sellerId._id,
            pickupAddressId: product.pickupAddressId._id,
            items: [{ productId: product._id, quantity: 1 }],
          },
        ],
      });

      setDeliveryResult(res.data.data.quotes[0] as UnifiedQuoteGroup);
    } catch (err) {
      setPinError(getApiErrorMessage(err));
    } finally {
      setCheckingPin(false);
    }
  };

  const handleAddToCart = async (goToCheckout = false) => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (user.role !== 'buyer') {
      dispatch(addToast({ type: 'info', message: 'Please sign in as a Buyer to purchase books' }));
      return;
    }
    try {
      const res = await apiClient.post('/cart/items', { productId: id, quantity: 1 });
      dispatch(setCartCount(res.data.data.totalItems || 0));
      dispatch(addToast({ type: 'success', message: 'Added to cart' }));
      if (goToCheckout) navigate('/checkout');
    } catch (err) {
      dispatch(addToast({ type: 'error', message: getApiErrorMessage(err) }));
    }
  };

  if (isLoading) {
    return <div className="max-w-5xl mx-auto p-8 animate-pulse text-slate-500">Loading book details...</div>;
  }

  if (!product) {
    return (
      <div className="max-w-5xl mx-auto p-8 text-center">
        <p className="text-slate-600">Book not found.</p>
        <Link to="/" className="text-indigo-600 text-sm font-medium mt-2 inline-block">
          Back to catalog
        </Link>
      </div>
    );
  }

  const porterOptions = deliveryResult?.options.filter((o) => o.provider === 'porter') || [];
  const shiprocketOptions = deliveryResult?.options.filter((o) => o.provider === 'shiprocket') || [];
  const displayedShiprocket = showAllCouriers ? shiprocketOptions : shiprocketOptions.slice(0, 4);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900 mb-6">
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Books</span>
      </Link>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8">
        <div className="md:col-span-5">
          <div className="aspect-[4/5] rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
            <img src={product.coverImage} alt={product.title} className="w-full h-full object-cover" />
          </div>
        </div>

        <div className="md:col-span-7 flex flex-col">
          <div className="flex items-center gap-2 text-xs font-medium">
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700">{product.category}</span>
            <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">{product.condition}</span>
          </div>

          <h1 className="mt-3 text-2xl sm:text-3xl font-bold text-slate-900">{product.title}</h1>
          <p className="mt-1 text-base text-slate-600">by {product.author}</p>

          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-3xl font-bold text-slate-900">₹{product.price}</span>
            <span className="text-sm text-emerald-600 font-medium">
              {product.stock > 0 ? `${product.stock} copies available` : 'Out of stock'}
            </span>
          </div>

          <p className="mt-4 text-sm text-slate-600 leading-relaxed">{product.description}</p>

          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
            <div>
              <span className="text-slate-500 block">Sold &amp; Shipped Directly By</span>
              <span className="font-semibold text-slate-900 text-sm">{product.sellerId?.shopName}</span>
              <span className="flex items-center gap-1 text-slate-600 mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                {product.pickupAddressId?.city}, {product.pickupAddressId?.state} ({product.pickupAddressId?.pincode})
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Parcel &amp; Book Specs</span>
              <span className="flex items-center gap-1 text-slate-700 mt-0.5">
                <Package className="w-3.5 h-3.5 text-slate-500" />
                Book: {product.productWeightGrams}g | Packed: {product.packedWeightGrams}g
              </span>
              <span className="text-slate-600 block mt-0.5">
                Box: {product.packageLengthCm} × {product.packageBreadthCm} × {product.packageHeightCm} cm | ISBN: {product.isbn}
              </span>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              onClick={() => handleAddToCart(false)}
              disabled={product.stock <= 0}
              className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-semibold text-sm"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>Add to Cart</span>
            </button>
            <button
              onClick={() => handleAddToCart(true)}
              disabled={product.stock <= 0}
              className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white font-semibold text-sm"
            >
              <Zap className="w-4 h-4" />
              <span>Buy Now</span>
            </button>
          </div>

          {/* Hybrid Delivery Availability Checker */}
          <div className="mt-7 pt-6 border-t border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2 mb-3">
              <Truck className="w-4 h-4 text-indigo-600" />
              <span>Check Express &amp; Standard Delivery (from {product.pickupAddressId?.city} {product.pickupAddressId?.pincode})</span>
            </h2>
            <form onSubmit={handleCheckPincode} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input
                type="text"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="PIN (e.g. 700016 or 743165)"
                className="sm:col-span-4 px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
              />
              <input
                type="text"
                value={localityHint}
                onChange={(e) => setLocalityHint(e.target.value)}
                placeholder="Locality (for Porter distance)"
                className="sm:col-span-5 px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
              />
              <button
                type="submit"
                disabled={checkingPin}
                className="sm:col-span-3 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-sm font-medium"
              >
                {checkingPin ? 'Checking...' : 'Check'}
              </button>
            </form>
            {pinError && <p className="mt-2 text-xs text-red-600">{pinError}</p>}

            {deliveryResult && (
              <div className="mt-4 space-y-3">
                {deliveryResult.distanceKm !== null && (
                  <p className="text-xs text-slate-500">
                    Estimated route distance: <strong>{deliveryResult.distanceKm} km</strong> ({deliveryResult.distanceSource})
                  </p>
                )}

                {porterOptions.length > 0 ? (
                  <div className="space-y-1.5">
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
                      <Bike className="w-3.5 h-3.5" />
                      <span>Express Local Delivery (Porter)</span>
                    </p>
                    {porterOptions.map((p) => (
                      <div key={p.quoteId} className="p-3 rounded-lg border border-emerald-200 bg-emerald-50/50 text-xs flex items-center justify-between">
                        <div>
                          <span className="font-semibold text-slate-900">{p.serviceName}</span>
                          <span className="block text-slate-600 mt-0.5">
                            Est. arrival: {p.estimatedTotalMinutes} mins (includes {deliveryResult.sellerPreparationMinutes}m seller prep) • Prepaid only
                          </span>
                        </div>
                        <span className="text-sm font-bold text-emerald-700">
                          ₹{(p.estimatedChargePaise / 100).toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600">
                    <strong>Porter Hyperlocal:</strong> {deliveryResult.eligibility.porter.explanation}
                  </div>
                )}

                {shiprocketOptions.length > 0 ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold uppercase tracking-wider text-indigo-700 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Standard Courier Delivery ({shiprocketOptions.length} Shiprocket options)</span>
                      </p>
                      {shiprocketOptions.length > 4 && (
                        <button
                          type="button"
                          onClick={() => setShowAllCouriers(!showAllCouriers)}
                          className="text-xs text-indigo-600 font-medium hover:underline"
                        >
                          {showAllCouriers ? 'Show fewer' : `Show all ${shiprocketOptions.length}`}
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {displayedShiprocket.map((c) => (
                        <div key={c.quoteId} className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 text-xs">
                          <div className="font-semibold text-slate-900 flex items-center justify-between">
                            <span>{c.serviceName}</span>
                            <span className="text-indigo-700">₹{(c.estimatedChargePaise / 100).toFixed(2)}</span>
                          </div>
                          <div className="text-slate-500 mt-0.5">
                            Est. {c.estimatedDeliveryDays} days (by {c.estimatedDeliveryDate}) • {c.transportMode}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  !deliveryResult.serviceable && (
                    <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>No delivery options are available for PIN {deliveryResult.deliveryPincode}.</span>
                    </div>
                  )
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
