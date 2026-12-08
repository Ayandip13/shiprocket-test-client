import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { Search, MapPin, ShoppingCart, Store, Sparkles } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { apiClient, getApiErrorMessage } from '../../api/client';
import { Product } from '../../types';
import { RootState } from '../../store';
import { addToast, setCartCount } from '../../store/uiSlice';

export function HomePage() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const { user } = useSelector((s: RootState) => s.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { data, isLoading, error } = useQuery({
    queryKey: ['products', search, category],
    queryFn: async () => {
      const res = await apiClient.get('/products', {
        params: {
          ...(search.trim() ? { search: search.trim() } : {}),
          ...(category !== 'All' ? { category } : {}),
        },
      });
      return res.data.data as { products: Product[]; categories: string[] };
    },
  });

  const handleAddToCart = async (productId: string) => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (user.role !== 'buyer') {
      dispatch(addToast({ type: 'info', message: 'Switch to a Buyer account to add books to cart' }));
      return;
    }
    try {
      const res = await apiClient.post('/cart/items', { productId, quantity: 1 });
      dispatch(setCartCount(res.data.data.totalItems || 0));
      dispatch(addToast({ type: 'success', message: 'Book added to cart' }));
    } catch (err) {
      dispatch(addToast({ type: 'error', message: getApiErrorMessage(err) }));
    }
  };

  const categories = ['All', ...(data?.categories || [])];
  const products = data?.products || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Hero Banner */}
      <div className="bg-slate-900 rounded-2xl p-6 sm:p-8 text-white mb-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 text-xs font-medium mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Direct Seller-to-Buyer Book Logistics</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Discover Books from Independent Shops Across Bengal
          </h1>
          <p className="mt-2 text-sm text-slate-300">
            Zero-warehouse marketplace: every book ships directly from the seller&apos;s physical store in College Street, Krishnanagar, or Siliguri with live per-seller courier selection.
          </p>
        </div>

        <div className="w-full md:w-80 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, author, ISBN..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
          </div>
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-6">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`px-3.5 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
              category === cat
                ? 'bg-indigo-600 text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Book Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="bg-white rounded-xl border border-slate-200 p-4 animate-pulse h-80" />
          ))}
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center text-red-700 text-sm">
          Failed to load books: {getApiErrorMessage(error)}
        </div>
      ) : products.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-slate-500">
          No books matched your search criteria.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((book) => (
            <div
              key={book._id}
              className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col hover:shadow-md transition-shadow"
            >
              <Link to={`/books/${book._id}`} className="block aspect-[4/3] bg-slate-100 overflow-hidden relative">
                <img
                  src={book.coverImage}
                  alt={book.title}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                />
                {book.isFeatured && (
                  <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-indigo-600 text-white text-[11px] font-semibold">
                    Featured
                  </span>
                )}
                <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded bg-white/90 text-slate-800 text-[11px] font-medium border border-slate-200">
                  {book.condition}
                </span>
              </Link>

              <div className="p-4 flex-1 flex flex-col">
                <span className="text-[11px] font-medium text-indigo-600 uppercase tracking-wide">
                  {book.category}
                </span>
                <Link
                  to={`/books/${book._id}`}
                  className="mt-1 font-semibold text-slate-900 line-clamp-1 hover:text-indigo-600"
                >
                  {book.title}
                </Link>
                <p className="text-xs text-slate-500 line-clamp-1">{book.author}</p>

                <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-600 space-y-1">
                  <div className="flex items-center gap-1.5">
                    <Store className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{book.sellerId?.shopName}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>
                      Ships from {book.pickupAddressId?.city} ({book.pickupAddressId?.pincode})
                    </span>
                  </div>
                </div>

                <div className="mt-auto pt-4 flex items-center justify-between gap-2">
                  <div>
                    <span className="text-lg font-bold text-slate-900">₹{book.price}</span>
                    <span className="block text-[11px] text-slate-500">
                      {book.stock > 0 ? `${book.stock} in stock` : 'Out of stock'}
                    </span>
                  </div>
                  <button
                    onClick={() => handleAddToCart(book._id)}
                    disabled={book.stock <= 0}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white text-xs font-medium transition-colors"
                  >
                    <ShoppingCart className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

