import { useQuery } from '@tanstack/react-query';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { apiClient } from '../../api/client';

export function AdminLogsPage() {
  const { data: health } = useQuery({
    queryKey: ['admin-health'],
    queryFn: async () => (await apiClient.get('/admin/logistics/health')).data.data,
  });

  const { data: logs } = useQuery({
    queryKey: ['admin-logs'],
    queryFn: async () => (await apiClient.get('/admin/logistics/logs')).data.data.logs,
  });

  const chartData = (health?.endpointCounts || []).map((e: { _id: string; count: number }) => ({
    endpoint: e._id.replace('/mock/', '').replace('/v1/external/', ''),
    count: e.count,
  }));

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-900">API Health &amp; Redacted Request Logs</h1>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <span className="text-xs text-slate-500">Total API Calls</span>
          <p className="text-2xl font-bold text-slate-900">{health?.metrics?.totalApiCalls ?? 0}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <span className="text-xs text-slate-500">Successful</span>
          <p className="text-2xl font-bold text-emerald-600">{health?.metrics?.successfulCalls ?? 0}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <span className="text-xs text-slate-500">Failed</span>
          <p className="text-2xl font-bold text-red-600">{health?.metrics?.failedApiCalls ?? 0}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <span className="text-xs text-slate-500">Avg Latency</span>
          <p className="text-2xl font-bold text-indigo-600">{health?.metrics?.avgLatencyMs ?? 0} ms</p>
        </div>
      </div>

      {chartData.length > 0 && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200">
          <h2 className="text-sm font-bold text-slate-900 mb-4">Endpoint Request Distribution</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="endpoint" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 font-semibold text-sm">
          Recent API Calls (Sensitive Fields Redacted)
        </div>
        <div className="divide-y divide-slate-100 max-h-[500px] overflow-y-auto">
          {(logs || []).map(
            (log: {
              _id: string;
              provider: string;
              httpMethod: string;
              endpoint: string;
              httpStatus: number;
              responseDurationMs: number;
              correlationId: string;
              timestamp: string;
              redactedRequestData: unknown;
              redactedResponseData: unknown;
            }) => (
              <details key={log._id} className="p-4 text-xs">
                <summary className="cursor-pointer flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-slate-100 font-mono font-bold">
                      {log.httpMethod}
                    </span>
                    <span className="font-mono text-slate-800">{log.endpoint}</span>
                  </div>
                  <div className="flex items-center gap-3 text-slate-500">
                    <span className={log.httpStatus >= 400 ? 'text-red-600 font-bold' : 'text-emerald-600 font-bold'}>
                      HTTP {log.httpStatus}
                    </span>
                    <span>{log.responseDurationMs} ms</span>
                    <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
                  </div>
                </summary>
                <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
                  <pre className="p-3 rounded-lg bg-slate-50 border overflow-x-auto">
                    {JSON.stringify(log.redactedRequestData, null, 2)}
                  </pre>
                  <pre className="p-3 rounded-lg bg-slate-900 text-slate-100 overflow-x-auto">
                    {JSON.stringify(log.redactedResponseData, null, 2)}
                  </pre>
                </div>
              </details>
            )
          )}
        </div>
      </div>
    </div>
  );
}

