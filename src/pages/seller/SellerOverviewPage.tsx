import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { BookOpen, Package, CheckCircle2, Truck, Clock } from 'lucide-react';
import { apiClient } from '../../api/client';

export function SellerOverviewPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['seller-dashboard'],
    queryFn: async () => {
      const res = await apiClient.get('/seller/dashboard');
      return res.data.data as {
        seller: { shopName: string; shopDescription: string; logisticsOnboardingStatus: string };
        stats: {
          totalListings: number;
          newOrders: number;
          awaitingPack: number;
          readyForPickup: number;
          inTransit: number;
          delivered: number;
        };
      };
    },
  });

  if (isLoading) return <div className="p-6 text-slate-500">Loading seller overview...</div>;

  const stats = data?.stats;
  const cards = [
    { label: 'Total Listings', value: stats?.totalListings ?? 0, icon: BookOpen, color: 'text-indigo-600 bg-indigo-50' },
    { label: 'New Orders', value: stats?.newOrders ?? 0, icon: Clock, color: 'text-amber-600 bg-amber-50' },
    { label: 'Awaiting Pack', value: stats?.awaitingPack ?? 0, icon: Package, color: 'text-sky-600 bg-sky-50' },
    { label: 'Ready for Pickup', value: stats?.readyForPickup ?? 0, icon: Package, color: 'text-cyan-600 bg-cyan-50' },
    { label: 'In Transit', value: stats?.inTransit ?? 0, icon: Truck, color: 'text-blue-600 bg-blue-50' },
    { label: 'Delivered', value: stats?.delivered ?? 0, icon: CheckCircle2, color: 'text-emerald-600 bg-emerald-50' },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">{data?.seller.shopName}</h1>
          <p className="text-sm text-slate-500 mt-0.5">{data?.seller.shopDescription}</p>
        </div>
        <Link
          to="/seller/orders"
          className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
        >
          Manage Orders
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center gap-4">
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${c.color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-slate-500 font-medium">{c.label}</p>
                <p className="text-2xl font-bold text-slate-900">{c.value}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

