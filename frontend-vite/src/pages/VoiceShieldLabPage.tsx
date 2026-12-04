import { useState, useEffect } from 'react';
import { MlApi } from '@/lib/mlApi';
import { ModelStatus } from '@/lib/types';
import { AudioUpload } from '@/components/AudioUpload';
import { FolderBatchTest } from '@/components/FolderBatchTest';
import { Activity, AlertCircle, FileJson, ChevronDown, ChevronUp } from 'lucide-react';

export function VoiceShieldLabPage() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [expandedJson, setExpandedJson] = useState(false);
  const [status, setStatus] = useState<ModelStatus | null>(null);

  useEffect(() => {
    MlApi.getModels()
      .then((data) => {
        if (data?.models?.dhwani) {
          setStatus(data.models.dhwani);
        } else {
          setStatus({ status: 'unavailable', reason: 'VoiceShield status not reported.' });
        }
      })
      .catch(() => {
        setStatus({ status: 'unavailable', reason: 'ML service is offline.' });
      });
  }, []);

  const isReady = status?.status === 'ready';

  const runModel = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const data = await MlApi.runVoiceShield(file);
      setResult(data);
    } catch (err: any) {
      setError(err.message || 'An error occurred during VoiceShield inference.');
    } finally {
      setLoading(false);
    }
  };

  const syntheticProb = result?.result?.synthetic_probability;
  const genuineProb = result?.result?.genuine_probability;
  const isSynthetic = typeof syntheticProb === 'number' && syntheticProb > 0.5;

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto w-full space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-neutral-950">
              VoiceShield Lab
            </h1>
            {status && (
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border uppercase ${
                  isReady
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-red-50 text-red-700 border-red-200'
                }`}
              >
                {status.status}
              </span>
            )}
          </div>
          <p className="text-sm text-neutral-500 mt-0.5">
            Deepfake & synthetic speech detection (XLS-R 300M + AASIST ONNX · 16 kHz Mono)
          </p>
        </div>

        {status?.version && (
          <div className="text-xs font-mono text-neutral-500 bg-neutral-50 border border-neutral-200 px-3 py-1.5 rounded-lg">
            {status.version}
          </div>
        )}
      </div>

      {!isReady && status && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3 text-red-700 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-medium">VoiceShield Unavailable</p>
            <p className="text-xs opacity-90 mt-0.5">
              {status.reason || 'VoiceShield cannot be tested at the moment.'}
            </p>
          </div>
        </div>
      )}

      <FolderBatchTest disabled={!isReady} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-neutral-200 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-neutral-950 mb-1">Single File Test</h2>
            <p className="text-xs text-neutral-500 mb-4">
              Upload an audio clip to inspect VoiceShield probabilities and latency.
            </p>
            <AudioUpload onFileSelect={setFile} disabled={!isReady || loading} />
          </div>

          <button
            onClick={runModel}
            disabled={!file || !isReady || loading}
            className={`mt-5 w-full py-2.5 px-4 rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-colors ${
              !file || !isReady || loading
                ? 'bg-neutral-100 text-neutral-400 cursor-not-allowed'
                : 'bg-neutral-950 text-white hover:bg-neutral-800 cursor-pointer'
            }`}
          >
            {loading ? (
              <>
                <Activity className="w-4 h-4 animate-spin" />
                <span>Processing...</span>
              </>
            ) : (
              <span>Run VoiceShield</span>
            )}
          </button>
        </div>

        <div className="bg-white border border-neutral-200 rounded-2xl p-6 flex flex-col justify-center">
          {error && (
            <div className="p-4 bg-red-50 text-red-700 border border-red-200 rounded-xl text-sm">
              {error}
            </div>
          )}

          {loading && (
            <div className="py-12 flex flex-col items-center justify-center text-neutral-600">
              <Activity className="w-6 h-6 animate-spin mb-2" />
              <p className="text-sm">Running VoiceShield inference...</p>
            </div>
          )}

          {!result && !loading && !error && (
            <div className="py-12 text-center text-sm text-neutral-400">
              Select a file and click Run VoiceShield to view output.
            </div>
          )}

          {result && !loading && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-4 border-b border-neutral-100">
                <div>
                  <span className="text-[11px] font-medium text-neutral-500 uppercase tracking-wider">
                    Synthetic Probability
                  </span>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span
                      className={`text-3xl font-semibold font-mono ${
                        isSynthetic ? 'text-red-600' : 'text-emerald-700'
                      }`}
                    >
                      {typeof syntheticProb === 'number'
                        ? `${(syntheticProb * 100).toFixed(1)}%`
                        : '--'}
                    </span>
                    <span
                      className={`text-xs font-medium px-2 py-0.5 rounded-full border ${
                        isSynthetic
                          ? 'bg-red-50 text-red-700 border-red-200'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      }`}
                    >
                      {isSynthetic ? 'Synthetic' : 'Genuine'}
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[11px] font-medium text-neutral-500 uppercase tracking-wider">
                    Latency
                  </span>
                  <div className="text-lg font-mono font-medium text-neutral-950 mt-1">
                    {result.latencyMs ?? '--'} ms
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-3">
                  <span className="text-neutral-500 block">Genuine Probability</span>
                  <span className="font-mono font-semibold text-neutral-950 mt-0.5 block">
                    {typeof genuineProb === 'number' ? `${(genuineProb * 100).toFixed(1)}%` : '--'}
                  </span>
                </div>
                <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-3">
                  <span className="text-neutral-500 block">Audio Duration</span>
                  <span className="font-mono font-semibold text-neutral-950 mt-0.5 block">
                    {result.input?.durationSec ? `${result.input.durationSec.toFixed(2)}s` : '--'}
                  </span>
                </div>
              </div>

              <div className="border border-neutral-200 rounded-xl overflow-hidden">
                <button
                  onClick={() => setExpandedJson(!expandedJson)}
                  className="w-full px-4 py-2.5 text-xs font-medium text-neutral-600 hover:text-neutral-950 hover:bg-neutral-50 flex items-center justify-between transition-colors"
                >
                  <span className="flex items-center gap-1.5">
                    <FileJson className="w-3.5 h-3.5" /> Raw JSON Output
                  </span>
                  {expandedJson ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
                {expandedJson && (
                  <pre className="p-4 bg-neutral-950 text-neutral-100 text-[11px] font-mono overflow-x-auto max-h-56">
                    {JSON.stringify(result, null, 2)}
                  </pre>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
