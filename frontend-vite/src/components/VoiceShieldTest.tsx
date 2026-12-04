import { useState } from 'react';
import { MlApi } from '@/lib/mlApi';
import { AudioUpload } from './AudioUpload';
import { Activity, FileJson, ChevronDown, ChevronUp } from 'lucide-react';

export function VoiceShieldTest() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [expandedJson, setExpandedJson] = useState(false);

  const runTest = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const data = await MlApi.runVoiceShield(file);
      setResult(data);
    } catch (err: any) {
      setError(err.message || 'VoiceShield inference failed.');
    } finally {
      setLoading(false);
    }
  };

  const syntheticProb = result?.result?.synthetic_probability;
  const genuineProb = result?.result?.genuine_probability;
  const isSynthetic = typeof syntheticProb === 'number' && syntheticProb > 0.5;

  return (
    <section className="bg-white border border-neutral-200 rounded-2xl p-6">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-base font-semibold text-neutral-950">Test With Audio File</h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Run an isolated audio clip through the VoiceShield detector.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="flex flex-col justify-between">
          <AudioUpload onFileSelect={setFile} disabled={loading} />
          <button
            onClick={runTest}
            disabled={!file || loading}
            className={`mt-4 w-full py-2.5 px-4 rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-colors ${
              !file || loading
                ? 'bg-neutral-100 text-neutral-400 cursor-not-allowed'
                : 'bg-neutral-950 text-white hover:bg-neutral-800 cursor-pointer'
            }`}
          >
            {loading ? (
              <>
                <Activity className="w-4 h-4 animate-spin" />
                <span>Analyzing with VoiceShield...</span>
              </>
            ) : (
              <span>Run VoiceShield</span>
            )}
          </button>
        </div>

        <div>
          {error && (
            <div className="p-4 bg-red-50 text-red-700 border border-red-200 rounded-xl text-sm">
              {error}
            </div>
          )}

          {loading && (
            <div className="h-full min-h-[180px] flex flex-col items-center justify-center border border-neutral-200 rounded-xl bg-neutral-50/50 text-neutral-600">
              <Activity className="w-6 h-6 animate-spin mb-2" />
              <p className="text-sm font-medium">Running VoiceShield inference...</p>
            </div>
          )}

          {!result && !loading && !error && (
            <div className="h-full min-h-[180px] flex items-center justify-center border border-dashed border-neutral-200 rounded-xl text-sm text-neutral-400">
              Upload an audio file to inspect VoiceShield results.
            </div>
          )}

          {result && !loading && (
            <div className="border border-neutral-200 rounded-xl overflow-hidden bg-white">
              <div className="p-5 border-b border-neutral-200 flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-medium text-neutral-500 uppercase tracking-wider">
                    VoiceShield Synthetic Probability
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

              <div className="p-4 bg-neutral-50/60 grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-neutral-500 block">Genuine Probability</span>
                  <span className="font-mono font-medium text-neutral-900 mt-0.5 block">
                    {typeof genuineProb === 'number' ? `${(genuineProb * 100).toFixed(1)}%` : '--'}
                  </span>
                </div>
                <div>
                  <span className="text-neutral-500 block">Duration</span>
                  <span className="font-mono font-medium text-neutral-900 mt-0.5 block">
                    {result.input?.durationSec ? `${result.input.durationSec.toFixed(2)}s` : '--'}
                  </span>
                </div>
              </div>

              <div className="border-t border-neutral-200">
                <button
                  onClick={() => setExpandedJson(!expandedJson)}
                  className="w-full px-4 py-2.5 text-xs font-medium text-neutral-600 hover:text-neutral-950 hover:bg-neutral-50 flex items-center justify-between transition-colors"
                >
                  <span className="flex items-center gap-1.5">
                    <FileJson className="w-3.5 h-3.5" /> Raw Response
                  </span>
                  {expandedJson ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
                {expandedJson && (
                  <pre className="p-4 bg-neutral-950 text-neutral-100 text-[11px] font-mono overflow-x-auto max-h-60">
                    {JSON.stringify(result, null, 2)}
                  </pre>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
