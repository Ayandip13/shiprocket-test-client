import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Zap, RotateCcw, AlertTriangle, Wallet, Map, ShieldCheck, Play } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { apiClient, getApiErrorMessage } from '../../api/client';
import { addToast } from '../../store/uiSlice';
import { StatusBadge } from '../../components/StatusBadge';

type EcoTab = 'wb' | 'hyperlocal' | 'quick' | 'returns' | 'ndr' | 'billing' | 'matrix';

export function AdminEcosystemPage() {
  const dispatch = useDispatch();
  const [tab, setTab] = useState<EcoTab>('wb');

  // Native Hyperlocal state
  const [hlForm, setHlForm] = useState({
    pickupPincode: '700110',
    deliveryPincode: '700114',
    pickupLat: 22.6987,
    pickupLng: 88.3895,
    dropLat: 22.7124,
    dropLng: 88.3765,
    weightKg: 0.5,
    strategy: 'only_local' as 'only_local' | 'coordinate_hyperlocal',
  });
  const [hlRes, setHlRes] = useState<Record<string, unknown> | null>(null);

  // Shiprocket Quick state
  const [quickRes, setQuickRes] = useState<Record<string, unknown> | null>(null);

  // Reverse/QC state
  const [revForm, setRevForm] = useState({
    pickupPincode: '743165',
    deliveryPincode: '700073',
    weightKg: 0.5,
    qcCheck: true,
  });
  const [revRes, setRevRes] = useState<Record<string, unknown> | null>(null);

  // West Bengal suite state
  const [wbRes, setWbRes] = useState<Array<Record<string, unknown>> | null>(null);
  const [runningWb, setRunningWb] = useState(false);

  const { data: ndrData } = useQuery({
    queryKey: ['admin-ndr'],
    queryFn: async () => (await apiClient.get('/admin/logistics/ndr')).data.data,
    enabled: tab === 'ndr',
  });

  const { data: billingData } = useQuery({
    queryKey: ['admin-billing'],
    queryFn: async () => (await apiClient.get('/admin/logistics/billing-reconciliation')).data.data,
    enabled: tab === 'billing',
  });

  const { data: providersData } = useQuery({
    queryKey: ['admin-providers-matrix'],
    queryFn: async () => (await apiClient.get('/admin/logistics/providers')).data.data,
    enabled: tab === 'matrix',
  });

  const runWbSuite = async () => {
    setRunningWb(true);
    try {
      const res = await apiClient.post('/admin/logistics/west-bengal-suite');
      setWbRes(res.data.data.scenarios);
      dispatch(addToast({ type: 'success', message: 'West Bengal 7-scenario suite completed' }));
    } catch (err) {
      dispatch(addToast({ type: 'error', message: getApiErrorMessage(err) }));
    } finally {
      setRunningWb(false);
    }
  };

  const runHyperlocal = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiClient.post('/admin/logistics/shiprocket/test-hyperlocal', {
        ...hlForm,
        pickupLat: Number(hlForm.pickupLat),
        pickupLng: Number(hlForm.pickupLng),
        dropLat: Number(hlForm.dropLat),
        dropLng: Number(hlForm.dropLng),
        weightKg: Number(hlForm.weightKg),
      });
      setHlRes(res.data.data);
    } catch (err) {
      dispatch(addToast({ type: 'error', message: getApiErrorMessage(err) }));
    }
  };

  const runQuickQuote = async () => {
    try {
      const res = await apiClient.post('/admin/logistics/shiprocket-quick/test-quote', {
        pickup: {
          addressLine1: 'Sodepur',
          city: 'Kolkata',
          pincode: hlForm.pickupPincode,
          latitude: Number(hlForm.pickupLat),
          longitude: Number(hlForm.pickupLng),
        },
        drop: {
          addressLine1: 'Khardaha',
          city: 'Kolkata',
          pincode: hlForm.deliveryPincode,
          latitude: Number(hlForm.dropLat),
          longitude: Number(hlForm.dropLng),
        },
        distanceKm: 2.59,
        estimatedTravelMinutes: 16,
        weightKg: Number(hlForm.weightKg),
        declaredValueInr: 350,
        cod: false,
      });
      setQuickRes(res.data.data);
    } catch (err) {
      dispatch(addToast({ type: 'error', message: getApiErrorMessage(err) }));
    }
  };

  const runReverseCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiClient.post('/admin/logistics/shiprocket/test-reverse-serviceability', {
        ...revForm,
        weightKg: Number(revForm.weightKg),
      });
      setRevRes(res.data.data);
    } catch (err) {
      dispatch(addToast({ type: 'error', message: getApiErrorMessage(err) }));
    }
  };

  const tabs: Array<{ id: EcoTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'wb', label: 'West Bengal Suite', icon: Map },
    { id: 'hyperlocal', label: 'Native Hyperlocal', icon: Zap },
    { id: 'quick', label: 'Shiprocket Quick', icon: Zap },
    { id: 'returns', label: 'Returns & QC', icon: RotateCcw },
    { id: 'ndr', label: 'NDR & RTO', icon: AlertTriangle },
    { id: 'billing', label: 'Billing & Wallet', icon: Wallet },
    { id: 'matrix', label: 'Capability Matrix', icon: ShieldCheck },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <h1 className="text-xl font-bold text-slate-900">Shiprocket Ecosystem &amp; Advanced Operations</h1>
        <p className="text-xs text-slate-500 mt-1">
          Test native hyperlocal (`only_local=1`, `is_new_hyperlocal=1`), Shiprocket Quick, reverse QC (`is_return=1`, `qc_check=1`), NDR/RTO, billing reconciliation, and West Bengal routes.
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border ${
                  tab === t.id
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB: WEST BENGAL SUITE */}
      {tab === 'wb' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">West Bengal 7-Scenario Serviceability Matrix</h2>
              <p className="text-xs text-slate-500">
                Tests 700110↔700114, 700110→700110, 700073→700016, 700073→743165, 700073→741101, and 700073→734001 across all providers.
              </p>
            </div>
            <button
              onClick={runWbSuite}
              disabled={runningWb}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{runningWb ? 'Running Suite...' : 'Run West Bengal Suite'}</span>
            </button>
          </div>

          {wbRes && (
            <div className="overflow-x-auto border rounded-xl">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 border-b text-slate-500 uppercase">
                  <tr>
                    <th className="px-3 py-2.5">Scenario</th>
                    <th className="px-3 py-2.5">Route</th>
                    <th className="px-3 py-2.5">Distance</th>
                    <th className="px-3 py-2.5">Porter</th>
                    <th className="px-3 py-2.5">Total Options</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {wbRes.map((sc: Record<string, unknown>) => {
                    const elig = sc.eligibility as { porter?: { reasonCode?: string } };
                    const opts = sc.options as Array<unknown>;
                    return (
                      <tr key={String(sc.scenarioId)}>
                        <td className="px-3 py-2.5 font-semibold">{String(sc.name)}</td>
                        <td className="px-3 py-2.5 font-mono">
                          {String(sc.pickupPincode)} → {String(sc.deliveryPincode)}
                        </td>
                        <td className="px-3 py-2.5">
                          {sc.distanceKm !== null ? `${sc.distanceKm} km (${sc.distanceSource})` : 'N/A'}
                        </td>
                        <td className="px-3 py-2.5">{elig?.porter?.reasonCode}</td>
                        <td className="px-3 py-2.5 font-bold">{opts?.length ?? 0} options</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB: NATIVE HYPERLOCAL */}
      {tab === 'hyperlocal' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Shiprocket Native Hyperlocal Tester</h2>
          <form onSubmit={runHyperlocal} className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <input value={hlForm.pickupPincode} onChange={(e) => setHlForm({ ...hlForm, pickupPincode: e.target.value })} placeholder="Pickup PIN" className="px-3 py-2 border rounded-lg" />
            <input value={hlForm.deliveryPincode} onChange={(e) => setHlForm({ ...hlForm, deliveryPincode: e.target.value })} placeholder="Drop PIN" className="px-3 py-2 border rounded-lg" />
            <select value={hlForm.strategy} onChange={(e) => setHlForm({ ...hlForm, strategy: e.target.value as 'only_local' | 'coordinate_hyperlocal' })} className="px-3 py-2 border rounded-lg">
              <option value="only_local">only_local=1</option>
              <option value="coordinate_hyperlocal">is_new_hyperlocal=1 (coords)</option>
            </select>
            <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-semibold">
              Check Hyperlocal
            </button>
          </form>
          {hlRes && (
            <pre className="p-4 rounded-xl bg-slate-900 text-emerald-300 text-xs overflow-x-auto">
              {JSON.stringify(hlRes, null, 2)}
            </pre>
          )}
        </div>
      )}

      {/* TAB: SHIPROCKET QUICK */}
      {tab === 'quick' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Shiprocket Quick Integration Tester</h2>
              <p className="text-xs text-slate-500">Tests mock Shiprocket Quick quotes (live requires Quick module activation).</p>
            </div>
            <button onClick={runQuickQuote} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold">
              Test Quick Quote (700110 → 700114)
            </button>
          </div>
          {quickRes && (
            <pre className="p-4 rounded-xl bg-slate-900 text-emerald-300 text-xs overflow-x-auto">
              {JSON.stringify(quickRes, null, 2)}
            </pre>
          )}
        </div>
      )}

      {/* TAB: RETURNS & QC */}
      {tab === 'returns' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Reverse &amp; QC Serviceability (`is_return=1`, `qc_check=1`)</h2>
          <form onSubmit={runReverseCheck} className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs items-center">
            <input value={revForm.pickupPincode} onChange={(e) => setRevForm({ ...revForm, pickupPincode: e.target.value })} placeholder="Buyer Pickup PIN" className="px-3 py-2 border rounded-lg" />
            <input value={revForm.deliveryPincode} onChange={(e) => setRevForm({ ...revForm, deliveryPincode: e.target.value })} placeholder="Seller Return PIN" className="px-3 py-2 border rounded-lg" />
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={revForm.qcCheck} onChange={(e) => setRevForm({ ...revForm, qcCheck: e.target.checked })} />
              <span>Enable QC Check (`qc_check=1`)</span>
            </label>
            <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-semibold">
              Check Reverse Couriers
            </button>
          </form>
          {revRes && (
            <pre className="p-4 rounded-xl bg-slate-900 text-emerald-300 text-xs overflow-x-auto">
              {JSON.stringify(revRes, null, 2)}
            </pre>
          )}
        </div>
      )}

      {/* TAB: NDR & RTO */}
      {tab === 'ndr' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">NDR &amp; RTO Exception Monitor</h2>
          <div className="text-xs text-slate-600">
            Active NDR Shipments: <strong>{ndrData?.ndrShipments?.length ?? 0}</strong> • RTO Shipments:{' '}
            <strong>{ndrData?.rtoShipments?.length ?? 0}</strong>
          </div>
          {[...(ndrData?.ndrShipments || []), ...(ndrData?.rtoShipments || [])].map(
            (s: { _id: string; externalOrderReference: string; normalizedStatus: string; awbNumber?: string }) => (
              <div key={s._id} className="p-3 rounded-xl border flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold">{s.externalOrderReference}</span>
                  <span className="ml-2 font-mono text-slate-500">AWB: {s.awbNumber || 'N/A'}</span>
                </div>
                <StatusBadge status={s.normalizedStatus} />
              </div>
            )
          )}
        </div>
      )}

      {/* TAB: BILLING & WALLET */}
      {tab === 'billing' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Shipping Cost Reconciliation &amp; Wallet</h2>
          {billingData?.walletBalance && (
            <pre className="p-3 rounded-xl bg-slate-50 border text-xs overflow-x-auto">
              Wallet Balance Response: {JSON.stringify(billingData.walletBalance, null, 2)}
            </pre>
          )}
          <div className="overflow-x-auto border rounded-xl">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b text-slate-500 uppercase">
                <tr>
                  <th className="px-3 py-2">Order Ref</th>
                  <th className="px-3 py-2">Provider</th>
                  <th className="px-3 py-2">Quoted</th>
                  <th className="px-3 py-2">Actual</th>
                  <th className="px-3 py-2">RTO / Cancel</th>
                  <th className="px-3 py-2">Total Expense</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {(billingData?.ledger || []).map((row: Record<string, unknown>) => (
                  <tr key={String(row.shipmentId)}>
                    <td className="px-3 py-2 font-semibold">{String(row.orderRef)}</td>
                    <td className="px-3 py-2 uppercase">{String(row.provider)}</td>
                    <td className="px-3 py-2">₹{(Number(row.quotedPaise) / 100).toFixed(2)}</td>
                    <td className="px-3 py-2">₹{(Number(row.actualPaise) / 100).toFixed(2)}</td>
                    <td className="px-3 py-2">
                      ₹{((Number(row.rtoChargePaise) + Number(row.cancellationChargePaise)) / 100).toFixed(2)}
                    </td>
                    <td className="px-3 py-2 font-bold">₹{(Number(row.totalLogisticsExpensePaise) / 100).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: CAPABILITY MATRIX */}
      {tab === 'matrix' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Provider Capability Discovery Matrix</h2>
          <pre className="p-4 rounded-xl bg-slate-900 text-emerald-300 text-xs overflow-x-auto">
            {JSON.stringify(providersData?.providers || [], null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}

