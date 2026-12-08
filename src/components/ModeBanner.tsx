import { AlertTriangle, FlaskConical, ShieldCheck } from 'lucide-react';
import { useLogisticsConfig } from '../hooks/useLogisticsConfig';

export function ModeBanner() {
  const { data: config } = useLogisticsConfig();
  if (!config) return null;

  const srMode = config.shiprocketMode || config.mode;
  const porterMode = config.porterMode || 'mock';
  const anyLiveWrite = srMode === 'live_write' || porterMode === 'live_write';
  const anyLiveRead = srMode === 'live_readonly' || porterMode === 'live_readonly';

  const bgClass = anyLiveWrite
    ? 'bg-red-50 border-red-200 text-red-900'
    : anyLiveRead
      ? 'bg-blue-50 border-blue-200 text-blue-900'
      : 'bg-amber-50 border-amber-200 text-amber-900';

  return (
    <div className={`border-b px-4 py-1.5 text-xs ${bgClass}`}>
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 font-medium">
          {anyLiveWrite ? (
            <AlertTriangle className="w-3.5 h-3.5 text-red-600 shrink-0" />
          ) : anyLiveRead ? (
            <ShieldCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" />
          ) : (
            <FlaskConical className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          )}
          <span>
            HYBRID LOGISTICS: Shiprocket <strong>{srMode.toUpperCase()}</strong> • Porter{' '}
            <strong>{porterMode.toUpperCase()}</strong>
            {config.hyperlocalMaxDistanceKm ? ` (Hyperlocal ≤ ${config.hyperlocalMaxDistanceKm} km)` : ''}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] px-2 py-0.5 rounded bg-white/70 border border-current/20 font-semibold">
            SR: {srMode.toUpperCase()}
          </span>
          <span className="text-[11px] px-2 py-0.5 rounded bg-white/70 border border-current/20 font-semibold">
            Porter: {porterMode.toUpperCase()}
          </span>
        </div>
      </div>
    </div>
  );
}
