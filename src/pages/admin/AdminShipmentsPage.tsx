import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useDispatch } from 'react-redux';
import { apiClient, getApiErrorMessage } from '../../api/client';
import { StatusBadge } from '../../components/StatusBadge';
import { addToast } from '../../store/uiSlice';

const SIMULATABLE_STATUSES = [
  'PICKED_UP',
  'IN_TRANSIT',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'NDR',
  'RTO_INITIATED',
  'RTO_DELIVERED',
  'RETURN_IN_TRANSIT',
  'RETURN_COMPLETED',
];

export function AdminShipmentsPage() {
  const queryClient = useQueryClient();
  const dispatch = useDispatch();
  const [selectedStatus, setSelectedStatus] = useState<Record<string, string>>({});

  const { data: shipments } = useQuery({
    queryKey: ['admin-shipments'],
    queryFn: async () => (await apiClient.get('/admin/logistics/shipments')).data.data.shipments,
  });

  const handleSimulate = async (shipmentId: string) => {
    const status = selectedStatus[shipmentId] || 'IN_TRANSIT';
    try {
      await apiClient.post('/admin/logistics/mock/simulate-event', {
        shipmentId,
        status,
      });
      dispatch(addToast({ type: 'success', message: `Simulated ${status} event` }));
      queryClient.invalidateQueries({ queryKey: ['admin-shipments'] });
    } catch (err) {
      dispatch(addToast({ type: 'error', message: getApiErrorMessage(err) }));
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-900">Marketplace Shipments &amp; Mock Event Simulator</h1>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 border-b text-slate-500 uppercase">
            <tr>
              <th className="px-4 py-3">Ref</th>
              <th className="px-4 py-3">AWB</th>
              <th className="px-4 py-3">Courier</th>
              <th className="px-4 py-3">Mode</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Simulate Event (Mock Only)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(shipments || []).map(
              (s: {
                _id: string;
                externalOrderReference: string;
                awbNumber?: string;
                courierName?: string;
                expectedCourierName: string;
                operatingMode: string;
                isSimulated: boolean;
                normalizedStatus: string;
              }) => (
                <tr key={s._id}>
                  <td className="px-4 py-3 font-semibold text-slate-900">{s.externalOrderReference}</td>
                  <td className="px-4 py-3 font-mono">{s.awbNumber || 'Pending'}</td>
                  <td className="px-4 py-3">{s.courierName || s.expectedCourierName}</td>
                  <td className="px-4 py-3 uppercase">{s.operatingMode}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={s.normalizedStatus} />
                  </td>
                  <td className="px-4 py-3">
                    {s.isSimulated ? (
                      <div className="flex items-center gap-2">
                        <select
                          value={selectedStatus[s._id] || 'IN_TRANSIT'}
                          onChange={(e) =>
                            setSelectedStatus({ ...selectedStatus, [s._id]: e.target.value })
                          }
                          className="px-2 py-1 border rounded text-xs"
                        >
                          {SIMULATABLE_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                        <button
                          onClick={() => handleSimulate(s._id)}
                          className="px-2.5 py-1 rounded bg-indigo-600 text-white font-medium"
                        >
                          Trigger
                        </button>
                      </div>
                    ) : (
                      <span className="text-slate-400">Live shipment</span>
                    )}
                  </td>
                </tr>
              )
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

