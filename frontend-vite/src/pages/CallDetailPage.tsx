import { useQuery } from '@tanstack/react-query';
import { fetchAudit, fetchCallDetails, getRecordingUrl, verifyIntegrity } from '@/lib/api';
import { useParams, Link } from 'react-router-dom';
import { Download, PlayCircle, ArrowLeft, Clock, FileAudio, Server, ShieldCheck } from 'lucide-react';
import { useState } from 'react';

export function CallDetailPage() {
  const { id } = useParams<{ id: string }>();

  const { data: call, isLoading, error } = useQuery({
    queryKey: ['call', id],
    queryFn: () => fetchCallDetails(id!),
    enabled: !!id,
    retry: false,
  });

  const { data: audit } = useQuery({
    queryKey: ['audit', id],
    queryFn: () => fetchAudit(id!),
    enabled: !!id,
    retry: false,
  });

  const [verification, setVerification] = useState<any>(null);
  const [verifying, setVerifying] = useState(false);

  const handleVerify = async () => {
    if (!id) return;
    setVerifying(true);
    try {
      setVerification(await verifyIntegrity(id));
    } catch {
      setVerification({ verified: false, error: 'Verification request failed' });
    } finally {
      setVerifying(false);
    }
  };

  if (isLoading) return <div className="p-8 text-sm text-neutral-500">Loading call details...</div>;
  if (error || !call)
    return <div className="p-8 text-sm text-red-600">Call not found or database offline.</div>;

  const stream = call.audio_streams?.[0];
  const recording = call.recordings?.[0];
  const audioUrl = getRecordingUrl(call.id);

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto w-full space-y-6">
      <Link
        to="/calls"
        className="text-xs font-medium text-neutral-500 hover:text-neutral-950 flex items-center gap-1.5 w-fit transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Call History
      </Link>

      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight text-neutral-950">Call Details</h1>
        <span
          className={`px-2.5 py-1 rounded-full text-xs font-medium border uppercase ${
            call.status === 'COMPLETED'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-neutral-100 text-neutral-700 border-neutral-200'
          }`}
        >
          {call.status}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-neutral-200 rounded-2xl p-5 space-y-4">
          <h2 className="text-xs font-medium text-neutral-500 uppercase tracking-wider flex items-center gap-2">
            <Server className="w-3.5 h-3.5" /> Metadata
          </h2>

          <div>
            <div className="text-xs text-neutral-500">Call ID</div>
            <div className="font-mono text-xs text-neutral-950 mt-0.5">{call.id}</div>
          </div>
          <div>
            <div className="text-xs text-neutral-500">Session ID</div>
            <div className="font-mono text-xs text-neutral-700 mt-0.5">{call.session_id}</div>
          </div>
          <div>
            <div className="text-xs text-neutral-500">Source</div>
            <div className="text-xs font-medium uppercase text-neutral-900 mt-0.5">
              {call.source}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 pt-2 border-t border-neutral-100">
            <div>
              <div className="text-xs text-neutral-500 flex items-center gap-1">
                <Clock className="w-3 h-3" /> Started
              </div>
              <div className="text-xs text-neutral-900 mt-0.5">
                {new Date(call.created_at).toLocaleString()}
              </div>
            </div>
            {call.ended_at && (
              <div>
                <div className="text-xs text-neutral-500 flex items-center gap-1">
                  <Clock className="w-3 h-3" /> Ended
                </div>
                <div className="text-xs text-neutral-900 mt-0.5">
                  {new Date(call.ended_at).toLocaleString()}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white border border-neutral-200 rounded-2xl p-5 space-y-4">
          <h2 className="text-xs font-medium text-neutral-500 uppercase tracking-wider flex items-center gap-2">
            <FileAudio className="w-3.5 h-3.5" /> Audio Pipeline
          </h2>

          {stream ? (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-xs text-neutral-500">Format</div>
                <div className="text-sm font-medium uppercase text-neutral-950 mt-0.5">
                  {stream.encoding}
                </div>
              </div>
              <div>
                <div className="text-xs text-neutral-500">Sample Rate</div>
                <div className="text-sm font-mono text-neutral-950 mt-0.5">
                  {stream.sample_rate} Hz
                </div>
              </div>
              <div>
                <div className="text-xs text-neutral-500">Channels</div>
                <div className="text-sm text-neutral-950 mt-0.5">
                  {stream.channels === 1 ? 'Mono' : 'Stereo'}
                </div>
              </div>
              <div>
                <div className="text-xs text-neutral-500">Total Processed</div>
                <div className="text-sm font-mono text-neutral-950 mt-0.5">
                  {(stream.bytes_received / 1024).toFixed(1)} KB
                </div>
              </div>
            </div>
          ) : (
            <div className="text-xs text-neutral-400">No audio stream data recorded.</div>
          )}
        </div>
      </div>

      {recording && (
        <div className="bg-neutral-50 border border-neutral-200 rounded-2xl p-5">
          <h2 className="text-xs font-medium text-neutral-500 uppercase tracking-wider flex items-center gap-2 mb-4">
            <PlayCircle className="w-3.5 h-3.5" /> Recording
          </h2>

          <div className="flex flex-col md:flex-row items-center gap-4">
            <audio controls className="w-full h-10" src={audioUrl}>
              Your browser does not support the audio element.
            </audio>
            <a
              href={audioUrl}
              download={`${call.id}.wav`}
              className="shrink-0 flex items-center gap-2 bg-neutral-950 hover:bg-neutral-800 text-white px-4 py-2 rounded-lg text-xs font-medium transition-colors"
            >
              <Download className="w-3.5 h-3.5" /> Download WAV
            </a>
          </div>
        </div>
      )}

      {audit && (
        <div className="bg-white border border-neutral-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-medium text-neutral-500 uppercase tracking-wider flex items-center gap-2">
              <ShieldCheck className="w-3.5 h-3.5" /> Evidence Integrity
            </h2>
            <button
              onClick={handleVerify}
              disabled={verifying}
              className="px-3 py-1.5 rounded-lg bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-medium transition-colors"
            >
              {verifying ? 'Verifying...' : 'Verify Integrity'}
            </button>
          </div>
          <pre className="p-3 bg-neutral-50 border border-neutral-200 rounded-xl text-[11px] font-mono text-neutral-800 overflow-x-auto">
            {JSON.stringify(verification || audit, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}
