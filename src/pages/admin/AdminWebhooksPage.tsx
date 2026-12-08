import { useQuery, useQueryClient } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { apiClient, getApiErrorMessage } from '../../api/client';
import { addToast } from '../../store/uiSlice';

export function AdminWebhooksPage() {
  const queryClient = useQueryClient();
  const dispatch = useDispatch();

  const { data: webhooks } = useQuery({
    queryKey: ['admin-webhooks'],
    queryFn: async () => (await apiClient.get('/admin/logistics/webhooks')).data.data.webhooks,
  });

  const handleReplay = async (id: string) => {
    try {
      await apiClient.post(`/admin/logistics/webhooks/${id}/replay`);
      dispatch(addToast({ type: 'success', message: 'Webhook replayed safely' }));
      queryClient.invalidateQueries({ queryKey: ['admin-webhooks'] });
    } catch (err) {
      dispatch(addToast({ type: 'error', message: getApiErrorMessage(err) }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <h1 className="text-xl font-bold text-slate-900">Shiprocket Webhook Monitor</h1>
        <p className="text-xs text-slate-600 mt-1">
          Configure Shiprocket webhook URL to <code className="bg-slate-100 px-1.5 py-0.5 rounded">https://your-https-domain/api/webhooks/logistics-events</code> (avoids Shiprocket&apos;s URL keyword filter on &quot;shiprocket&quot;/&quot;sr&quot;) with header <code className="bg-slate-100 px-1.5 py-0.5 rounded">x-api-key</code>.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
        {!webhooks || webhooks.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No webhook events received yet.</div>
        ) : (
          webhooks.map(
            (w: {
              _id: string;
              awbNumber?: string;
              processingStatus: string;
              normalizedStatus?: string;
              receivedAt: string;
              processingError?: string;
              redactedPayload: unknown;
            }) => (
              <div key={w._id} className="p-4 text-xs space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-slate-900">AWB: {w.awbNumber || 'N/A'}</span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 font-medium">{w.processingStatus}</span>
                    {w.normalizedStatus && (
                      <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-medium">
                        {w.normalizedStatus}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-slate-500">{new Date(w.receivedAt).toLocaleString()}</span>
                    <button
                      onClick={() => handleReplay(w._id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 hover:bg-slate-50"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Replay</span>
                    </button>
                  </div>
                </div>
                {w.processingError && <p className="text-red-600">{w.processingError}</p>}
                <pre className="p-2.5 rounded bg-slate-50 border overflow-x-auto">
                  {JSON.stringify(w.redactedPayload, null, 2)}
                </pre>
              </div>
            )
          )
        )}
      </div>
    </div>
  );
}

