import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Plus, Minus, ShoppingBag, Store, MapPin, ArrowRight } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { apiClient, getApiErrorMessage } from '../../api/client';
import { addToast, setCartCount } from '../../store/uiSlice';

interface CartSellerGroup {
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
  };
  items: Array<{
    _id: string;
    quantity: number;
    productId: {
      _id: string;
      title: string;
      author: string;
      price: number;
      stock: number;
      coverImage: string;
      packedWeightGrams: number;
    };
  }>;
}

export function CartPage() {
  const queryClient = useQueryClient();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { data, isLoading } = useQuery({
    queryKey: ['cart'],
    queryFn: async () => {
      const res = await apiClient.get('/cart');
      dispatch(setCartCount(res.data.data.totalItems || 0));
      return res.data.data as {
        sellerGroups: CartSellerGroup[];
        subtotal: number;
        totalItems: number;
      };
    },
  });

  const updateQty = async (itemId: string, quantity: number) => {
    try {
      const res = await apiClient.patch(`/cart/items/${itemId}`, { quantity });
      dispatch(setCartCount(res.data.data.totalItems || 0));
      queryClient.invalidateQueries({ queryKey: ['cart'] });
    } catch (err) {
      dispatch(addToast({ type: 'error', message: getApiErrorMessage(err) }));
    }
  };

  const removeItem = async (itemId: string) => {
    try {
      const res = await apiClient.delete(`/cart/items/${itemId}`);
      dispatch(setCartCount(res.data.data.totalItems || 0));
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      dispatch(addToast({ type: 'info', message: 'Item removed from cart' }));
    } catch (err) {
      dispatch(addToast({ type: 'error', message: getApiErrorMessage(err) }));
    }
  };

  if (isLoading) {
    return <div className="max-w-5xl mx-auto p-8 text-slate-500">Loading your cart...</div>;
  }

  const groups = data?.sellerGroups || [];

  if (groups.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center bg-white rounded-2xl border border-slate-200 mt-8">
        <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto mb-3" />
        <h2 className="text-xl font-bold text-slate-900">Your cart is empty</h2>
        <p className="text-sm text-slate-500 mt-1 mb-6">
          Browse books from independent sellers across Bengal to test multi-seller shipping.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
        >
          Browse Books
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-bold text-slate-900 mb-2">Shopping Cart</h1>
      {groups.length > 1 && (
        <div className="mb-6 p-3.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs text-indigo-900">
          Your cart contains books from <strong>{groups.length} different seller locations</strong>. Each seller ships directly from their store as a separate parcel with independent courier selection at checkout.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-6">
          {groups.map((group, idx) => (
            <div key={group.groupKey} className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Store className="w-4 h-4 text-indigo-600" />
                  <span>Shipment {idx + 1}: {group.sellerName}</span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-slate-600">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  <span>
                    Pickup: {group.pickupCity} ({group.pickupPincode}) • Est. Parcel: {group.parcelDetails.weightKg} kg
                  </span>
                </div>
              </div>

              <div className="divide-y divide-slate-100">
                {group.items.map((item) => (
                  <div key={item._id} className="p-4 sm:p-5 flex gap-4 items-center">
                    <img
                      src={item.productId.coverImage}
                      alt={item.productId.title}
                      className="w-16 h-20 object-cover rounded-lg border border-slate-200 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <Link
                        to={`/books/${item.productId._id}`}
                        className="font-semibold text-slate-900 hover:text-indigo-600 line-clamp-1"
                      >
                        {item.productId.title}
                      </Link>
                      <p className="text-xs text-slate-500">{item.productId.author}</p>
                      <p className="text-sm font-bold text-slate-900 mt-1">₹{item.productId.price}</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => updateQty(item._id, Math.max(1, item.quantity - 1))}
                        disabled={item.quantity <= 1}
                        className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-40"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-7 text-center text-sm font-medium">{item.quantity}</span>
                      <button
                        onClick={() => updateQty(item._id, item.quantity + 1)}
                        disabled={item.quantity >= item.productId.stock}
                        className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-40"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      onClick={() => removeItem(item._id)}
                      className="p-2 text-slate-400 hover:text-red-600 rounded-lg"
                      title="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sticky top-24">
            <h2 className="text-base font-bold text-slate-900 mb-4">Cart Summary</h2>
            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Items ({data?.totalItems})</span>
                <span>₹{data?.subtotal}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Shipments</span>
                <span>{groups.length} direct parcel{groups.length > 1 ? 's' : ''}</span>
              </div>
              <div className="flex justify-between text-slate-500 text-xs pt-1">
                <span>Shipping charges</span>
                <span>Calculated at checkout</span>
              </div>
              <div className="pt-3 border-t border-slate-200 flex justify-between font-bold text-slate-900 text-base">
                <span>Product Subtotal</span>
                <span>₹{data?.subtotal}</span>
              </div>
            </div>

            <button
              onClick={() => navigate('/checkout')}
              className="mt-6 w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

