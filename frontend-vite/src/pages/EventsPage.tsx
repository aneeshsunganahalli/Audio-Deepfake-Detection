import { useQuery } from '@tanstack/react-query';
import { fetchLogs } from '@/lib/api';
import { Activity, ShieldAlert, LogIn, LogOut, CheckCircle } from 'lucide-react';

export function EventsPage() {
  const { data: logs, isLoading, error } = useQuery({
    queryKey: ['logs'],
    queryFn: fetchLogs,
    refetchInterval: 5000,
  });

  if (isLoading) return <div className="p-8 text-sm text-neutral-500">Loading system events...</div>;
  if (error) return <div className="p-8 text-sm text-red-600">Failed to load system events.</div>;

  const getEventIcon = (type: string) => {
    if (type.includes('START')) return <LogIn className="w-4 h-4 text-emerald-700" />;
    if (type.includes('STOP')) return <LogOut className="w-4 h-4 text-neutral-600" />;
    if (type.includes('ERROR')) return <ShieldAlert className="w-4 h-4 text-red-600" />;
    return <CheckCircle className="w-4 h-4 text-neutral-700" />;
  };

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto w-full">
      <div className="flex items-center gap-2.5 mb-6">
        <Activity className="w-5 h-5 text-neutral-950" />
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-neutral-950">System Events</h1>
          <p className="text-sm text-neutral-500 mt-0.5">
            Gateway connection and session lifecycle logs.
          </p>
        </div>
      </div>

      {logs && logs.length > 0 ? (
        <div className="bg-white border border-neutral-200 rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-neutral-50 text-neutral-500 border-b border-neutral-200 text-xs">
              <tr>
                <th className="px-5 py-3.5 font-medium">Timestamp</th>
                <th className="px-5 py-3.5 font-medium">Event Type</th>
                <th className="px-5 py-3.5 font-medium">Call ID</th>
                <th className="px-5 py-3.5 font-medium">Session ID</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {logs.map((log: any) => (
                <tr key={log.id} className="hover:bg-neutral-50/70 transition-colors">
                  <td className="px-5 py-3.5 font-mono text-neutral-500 text-xs">
                    {new Date(log.timestamp || log.created_at).toLocaleString()}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2">
                      {getEventIcon(log.event_type)}
                      <span className="font-medium text-neutral-900 text-xs">{log.event_type}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs text-neutral-700">
                    {log.call_id || '—'}
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs text-neutral-500">
                    {log.session_id || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-neutral-50 border border-neutral-200 rounded-2xl p-12 text-center text-sm text-neutral-500">
          No events recorded in the system yet.
        </div>
      )}
    </div>
  );
}
