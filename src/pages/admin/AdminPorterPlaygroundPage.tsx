import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bike, Play } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { apiClient, getApiErrorMessage } from '../../api/client';
import { StatusBadge } from '../../components/StatusBadge';
import { addToast } from '../../store/uiSlice';

const PORTER_SIM_STATES = [
  'DRIVER_ASSIGNED',
  'DRIVER_EN_ROUTE_TO_PICKUP',
  'DRIVER_ARRIVED_AT_PICKUP',
  'PICKED_UP',
  'IN_TRANSIT',
  'ARRIVED_AT_DESTINATION',
  'DELIVERED',
  'DRIVER_UNAVAILABLE',
  'CANCELLED',
];

export function AdminPorterPlaygroundPage() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();

  const [quoteForm, setQuoteForm] = useState({
    pickupAddress: '15 Bankim Chatterjee Street, College Street',
    pickupCity: 'Kolkata',
    pickupPincode: '700073',
    pickupLat: 22.5762,
    pickupLng: 88.3639,
    dropAddress: '21 Park Street',
    dropCity: 'Kolkata',
    dropPincode: '700016',
    dropLat: 22.5535,
    dropLng: 88.3526,
    distanceKm: 3.2,
    weightKg: 0.5,
  });
  const [quoteRes, setQuoteRes] = useState<Record<string, unknown> | null>(null);
  const [simStatusMap, setSimStatusMap] = useState<Record<string, string>>({});

  const { data: bookingsData } = useQuery({
    queryKey: ['admin-porter-bookings'],
    queryFn: async () => (await apiClient.get('/admin/logistics/porter/bookings')).data.data,
  });

  const handleTestQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiClient.post('/admin/logistics/porter/test-quote', {
        pickup: {
          addressLine1: quoteForm.pickupAddress,
          city: quoteForm.pickupCity,
          pincode: quoteForm.pickupPincode,
          latitude: Number(quoteForm.pickupLat),
          longitude: Number(quoteForm.pickupLng),
        },
        drop: {
          addressLine1: quoteForm.dropAddress,
          city: quoteForm.dropCity,
          pincode: quoteForm.dropPincode,
          latitude: Number(quoteForm.dropLat),
          longitude: Number(quoteForm.dropLng),
        },
        distanceKm: Number(quoteForm.distanceKm),
        estimatedTravelMinutes: Math.max(12, Math.round(Number(quoteForm.distanceKm) * 3.5 + 8)),
        weightKg: Number(quoteForm.weightKg),
        declaredValueInr: 350,
        cod: false,
      });
      setQuoteRes(res.data.data);
      dispatch(addToast({ type: 'success', message: 'Porter quotation retrieved' }));
    } catch (err) {
      dispatch(addToast({ type: 'error', message: getApiErrorMessage(err) }));
    }
  };

  const handleSimulatePorterEvent = async (shipmentId: string) => {
    const status = simStatusMap[shipmentId] || 'DRIVER_ASSIGNED';
    try {
      await apiClient.post('/admin/logistics/mock/porter/simulate-event', {
        shipmentId,
        status,
      });
      dispatch(addToast({ type: 'success', message: `Simulated Porter ${status}` }));
      queryClient.invalidateQueries({ queryKey: ['admin-porter-bookings'] });
    } catch (err) {
      dispatch(addToast({ type: 'error', message: getApiErrorMessage(err) }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Bike className="w-5 h-5 text-emerald-600" />
            <span>Porter Hyperlocal API Playground</span>
          </h1>
          <span className="text-xs px-2.5 py-1 rounded bg-amber-50 text-amber-800 border border-amber-200 font-medium">
            Mock Porter Active (Live requires Enterprise onboarding)
          </span>
        </div>

        <form onSubmit={handleTestQuote} className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <input value={quoteForm.pickupPincode} onChange={(e) => setQuoteForm({ ...quoteForm, pickupPincode: e.target.value })} placeholder="Pickup PIN" className="px-3 py-2 border rounded-lg" />
          <input value={quoteForm.dropPincode} onChange={(e) => setQuoteForm({ ...quoteForm, dropPincode: e.target.value })} placeholder="Drop PIN" className="px-3 py-2 border rounded-lg" />
          <input type="number" step="0.1" value={quoteForm.distanceKm} onChange={(e) => setQuoteForm({ ...quoteForm, distanceKm: Number(e.target.value) })} placeholder="Distance km" className="px-3 py-2 border rounded-lg" />
          <input type="number" step="0.1" value={quoteForm.weightKg} onChange={(e) => setQuoteForm({ ...quoteForm, weightKg: Number(e.target.value) })} placeholder="Weight kg" className="px-3 py-2 border rounded-lg" />
          <div className="col-span-2 sm:col-span-4 flex justify-end">
            <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white font-semibold">
              <Play className="w-3.5 h-3.5" />
              <span>Test Porter Quote</span>
            </button>
          </div>
        </form>

        {quoteRes && (
          <pre className="p-4 rounded-xl bg-slate-900 text-emerald-300 text-xs overflow-x-auto">
            {JSON.stringify(quoteRes, null, 2)}
          </pre>
        )}
      </div>

      {/* Porter Bookings & Mock Simulator */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        <div className="px-5 py-3.5 border-b font-semibold text-sm">
          Porter Bookings &amp; Event Simulator
        </div>
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 border-b text-slate-500 uppercase">
            <tr>
              <th className="px-4 py-3">Order Ref</th>
              <th className="px-4 py-3">Booking ID</th>
              <th className="px-4 py-3">Driver</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Simulate Event</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {(bookingsData?.shipments || []).length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                  No Porter bookings yet. Place a local order with Porter and dispatch it from Seller Portal.
                </td>
              </tr>
            ) : (
              bookingsData.shipments.map(
                (s: {
                  _id: string;
                  externalOrderReference: string;
                  providerBookingId?: string;
                  driverInfo?: { name?: string };
                  normalizedStatus: string;
                  isSimulated: boolean;
                }) => (
                  <tr key={s._id}>
                    <td className="px-4 py-3 font-semibold">{s.externalOrderReference}</td>
                    <td className="px-4 py-3 font-mono">{s.providerBookingId || 'Pending'}</td>
                    <td className="px-4 py-3">{s.driverInfo?.name || 'Unassigned'}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={s.normalizedStatus} />
                    </td>
                    <td className="px-4 py-3">
                      {s.isSimulated && (
                        <div className="flex items-center gap-2">
                          <select
                            value={simStatusMap[s._id] || 'DRIVER_ASSIGNED'}
                            onChange={(e) =>
                              setSimStatusMap({ ...simStatusMap, [s._id]: e.target.value })
                            }
                            className="px-2 py-1 border rounded"
                          >
                            {PORTER_SIM_STATES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                          <button
                            onClick={() => handleSimulatePorterEvent(s._id)}
                            className="px-2.5 py-1 rounded bg-emerald-600 text-white font-medium"
                          >
                            Trigger
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                )
              )
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

