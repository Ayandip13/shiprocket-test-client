import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, ShoppingCart, Package, Store, Terminal, LogOut, User as UserIcon } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { useEffect } from 'react';
import { RootState } from '../store';
import { logout } from '../store/authSlice';
import { setCartCount } from '../store/uiSlice';
import { apiClient } from '../api/client';
import { ModeBanner } from './ModeBanner';

export function Navbar() {
  const { user } = useSelector((s: RootState) => s.auth);
  const cartCount = useSelector((s: RootState) => s.ui.cartCount);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    if (user?.role === 'buyer') {
      apiClient
        .get('/cart')
        .then((res) => dispatch(setCartCount(res.data.data.totalItems || 0)))
        .catch(() => {});
    } else {
      dispatch(setCartCount(0));
    }
  }, [user, dispatch]);

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
      <ModeBanner />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5 text-slate-900 font-bold text-lg tracking-tight">
          <div className="w-9 h-9 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
            <BookOpen className="w-5 h-5" />
          </div>
          <div className="leading-tight">
            <span>Bookmart</span>
            <span className="block text-[11px] font-medium text-indigo-600 -mt-0.5">Logistics Lab</span>
          </div>
        </Link>

        <nav className="flex items-center gap-2 sm:gap-4 text-sm font-medium">
          <Link to="/" className="px-2.5 py-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100">
            Browse Books
          </Link>

          {user?.role === 'buyer' && (
            <>
              <Link to="/orders" className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100">
                <Package className="w-4 h-4" />
                <span className="hidden sm:inline">My Orders</span>
              </Link>
              <Link to="/cart" className="relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100">
                <ShoppingCart className="w-4 h-4" />
                <span className="hidden sm:inline">Cart</span>
                {cartCount > 0 && (
                  <span className="ml-0.5 px-1.5 py-0.2 bg-indigo-600 text-white text-xs rounded-full">
                    {cartCount}
                  </span>
                )}
              </Link>
            </>
          )}

          {user?.role === 'seller' && (
            <Link to="/seller" className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100">
              <Store className="w-4 h-4" />
              <span>Seller Portal</span>
            </Link>
          )}

          {user?.role === 'admin' && (
            <Link to="/admin" className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white hover:bg-slate-800">
              <Terminal className="w-4 h-4" />
              <span>Admin Console</span>
            </Link>
          )}

          {user ? (
            <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
              <div className="hidden md:flex items-center gap-1.5 text-xs text-slate-600">
                <UserIcon className="w-3.5 h-3.5" />
                <span>{user.name}</span>
                <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 uppercase font-semibold text-[10px]">
                  {user.role}
                </span>
              </div>
              <button
                onClick={handleLogout}
                className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg"
                title="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login" className="px-3 py-1.5 rounded-lg text-slate-700 hover:bg-slate-100">
                Sign In
              </Link>
              <Link to="/register" className="px-3.5 py-1.5 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700">
                Register
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}

