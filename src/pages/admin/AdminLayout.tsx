import { Link, Outlet, useLocation } from 'react-router-dom';
import { Terminal, Activity, Truck, Webhook, Sliders, Bike, Layers } from 'lucide-react';

const NAV = [
  { to: '/admin', label: 'Shiprocket & Compare', icon: Terminal, exact: true },
  { to: '/admin/ecosystem', label: 'Ecosystem Lab (WB/NDR)', icon: Layers },
  { to: '/admin/porter', label: 'Porter Playground', icon: Bike },
  { to: '/admin/hybrid', label: 'Hybrid Routing & Geo', icon: Sliders },
  { to: '/admin/logs', label: 'API Logs & Health', icon: Activity },
  { to: '/admin/shipments', label: 'Shipments & Simulator', icon: Truck },
  { to: '/admin/webhooks', label: 'Webhook Monitor', icon: Webhook },
];

export function AdminLayout() {
  const { pathname } = useLocation();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col md:flex-row gap-6">
      <aside className="w-full md:w-64 shrink-0">
        <div className="bg-white rounded-2xl border border-slate-200 p-3 space-y-1">
          <div className="px-3 py-2 text-xs font-bold uppercase tracking-wider text-slate-400">
            Admin Logistics Console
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
                    ? 'bg-slate-900 text-white'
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

