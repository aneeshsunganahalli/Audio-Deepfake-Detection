import { useQuery } from '@tanstack/react-query';
import { fetchStats } from '@/lib/api';
import { MlApi } from '@/lib/mlApi';
import { ModelStatus } from '@/lib/types';
import { HardDrive, Activity, PhoneCall, Database, Clock, Server } from 'lucide-react';
import { useEffect, useState } from 'react';

export function SystemPage() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['stats'],
    queryFn: fetchStats,
    refetchInterval: 5000,
  });

  const [vsStatus, setVsStatus] = useState<ModelStatus | null>(null);
  const [mlOnline, setMlOnline] = useState(false);
  const [gatewayStatus, setGatewayStatus] = useState<'loading' | 'online' | 'offline'>('loading');
  const [dbStatus, setDbStatus] = useState<'loading' | 'online' | 'offline'>('loading');

  useEffect(() => {
    MlApi.getModels()
      .then((data) => {
        setMlOnline(true);
        if (data?.models?.dhwani) {
          setVsStatus(data.models.dhwani);
        }
      })
      .catch(() => {
        setMlOnline(false);
        setVsStatus(null);
      });

    fetchStats()
      .then(() => {
        setGatewayStatus('online');
        setDbStatus('online');
      })
      .catch(() => {
        setGatewayStatus('offline');
        setDbStatus('offline');
      });
  }, []);

  if (isLoading && gatewayStatus === 'loading') {
    return <div className="p-8 text-sm text-neutral-500">Loading system metrics...</div>;
  }

  const metrics = [
    { label: 'Total Calls Processed', value: stats?.totalCalls ?? 0, icon: PhoneCall },
    { label: 'Audio Chunks Stored', value: stats?.totalChunks ?? 0, icon: Database },
    {
      label: 'Audio Data Processed',
      value: `${((stats?.totalAudioBytes || 0) / 1024 / 1024).toFixed(2)} MB`,
      icon: Activity,
    },
    { label: 'WAV Recordings', value: stats?.recordings ?? 0, icon: HardDrive },
    {
      label: 'Storage Used',
      value: `${((stats?.totalStorageBytes || 0) / 1024 / 1024).toFixed(2)} MB`,
      icon: Clock,
    },
  ];

  const badge = (online: boolean) => (
    <span
      className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${
        online
          ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
          : 'text-red-700 bg-red-50 border-red-200'
      }`}
    >
      {online ? 'ONLINE' : 'OFFLINE'}
    </span>
  );

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto w-full space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-neutral-950">System Metrics</h1>
        <p className="text-sm text-neutral-500 mt-0.5">
          Service health, storage utilization, and VoiceShield model status.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-neutral-200 rounded-2xl p-6 space-y-4">
          <h2 className="text-sm font-semibold text-neutral-950 pb-3 border-b border-neutral-100">
            Services
          </h2>

          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2.5 text-neutral-800">
              <Server className="w-4 h-4 text-neutral-500" />
              <span>Media Gateway</span>
            </div>
            {badge(gatewayStatus === 'online')}
          </div>

          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2.5 text-neutral-800">
              <Activity className="w-4 h-4 text-neutral-500" />
              <span>ML Service</span>
            </div>
            {badge(mlOnline)}
          </div>

          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2.5 text-neutral-800">
              <Database className="w-4 h-4 text-neutral-500" />
              <span>PostgreSQL</span>
            </div>
            {badge(dbStatus === 'online')}
          </div>

          <div className="pt-4 mt-4 border-t border-neutral-100">
            <h3 className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-3">
              Active Model
            </h3>
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-neutral-900">VoiceShield</span>
              <span
                className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${
                  vsStatus?.status === 'ready'
                    ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                    : 'text-neutral-600 bg-neutral-100 border-neutral-200'
                }`}
              >
                {vsStatus?.status === 'ready' ? 'READY' : 'UNAVAILABLE'}
              </span>
            </div>
            {vsStatus?.version && (
              <p className="text-[11px] font-mono text-neutral-400 mt-1.5 truncate">
                {vsStatus.version}
              </p>
            )}
          </div>
        </div>

        <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {metrics.map((m) => {
            const Icon = m.icon;
            return (
              <div
                key={m.label}
                className="bg-white border border-neutral-200 rounded-2xl p-5 flex flex-col justify-between"
              >
                <div className="flex items-start justify-between mb-3">
                  <span className="text-xs font-medium text-neutral-500">{m.label}</span>
                  <div className="p-2 rounded-lg bg-neutral-50 border border-neutral-200 text-neutral-700">
                    <Icon className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-2xl font-semibold font-mono tracking-tight text-neutral-950">
                  {m.value}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
