import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bike, Truck, Sliders, Compass, Save } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { apiClient, getApiErrorMessage } from '../../api/client';
import { addToast } from '../../store/uiSlice';

export function AdminHybridPage() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();

  const { data: providersData } = useQuery({
    queryKey: ['admin-providers'],
    queryFn: async () => (await apiClient.get('/admin/logistics/providers')).data.data,
  });

  const { data: routingData } = useQuery({
    queryKey: ['admin-routing-config'],
    queryFn: async () => (await apiClient.get('/admin/logistics/routing-config')).data.data,
  });

  const [policyDraft, setPolicyDraft] = useState<{
    porterEnabled?: boolean;
    shiprocketEnabled?: boolean;
    hyperlocalMaxDistanceKm?: number;
    hyperlocalRoutingMode?: string;
  }>({});

  const [eligForm, setEligForm] = useState({
    pickupPincode: '700073',
    pickupLat: 22.5762,
    pickupLng: 88.3639,
    dropPincode: '700016',
    dropLat: 22.5535,
    dropLng: 88.3526,
    weightKg: 0.5,
    declaredValue: 350,
    paymentMethod: 'PREPAID',
  });
  const [eligResult, setEligResult] = useState<Record<string, unknown> | null>(null);

  const [overrideForm, setOverrideForm] = useState({
    pickupPincode: '700073',
    deliveryPincode: '700016',
    distanceKm: 3,
    routeAvailable: true,
  });

  const activePolicy = {
    ...(routingData?.policy || {}),
    ...policyDraft,
  };

  const handleSavePolicy = async () => {
    try {
      await apiClient.patch('/admin/logistics/routing-config', {
        porterEnabled: activePolicy.porterEnabled,
        shiprocketEnabled: activePolicy.shiprocketEnabled,
        hyperlocalMaxDistanceKm: Number(activePolicy.hyperlocalMaxDistanceKm),
        hyperlocalRoutingMode: activePolicy.hyperlocalRoutingMode,
      });
      dispatch(addToast({ type: 'success', message: 'Hybrid routing policy updated' }));
      queryClient.invalidateQueries({ queryKey: ['admin-routing-config', 'admin-providers', 'logistics-config'] });
    } catch (err) {
      dispatch(addToast({ type: 'error', message: getApiErrorMessage(err) }));
    }
  };

  const handleTestEligibility = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiClient.post('/admin/logistics/test-eligibility', {
        pickup: {
          pincode: eligForm.pickupPincode,
          latitude: Number(eligForm.pickupLat),
          longitude: Number(eligForm.pickupLng),
        },
        drop: {
          pincode: eligForm.dropPincode,
          latitude: Number(eligForm.dropLat),
          longitude: Number(eligForm.dropLng),
        },
        parcel: {
          weightKg: Number(eligForm.weightKg),
          lengthCm: 22,
          breadthCm: 15,
          heightCm: 4,
          declaredValue: Number(eligForm.declaredValue),
        },
        paymentMethod: eligForm.paymentMethod,
      });
      setEligResult(res.data.data);
    } catch (err) {
      dispatch(addToast({ type: 'error', message: getApiErrorMessage(err) }));
    }
  };

  const handleApplyOverride = async (clear = false) => {
    try {
      await apiClient.post('/admin/logistics/mock/distance-override', {
        ...overrideForm,
        distanceKm: Number(overrideForm.distanceKm),
        clear,
      });
      dispatch(
        addToast({
          type: 'success',
          message: clear ? 'Mock distance override cleared' : 'Mock distance override applied',
        })
      );
    } catch (err) {
      dispatch(addToast({ type: 'error', message: getApiErrorMessage(err) }));
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-900">Hybrid Logistics &amp; Routing Policy</h1>

      {/* Provider Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(providersData?.providers || []).map(
          (p: {
            provider: 'shiprocket' | 'porter';
            mode: string;
            enabled: boolean;
            configured: boolean;
            notes: string;
            metrics: { activeShipments: number; avgLatencyMs: number; recentFailures: number };
          }) => (
            <div key={p.provider} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-slate-900 uppercase text-sm">
                  {p.provider === 'porter' ? (
                    <Bike className="w-5 h-5 text-emerald-600" />
                  ) : (
                    <Truck className="w-5 h-5 text-indigo-600" />
                  )}
                  <span>{p.provider}</span>
                </div>
                <div className="flex items-center gap-1.5 text-xs">
                  <span className={`px-2 py-0.5 rounded font-semibold ${p.enabled ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                    {p.enabled ? 'ENABLED' : 'DISABLED'}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-100 font-mono uppercase">{p.mode}</span>
                </div>
              </div>
              <p className="text-xs text-slate-600">{p.notes}</p>
              <div className="grid grid-cols-3 gap-2 pt-2 border-t text-xs">
                <div>
                  <span className="text-slate-400 block">Shipments</span>
                  <span className="font-bold text-slate-900">{p.metrics?.activeShipments ?? 0}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Avg Latency</span>
                  <span className="font-bold text-slate-900">{p.metrics?.avgLatencyMs ?? 0} ms</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Recent Fails</span>
                  <span className="font-bold text-slate-900">{p.metrics?.recentFailures ?? 0}</span>
                </div>
              </div>
            </div>
          )
        )}
      </div>

      {/* Routing Configuration */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Sliders className="w-4 h-4 text-indigo-600" />
          <span>Hyperlocal Routing Policy</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
          <label className="flex items-center gap-2 p-3 border rounded-xl cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(activePolicy.porterEnabled)}
              onChange={(e) => setPolicyDraft({ ...policyDraft, porterEnabled: e.target.checked })}
            />
            <span className="font-semibold">Porter Enabled</span>
          </label>
          <label className="flex items-center gap-2 p-3 border rounded-xl cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(activePolicy.shiprocketEnabled)}
              onChange={(e) => setPolicyDraft({ ...policyDraft, shiprocketEnabled: e.target.checked })}
            />
            <span className="font-semibold">Shiprocket Enabled</span>
          </label>
          <div>
            <label className="block text-slate-500 mb-1">Max Hyperlocal Radius (km)</label>
            <input
              type="number"
              min={1}
              max={100}
              value={activePolicy.hyperlocalMaxDistanceKm ?? 15}
              onChange={(e) =>
                setPolicyDraft({ ...policyDraft, hyperlocalMaxDistanceKm: Number(e.target.value) })
              }
              className="w-full px-3 py-2 border rounded-lg"
            />
          </div>
          <div>
            <label className="block text-slate-500 mb-1">Routing Mode</label>
            <select
              value={activePolicy.hyperlocalRoutingMode || 'offer_both'}
              onChange={(e) => setPolicyDraft({ ...policyDraft, hyperlocalRoutingMode: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg"
            >
              <option value="offer_both">offer_both (Default)</option>
              <option value="prefer_porter">prefer_porter</option>
              <option value="porter_only_local">porter_only_local</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            onClick={handleSavePolicy}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Routing Policy</span>
          </button>
        </div>
      </div>

      {/* Distance & Eligibility Tester */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Compass className="w-4 h-4 text-indigo-600" />
          <span>Distance &amp; Provider Eligibility Tester</span>
        </h2>

        <form onSubmit={handleTestEligibility} className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block text-slate-500 mb-1">Pickup PIN</label>
            <input value={eligForm.pickupPincode} onChange={(e) => setEligForm({ ...eligForm, pickupPincode: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
          </div>
          <div>
            <label className="block text-slate-500 mb-1">Pickup Lat / Lng</label>
            <div className="flex gap-1">
              <input type="number" step="0.0001" value={eligForm.pickupLat} onChange={(e) => setEligForm({ ...eligForm, pickupLat: Number(e.target.value) })} className="w-1/2 px-2 py-2 border rounded-lg" />
              <input type="number" step="0.0001" value={eligForm.pickupLng} onChange={(e) => setEligForm({ ...eligForm, pickupLng: Number(e.target.value) })} className="w-1/2 px-2 py-2 border rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-slate-500 mb-1">Drop PIN</label>
            <input value={eligForm.dropPincode} onChange={(e) => setEligForm({ ...eligForm, dropPincode: e.target.value })} className="w-full px-3 py-2 border rounded-lg" />
          </div>
          <div>
            <label className="block text-slate-500 mb-1">Drop Lat / Lng</label>
            <div className="flex gap-1">
              <input type="number" step="0.0001" value={eligForm.dropLat} onChange={(e) => setEligForm({ ...eligForm, dropLat: Number(e.target.value) })} className="w-1/2 px-2 py-2 border rounded-lg" />
              <input type="number" step="0.0001" value={eligForm.dropLng} onChange={(e) => setEligForm({ ...eligForm, dropLng: Number(e.target.value) })} className="w-1/2 px-2 py-2 border rounded-lg" />
            </div>
          </div>
          <div className="col-span-2 sm:col-span-4 flex justify-end">
            <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-semibold">
              Evaluate Eligibility
            </button>
          </div>
        </form>

        {eligResult && (
          <pre className="p-4 rounded-xl bg-slate-900 text-emerald-300 text-xs overflow-x-auto">
            {JSON.stringify(eligResult, null, 2)}
          </pre>
        )}
      </div>

      {/* Mock Distance Override */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
        <h2 className="text-sm font-bold text-slate-900">Mock Distance Override (Mock Mode Testing Only)</h2>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs items-end">
          <input placeholder="Pickup PIN" value={overrideForm.pickupPincode} onChange={(e) => setOverrideForm({ ...overrideForm, pickupPincode: e.target.value })} className="px-3 py-2 border rounded-lg" />
          <input placeholder="Delivery PIN" value={overrideForm.deliveryPincode} onChange={(e) => setOverrideForm({ ...overrideForm, deliveryPincode: e.target.value })} className="px-3 py-2 border rounded-lg" />
          <input type="number" step="0.5" placeholder="Distance (km)" value={overrideForm.distanceKm} onChange={(e) => setOverrideForm({ ...overrideForm, distanceKm: Number(e.target.value) })} className="px-3 py-2 border rounded-lg" />
          <button onClick={() => handleApplyOverride(false)} className="px-3 py-2 rounded-lg bg-amber-600 text-white font-medium">
            Set Override
          </button>
          <button onClick={() => handleApplyOverride(true)} className="px-3 py-2 rounded-lg border border-slate-300 font-medium">
            Clear Override
          </button>
        </div>
      </div>
    </div>
  );
}

