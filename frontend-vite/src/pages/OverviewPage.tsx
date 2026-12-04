import { useQuery } from '@tanstack/react-query';
import { fetchStats } from '@/lib/api';
import { ML_SERVER_URL } from '@/lib/mlApi';
import { useGatewayStore } from '@/stores/gateway-store';
import {
  Copy,
  CheckCircle2,
  Smartphone,
  Cpu,
  Network,
  ArrowRight,
  Shield,
  Radio,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { VoiceShieldTest } from '@/components/VoiceShieldTest';

function StatCard({
  title,
  value,
  sub,
}: {
  title: string;
  value: string | number;
  sub?: string;
}) {
  return (
    <div className="bg-white border border-neutral-200 rounded-2xl p-5">
      <h3 className="text-xs font-medium text-neutral-500 mb-2">{title}</h3>
      <div className="text-2xl font-semibold tracking-tight text-neutral-950 font-mono">
        {value}
      </div>
      {sub && <div className="text-xs text-neutral-400 mt-1.5">{sub}</div>}
    </div>
  );
}

function useMLStatus() {
  const [status, setStatus] = useState<any>(null);
  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const res = await fetch(`${ML_SERVER_URL}/ready`);
        if (res.ok) {
          setStatus(await res.json());
        } else {
          setStatus({ status: 'error', models: {} });
        }
      } catch {
        setStatus({ status: 'offline', models: {} });
      }
    };
    fetchStatus();
    const interval = setInterval(fetchStatus, 3000);
    return () => clearInterval(interval);
  }, []);
  return status;
}

function ArchitecturePipeline() {
  const ml = useMLStatus();
  const sessionsMap = useGatewayStore((s) => s.sessions);
  const isFlowing = Object.keys(sessionsMap).length > 0;

  const vsLoaded = ml?.models?.dhwani === true;
  const vsLabel = vsLoaded
    ? 'READY'
    : ml?.models?.dhwani === false
      ? 'UNAVAILABLE'
      : 'OFFLINE';

  return (
    <section className="bg-neutral-50/70 border border-neutral-200 rounded-2xl p-6 md:p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-sm font-semibold text-neutral-950">Architecture Pipeline</h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Live audio ingestion, chunking, and VoiceShield inference flow
          </p>
        </div>
        <span
          className={`text-[11px] font-medium px-2.5 py-1 rounded-full border ${
            isFlowing
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-white text-neutral-500 border-neutral-200'
          }`}
        >
          {isFlowing ? 'Streaming Active' : 'Idle'}
        </span>
      </div>

      <div className="flex flex-col md:flex-row items-center justify-between gap-6">
        {/* Node 1: Android Client */}
        <div className="flex flex-col items-center gap-2.5 min-w-[140px]">
          <div
            className={`w-16 h-16 rounded-2xl flex items-center justify-center border transition-colors ${
              isFlowing
                ? 'bg-neutral-950 text-white border-neutral-950'
                : 'bg-white text-neutral-600 border-neutral-200'
            }`}
          >
            <Smartphone className="w-7 h-7" />
          </div>
          <div className="text-center">
            <h4 className="text-sm font-medium text-neutral-950">Android Client</h4>
            <p className="text-[11px] text-neutral-500 font-mono mt-0.5">PCM16 • 48 kHz</p>
          </div>
        </div>

        {/* Connector 1 */}
        <div className="flex-1 flex items-center justify-center relative min-w-[40px] w-full md:w-auto">
          <div className="h-px w-full bg-neutral-200 overflow-hidden relative">
            {isFlowing && (
              <div className="absolute inset-y-0 w-1/3 bg-neutral-950 animate-[flowDot_1.2s_linear_infinite]" />
            )}
          </div>
          <ArrowRight className="w-4 h-4 text-neutral-400 shrink-0 ml-1" />
        </div>

        {/* Node 2: Media Gateway */}
        <div className="flex flex-col items-center gap-2.5 min-w-[140px]">
          <div
            className={`w-16 h-16 rounded-2xl flex items-center justify-center border relative transition-colors ${
              isFlowing
                ? 'bg-neutral-950 text-white border-neutral-950'
                : 'bg-white text-neutral-600 border-neutral-200'
            }`}
          >
            <Network className="w-7 h-7" />
            {isFlowing && (
              <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white" />
            )}
          </div>
          <div className="text-center">
            <h4 className="text-sm font-medium text-neutral-950">Media Gateway</h4>
            <p className="text-[11px] text-neutral-500 font-mono mt-0.5">Node.js • :8010</p>
          </div>
        </div>

        {/* Connector 2 */}
        <div className="flex-1 flex items-center justify-center relative min-w-[40px] w-full md:w-auto">
          <div className="h-px w-full bg-neutral-200 overflow-hidden relative">
            {isFlowing && (
              <div className="absolute inset-y-0 w-1/3 bg-neutral-950 animate-[flowDot_1.2s_linear_infinite]" />
            )}
          </div>
          <ArrowRight className="w-4 h-4 text-neutral-400 shrink-0 ml-1" />
        </div>

        {/* Node 3: ML Engine (VoiceShield only) */}
        <div className="w-full md:w-auto min-w-[240px] bg-white border border-neutral-200 rounded-2xl p-4">
          <div className="flex items-center gap-3 pb-3 mb-3 border-b border-neutral-100">
            <div className="w-9 h-9 rounded-xl bg-neutral-100 flex items-center justify-center text-neutral-800">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-medium text-neutral-950">ML Service</h4>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    ml?.status === 'ready'
                      ? 'bg-emerald-600'
                      : ml?.status === 'offline'
                        ? 'bg-red-600'
                        : 'bg-neutral-400'
                  }`}
                />
                <span className="text-[11px] font-mono text-neutral-500 capitalize">
                  {ml?.status || 'connecting...'}
                </span>
              </div>
            </div>
          </div>

          <div
            className={`flex items-center justify-between px-3 py-2 rounded-lg border text-xs ${
              vsLoaded
                ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                : 'bg-neutral-50 border-neutral-200 text-neutral-600'
            }`}
          >
            <span className="flex items-center gap-1.5 font-medium">
              <Shield className="w-3.5 h-3.5" />
              VoiceShield
            </span>
            <span className="font-mono text-[10px] font-semibold">{vsLabel}</span>
          </div>
        </div>
      </div>
    </section>
  );
}

export function OverviewPage() {
  const { data: stats } = useQuery({
    queryKey: ['stats'],
    queryFn: fetchStats,
    refetchInterval: 5000,
  });
  const status = useGatewayStore((s) => s.status);
  const network = useGatewayStore((s) => s.network);
  const activeSessions = Object.keys(useGatewayStore((s) => s.sessions)).length;
  const [copied, setCopied] = useState(false);

  const wsUrl = network
    ? `http://${network.recommendedIp}:${network.port}`
    : 'Waiting for network...';

  const copyUrl = () => {
    navigator.clipboard.writeText(wsUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto w-full space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-neutral-950">
            Pipeline Overview
          </h1>
          <p className="text-sm text-neutral-500 mt-0.5">
            Real-time call monitoring and VoiceShield synthetic speech detection.
          </p>
        </div>
        <div
          className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium border ${
            status === 'ONLINE'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-red-50 text-red-700 border-red-200'
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              status === 'ONLINE' ? 'bg-emerald-600' : 'bg-red-600'
            }`}
          />
          GATEWAY {status}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Calls" value={stats?.totalCalls ?? '—'} />
        <StatCard
          title="Audio Processed"
          value={
            stats?.totalAudioBytes
              ? `${(stats.totalAudioBytes / 1024 / 1024).toFixed(2)} MB`
              : '—'
          }
        />
        <StatCard title="Chunks Emitted" value={stats?.totalChunks ?? '—'} />
        <StatCard
          title="Saved Recordings"
          value={stats?.recordings ?? '—'}
          sub={
            stats?.totalStorageBytes
              ? `${(stats.totalStorageBytes / 1024 / 1024).toFixed(2)} MB stored`
              : undefined
          }
        />
      </div>

      <div className="bg-neutral-50 border border-neutral-200 rounded-2xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 bg-white border border-neutral-200 rounded-xl flex items-center justify-center text-neutral-800 shrink-0">
            <Smartphone className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-medium text-neutral-950">Android Connection</h3>
            <p className="text-xs text-neutral-500 mt-0.5">
              Enter this URL in CallVault to stream live call audio
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 w-full md:w-auto">
          <code className="flex-1 md:flex-none bg-white px-3.5 py-2 rounded-lg font-mono text-xs text-neutral-900 border border-neutral-200 truncate">
            {wsUrl}
          </code>
          <button
            onClick={copyUrl}
            className="p-2 bg-neutral-950 hover:bg-neutral-800 rounded-lg transition-colors text-white shrink-0"
            title="Copy URL"
          >
            {copied ? <CheckCircle2 className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          </button>
        </div>
      </div>

      <ArchitecturePipeline />

      <div className="bg-white border border-neutral-200 rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 bg-neutral-50 border border-neutral-200 rounded-xl flex items-center justify-center text-neutral-800 shrink-0">
            <Radio className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-medium text-neutral-950">Live Media Pipeline</h3>
            <p className="text-xs text-neutral-500 mt-0.5">
              {activeSessions > 0
                ? `${activeSessions} active streaming ${activeSessions === 1 ? 'session' : 'sessions'} running`
                : 'Inspect real-time 3-second chunks, buffer telemetry, and VoiceShield scores'}
            </p>
          </div>
        </div>
        <Link
          to="/live"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-medium transition-colors shrink-0"
        >
          <span>Open Live Pipeline</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <VoiceShieldTest />
    </div>
  );
}
