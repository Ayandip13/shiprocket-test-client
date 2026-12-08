import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Play, ShieldCheck, ArrowUpDown, Copy, Check, Bike, Truck, Layers, Info } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { apiClient, getApiErrorMessage } from '../../api/client';
import { CourierOption } from '../../types';
import { addToast } from '../../store/uiSlice';

interface CompareOption {
  quoteId: string;
  provider: 'porter' | 'shiprocket';
  serviceType: string;
  serviceName: string;
  courierId: number | null;
  estimatedChargePaise: number;
  distanceKm: number | null;
  distanceSource: string;
  estimatedDeliveryDate: string | null;
  estimatedTotalMinutes: number | null;
  estimatedDeliveryDays: number | null;
  transportMode: string;
  isMock: boolean;
  availabilityStatus: string;
  executionMode: string;
}

interface CompareResult {
  pickupPincode: string;
  deliveryPincode: string;
  distanceKm: number | null;
  straightLineKm: number | null;
  distanceSource: string;
  hyperlocalMaxDistanceKm: number;
  routingMode: string;
  executionModes: { porter: string; shiprocket: string };
  eligibility: {
    porter: { eligible: boolean; reasonCode: string; explanation: string; mode: string };
    shiprocket: { eligible: boolean; reasonCode: string; explanation: string; mode: string };
  };
  serviceable: boolean;
  options: CompareOption[];
  providerErrors: Array<{ provider: string; message: string }>;
}

export function AdminPlaygroundPage() {
  const dispatch = useDispatch();
  const [activeTab, setActiveTab] = useState<'compare' | 'shiprocket'>('compare');
  const [connResult, setConnResult] = useState<Record<string, unknown> | null>(null);
  const [testingConn, setTestingConn] = useState(false);

  // Unified Compare All Delivery Providers state
  const [compareForm, setCompareForm] = useState({
    pickupPincode: '700110',
    deliveryPincode: '700114',
    weightKg: 0.5,
    lengthCm: 22,
    breadthCm: 15,
    heightCm: 4,
    declaredValue: 350,
    paymentMethod: 'PREPAID' as 'PREPAID' | 'COD',
  });
  const [compareResult, setCompareResult] = useState<CompareResult | null>(null);
  const [testingCompare, setTestingCompare] = useState(false);
  const [compareSortBy, setCompareSortBy] = useState<'cost' | 'time'>('cost');

  // Legacy Shiprocket-only tester state (preserved)
  const [svcForm, setSvcForm] = useState({
    pickupPincode: '700073',
    deliveryPincode: '743165',
    weightKg: 0.5,
    lengthCm: 22,
    breadthCm: 15,
    heightCm: 4,
    declaredValue: 350,
    cod: false,
  });
  const [svcResult, setSvcResult] = useState<{
    serviceable: boolean;
    couriers: CourierOption[];
    provider: string;
    mode: string;
  } | null>(null);
  const [testingSvc, setTestingSvc] = useState(false);
  const [sortBy, setSortBy] = useState<'cost' | 'days'>('cost');
  const [copied, setCopied] = useState(false);

  const { data: health } = useQuery({
    queryKey: ['admin-health'],
    queryFn: async () => {
      const res = await apiClient.get('/admin/logistics/health');
      return res.data.data;
    },
  });

  const handleTestConnection = async () => {
    setTestingConn(true);
    try {
      const res = await apiClient.post('/admin/logistics/test-connection');
      setConnResult(res.data.data);
      dispatch(addToast({ type: 'success', message: 'Authentication check succeeded' }));
    } catch (err) {
      dispatch(addToast({ type: 'error', message: getApiErrorMessage(err) }));
    } finally {
      setTestingConn(false);
    }
  };

  const handleCompareProviders = async (e: React.FormEvent) => {
    e.preventDefault();
    setTestingCompare(true);
    try {
      const res = await apiClient.post('/admin/logistics/compare-providers', {
        ...compareForm,
        weightKg: Number(compareForm.weightKg),
        lengthCm: Number(compareForm.lengthCm),
        breadthCm: Number(compareForm.breadthCm),
        heightCm: Number(compareForm.heightCm),
        declaredValue: Number(compareForm.declaredValue),
      });
      setCompareResult(res.data.data.comparison[0]);
    } catch (err) {
      dispatch(addToast({ type: 'error', message: getApiErrorMessage(err) }));
    } finally {
      setTestingCompare(false);
    }
  };

  const handleTestServiceability = async (e: React.FormEvent) => {
    e.preventDefault();
    setTestingSvc(true);
    try {
      const res = await apiClient.post('/admin/logistics/test-serviceability', {
        ...svcForm,
        weightKg: Number(svcForm.weightKg),
        lengthCm: Number(svcForm.lengthCm),
        breadthCm: Number(svcForm.breadthCm),
        heightCm: Number(svcForm.heightCm),
        declaredValue: Number(svcForm.declaredValue),
      });
      setSvcResult(res.data.data);
    } catch (err) {
      dispatch(addToast({ type: 'error', message: getApiErrorMessage(err) }));
    } finally {
      setTestingSvc(false);
    }
  };

  const sortedCompareOptions = compareResult?.options
    ? [...compareResult.options].sort((a, b) =>
        compareSortBy === 'cost'
          ? a.estimatedChargePaise - b.estimatedChargePaise
          : (a.estimatedTotalMinutes ?? 99999) - (b.estimatedTotalMinutes ?? 99999)
      )
    : [];

  const sortedCouriers = svcResult?.couriers
    ? [...svcResult.couriers].sort((a, b) =>
        sortBy === 'cost'
          ? a.totalCharge - b.totalCharge
          : a.estimatedDeliveryDays - b.estimatedDeliveryDays
      )
    : [];

  const copyJson = (payload: unknown) => {
    navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="space-y-6">
      {/* Connection Panel */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-indigo-600" />
              <span>Logistics API Playground &amp; Provider Comparison</span>
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Shiprocket: <strong>{health?.config?.provider?.toUpperCase()}</strong> ({health?.config?.mode?.toUpperCase()}) • Avg Latency:{' '}
              <strong>{health?.metrics?.avgLatencyMs ?? 0} ms</strong>
            </p>
          </div>

          <button
            onClick={handleTestConnection}
            disabled={testingConn}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
          >
            <Play className="w-3.5 h-3.5" />
            <span>{testingConn ? 'Testing...' : 'Test Shiprocket Connection'}</span>
          </button>
        </div>

        {connResult && (
          <pre className="mt-4 p-4 rounded-xl bg-slate-900 text-emerald-300 text-xs overflow-x-auto">
            {JSON.stringify(connResult, null, 2)}
          </pre>
        )}
      </div>

      {/* Mode Tabs */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('compare')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border transition-colors ${
            activeTab === 'compare'
              ? 'bg-indigo-600 text-white border-indigo-600'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Compare All Delivery Providers (Porter + Shiprocket)</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('shiprocket')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border transition-colors ${
            activeTab === 'shiprocket'
              ? 'bg-slate-900 text-white border-slate-900'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Truck className="w-4 h-4" />
          <span>Shiprocket-Only Tester</span>
        </button>
      </div>

      {/* TAB 1: COMPARE ALL DELIVERY PROVIDERS */}
      {activeTab === 'compare' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-base font-bold text-slate-900 mb-1">
              Unified Multi-Provider Quotation Tester
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Calls <code className="bg-slate-100 px-1 py-0.5 rounded">POST /api/v1/admin/logistics/compare-providers</code>. In mock mode, missing coordinates for known localities (e.g. 700110, 700114, 700073, 700016) are resolved automatically.
            </p>

            <form onSubmit={handleCompareProviders} className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block text-slate-500 mb-1">Pickup PIN</label>
                <input
                  maxLength={6}
                  value={compareForm.pickupPincode}
                  onChange={(e) => setCompareForm({ ...compareForm, pickupPincode: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Delivery PIN</label>
                <input
                  maxLength={6}
                  value={compareForm.deliveryPincode}
                  onChange={(e) => setCompareForm({ ...compareForm, deliveryPincode: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Weight (kg)</label>
                <input
                  type="number"
                  step="0.05"
                  value={compareForm.weightKg}
                  onChange={(e) => setCompareForm({ ...compareForm, weightKg: Number(e.target.value) })}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Declared Value (₹)</label>
                <input
                  type="number"
                  value={compareForm.declaredValue}
                  onChange={(e) => setCompareForm({ ...compareForm, declaredValue: Number(e.target.value) })}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Length (cm)</label>
                <input
                  type="number"
                  value={compareForm.lengthCm}
                  onChange={(e) => setCompareForm({ ...compareForm, lengthCm: Number(e.target.value) })}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Breadth (cm)</label>
                <input
                  type="number"
                  value={compareForm.breadthCm}
                  onChange={(e) => setCompareForm({ ...compareForm, breadthCm: Number(e.target.value) })}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Height (cm)</label>
                <input
                  type="number"
                  value={compareForm.heightCm}
                  onChange={(e) => setCompareForm({ ...compareForm, heightCm: Number(e.target.value) })}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Payment Method</label>
                <select
                  value={compareForm.paymentMethod}
                  onChange={(e) =>
                    setCompareForm({
                      ...compareForm,
                      paymentMethod: e.target.value as 'PREPAID' | 'COD',
                    })
                  }
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  <option value="PREPAID">Prepaid</option>
                  <option value="COD">Cash on Delivery (COD)</option>
                </select>
              </div>
              <div className="col-span-2 sm:col-span-4 flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={testingCompare}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
                >
                  {testingCompare ? 'Comparing Providers...' : 'Compare All Providers'}
                </button>
              </div>
            </form>
          </div>

          {compareResult && (
            <>
              {/* Provider Eligibility Diagnostics */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Info className="w-4 h-4 text-indigo-600" />
                    <span>Provider Eligibility Diagnostics</span>
                  </h3>
                  <div className="text-xs text-slate-600 flex flex-wrap gap-3">
                    <span>
                      Distance:{' '}
                      <strong>
                        {compareResult.distanceKm !== null ? `${compareResult.distanceKm} km` : 'Unavailable'}
                      </strong>{' '}
                      ({compareResult.distanceSource})
                    </span>
                    <span>
                      Hyperlocal Threshold: <strong>{compareResult.hyperlocalMaxDistanceKm} km</strong>
                    </span>
                    <span>
                      Routing Mode: <strong>{compareResult.routingMode}</strong>
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div
                    className={`p-3.5 rounded-xl border ${
                      compareResult.eligibility.porter.eligible
                        ? 'bg-emerald-50/50 border-emerald-200'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold mb-1">
                      <span className="flex items-center gap-1.5 text-slate-900">
                        <Bike className="w-4 h-4 text-emerald-600" />
                        Porter ({compareResult.eligibility.porter.mode.toUpperCase()})
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded ${
                          compareResult.eligibility.porter.eligible
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {compareResult.eligibility.porter.reasonCode}
                      </span>
                    </div>
                    <p className="text-slate-600">{compareResult.eligibility.porter.explanation}</p>
                  </div>

                  <div
                    className={`p-3.5 rounded-xl border ${
                      compareResult.eligibility.shiprocket.eligible
                        ? 'bg-indigo-50/50 border-indigo-200'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold mb-1">
                      <span className="flex items-center gap-1.5 text-slate-900">
                        <Truck className="w-4 h-4 text-indigo-600" />
                        Shiprocket ({compareResult.eligibility.shiprocket.mode.toUpperCase()})
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded ${
                          compareResult.eligibility.shiprocket.eligible
                            ? 'bg-indigo-100 text-indigo-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {compareResult.eligibility.shiprocket.reasonCode}
                      </span>
                    </div>
                    <p className="text-slate-600">{compareResult.eligibility.shiprocket.explanation}</p>
                  </div>
                </div>
              </div>

              {/* Unified Comparison Table */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900">
                    {sortedCompareOptions.length} Unified Delivery Options ({compareResult.pickupPincode} → {compareResult.deliveryPincode})
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setCompareSortBy(compareSortBy === 'cost' ? 'time' : 'cost')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border text-xs"
                    >
                      <ArrowUpDown className="w-3.5 h-3.5" />
                      <span>Sort by: {compareSortBy === 'cost' ? 'Cost' : 'Fastest ETA'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => copyJson(compareResult)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border text-xs"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>Copy JSON</span>
                    </button>
                  </div>
                </div>

                {sortedCompareOptions.length === 0 ? (
                  <p className="text-xs text-red-600">No delivery options available for this route.</p>
                ) : (
                  <div className="overflow-x-auto border rounded-xl">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-50 border-b text-slate-500 uppercase">
                        <tr>
                          <th className="px-3 py-2.5">Provider</th>
                          <th className="px-3 py-2.5">Courier / Service</th>
                          <th className="px-3 py-2.5">Distance</th>
                          <th className="px-3 py-2.5">Delivery Charge</th>
                          <th className="px-3 py-2.5">Estimated Time</th>
                          <th className="px-3 py-2.5">Execution Mode</th>
                          <th className="px-3 py-2.5">Availability</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {sortedCompareOptions.map((o) => {
                          const isPorter = o.provider === 'porter';
                          return (
                            <tr key={o.quoteId} className={isPorter ? 'bg-emerald-50/30' : ''}>
                              <td className="px-3 py-2.5 font-bold uppercase">
                                <span className={`inline-flex items-center gap-1.5 ${isPorter ? 'text-emerald-700' : 'text-indigo-700'}`}>
                                  {isPorter ? <Bike className="w-3.5 h-3.5" /> : <Truck className="w-3.5 h-3.5" />}
                                  {o.provider}
                                </span>
                              </td>
                              <td className="px-3 py-2.5 font-medium text-slate-900">{o.serviceName}</td>
                              <td className="px-3 py-2.5">
                                {o.distanceKm !== null ? `${o.distanceKm} km` : 'N/A'}
                              </td>
                              <td className="px-3 py-2.5 font-bold text-slate-900">
                                ₹{(o.estimatedChargePaise / 100).toFixed(2)}
                              </td>
                              <td className="px-3 py-2.5">
                                {isPorter
                                  ? `${o.estimatedTotalMinutes} mins (incl. prep)`
                                  : `${o.estimatedDeliveryDays} d (${o.estimatedDeliveryDate || 'N/A'})`}
                              </td>
                              <td className="px-3 py-2.5">
                                <span
                                  className={`px-2 py-0.5 rounded font-semibold uppercase text-[10px] ${
                                    o.isMock
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-blue-100 text-blue-800'
                                  }`}
                                >
                                  {o.executionMode} {o.isMock ? '(Simulated)' : '(Live API)'}
                                </span>
                              </td>
                              <td className="px-3 py-2.5">
                                <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold text-[10px]">
                                  {o.availabilityStatus}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 2: PRESERVED SHIPROCKET-ONLY TESTER */}
      {activeTab === 'shiprocket' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <h2 className="text-base font-bold text-slate-900 mb-4">Shiprocket Courier Serviceability Tester</h2>
          <form onSubmit={handleTestServiceability} className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block text-slate-500 mb-1">Pickup PIN</label>
              <input
                maxLength={6}
                value={svcForm.pickupPincode}
                onChange={(e) => setSvcForm({ ...svcForm, pickupPincode: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">Delivery PIN</label>
              <input
                maxLength={6}
                value={svcForm.deliveryPincode}
                onChange={(e) => setSvcForm({ ...svcForm, deliveryPincode: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">Weight (kg)</label>
              <input
                type="number"
                step="0.05"
                value={svcForm.weightKg}
                onChange={(e) => setSvcForm({ ...svcForm, weightKg: Number(e.target.value) })}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">Declared Value (₹)</label>
              <input
                type="number"
                value={svcForm.declaredValue}
                onChange={(e) => setSvcForm({ ...svcForm, declaredValue: Number(e.target.value) })}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">Length (cm)</label>
              <input
                type="number"
                value={svcForm.lengthCm}
                onChange={(e) => setSvcForm({ ...svcForm, lengthCm: Number(e.target.value) })}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">Breadth (cm)</label>
              <input
                type="number"
                value={svcForm.breadthCm}
                onChange={(e) => setSvcForm({ ...svcForm, breadthCm: Number(e.target.value) })}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">Height (cm)</label>
              <input
                type="number"
                value={svcForm.heightCm}
                onChange={(e) => setSvcForm({ ...svcForm, heightCm: Number(e.target.value) })}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-2 py-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={svcForm.cod}
                  onChange={(e) => setSvcForm({ ...svcForm, cod: e.target.checked })}
                />
                <span className="font-medium text-slate-700">Cash on Delivery</span>
              </label>
            </div>
            <div className="col-span-2 sm:col-span-4 flex justify-end pt-2">
              <button
                type="submit"
                disabled={testingSvc}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
              >
                {testingSvc ? 'Checking...' : 'Check Courier Availability'}
              </button>
            </div>
          </form>

          {svcResult && (
            <div className="mt-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-800">
                  {svcResult.serviceable
                    ? `${sortedCouriers.length} Couriers Available`
                    : 'PIN Code Not Serviceable'}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setSortBy(sortBy === 'cost' ? 'days' : 'cost')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border text-xs"
                  >
                    <ArrowUpDown className="w-3.5 h-3.5" />
                    <span>Sort by: {sortBy === 'cost' ? 'Cost' : 'ETA'}</span>
                  </button>
                  <button
                    onClick={() => copyJson(svcResult)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border text-xs"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>Copy JSON</span>
                  </button>
                </div>
              </div>

              {sortedCouriers.length > 0 && (
                <div className="overflow-x-auto border rounded-xl">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 border-b text-slate-500 uppercase">
                      <tr>
                        <th className="px-3 py-2.5">ID</th>
                        <th className="px-3 py-2.5">Courier</th>
                        <th className="px-3 py-2.5">Freight</th>
                        <th className="px-3 py-2.5">COD Fee</th>
                        <th className="px-3 py-2.5">Total</th>
                        <th className="px-3 py-2.5">Est. Days</th>
                        <th className="px-3 py-2.5">ETD</th>
                        <th className="px-3 py-2.5">Mode</th>
                        <th className="px-3 py-2.5">Rating</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {sortedCouriers.map((c) => (
                        <tr key={c.courierId}>
                          <td className="px-3 py-2 font-mono">{c.courierId}</td>
                          <td className="px-3 py-2 font-medium text-slate-900">{c.courierName}</td>
                          <td className="px-3 py-2">₹{c.freightCharge}</td>
                          <td className="px-3 py-2">₹{c.codCharge}</td>
                          <td className="px-3 py-2 font-bold text-indigo-700">₹{c.totalCharge}</td>
                          <td className="px-3 py-2">{c.estimatedDeliveryDays} d</td>
                          <td className="px-3 py-2">{c.estimatedDeliveryDate || 'Unavailable'}</td>
                          <td className="px-3 py-2">{c.transportMode}</td>
                          <td className="px-3 py-2">{c.rating ?? 'Unavailable'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
