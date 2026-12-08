import { Link, Outlet, useLocation } from 'react-router-dom';
import { LayoutDashboard, BookMarked, MapPin, PackageCheck } from 'lucide-react';

const NAV = [
  { to: '/seller', label: 'Overview', icon: LayoutDashboard, exact: true },
  { to: '/seller/orders', label: 'Fulfillment Orders', icon: PackageCheck },
  { to: '/seller/products', label: 'Book Listings', icon: BookMarked },
  { to: '/seller/pickup-addresses', label: 'Pickup Addresses', icon: MapPin },
];

export function SellerLayout() {
  const { pathname } = useLocation();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col md:flex-row gap-6">
      <aside className="w-full md:w-60 shrink-0">
        <div className="bg-white rounded-2xl border border-slate-200 p-3 space-y-1">
          <div className="px-3 py-2 text-xs font-bold uppercase tracking-wider text-slate-400">
            Seller Portal
          </div>
          {NAV.map((item) => {
            const active = item.exact ? pathname === item.to : pathname.startsWith(item.to);
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </aside>
      <main className="flex-1 min-w-0">
        <Outlet />
      </main>
    </div>
  );
}

