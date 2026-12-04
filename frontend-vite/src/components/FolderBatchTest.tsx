import { useEffect, useRef, useState } from 'react';
import { FolderOpen, Play, Square, Download, Pause } from 'lucide-react';
import { MlApi } from '@/lib/mlApi';

const AUDIO_RE = /\.(wav|mp3|flac|ogg|m4a|aac|opus)$/i;

type Row = {
  name: string;
  score: number | null;
  ms: number | null;
  error?: string;
};

export function FolderBatchTest({ disabled }: { disabled?: boolean }) {
  const [files, setFiles] = useState<File[]>([]);
  const [rows, setRows] = useState<Row[]>([]);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(0);
  const [threshold, setThreshold] = useState(0.5);
  const abort = useRef(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const urlRef = useRef<string | null>(null);
  const [playingName, setPlayingName] = useState<string | null>(null);

  const releaseUrl = () => {
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    }
  };

  const togglePlay = (name: string) => {
    const a = audioRef.current;
    if (!a) return;
    if (playingName === name) {
      if (a.paused) void a.play();
      else {
        a.pause();
        setPlayingName(null);
      }
      return;
    }
    const f = files.find((x) => x.name === name);
    if (!f) return;
    a.pause();
    releaseUrl();
    urlRef.current = URL.createObjectURL(f);
    a.src = urlRef.current;
    a.currentTime = 0;
    void a.play();
    setPlayingName(name);
  };

  useEffect(() => () => releaseUrl(), []);

  const pickFolder = (list: FileList | null) => {
    if (!list) return;
    const audio = Array.from(list)
      .filter((f) => AUDIO_RE.test(f.name))
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    audioRef.current?.pause();
    releaseUrl();
    setPlayingName(null);
    setFiles(audio);
    setRows([]);
    setDone(0);
  };

  const run = async () => {
    setRunning(true);
    abort.current = false;
    setRows([]);
    setDone(0);

    const out: Row[] = [];
    for (const f of files) {
      if (abort.current) break;
      const t0 = performance.now();
      try {
        const res = await MlApi.runVoiceShield(f);
        const score =
          typeof res?.result?.synthetic_probability === 'number'
            ? res.result.synthetic_probability
            : null;
        out.push({
          name: f.name,
          score,
          ms: Math.round(res?.latencyMs ?? performance.now() - t0),
        });
      } catch (e: any) {
        out.push({
          name: f.name,
          score: null,
          ms: null,
          error: e?.message || 'failed',
        });
      }
      setRows([...out]);
      setDone(out.length);
    }
    setRunning(false);
  };

  const exportCsv = () => {
    const lines = ['file,synthetic_probability,verdict,latency_ms,error'];
    for (const r of rows) {
      const verdict =
        r.score == null ? 'error' : r.score >= threshold ? 'synthetic' : 'genuine';
      lines.push(
        `"${r.name.replace(/"/g, '""')}",${r.score ?? ''},${verdict},${r.ms ?? ''},"${r.error ?? ''}"`,
      );
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `voiceshield-batch-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const scored = rows.filter((r) => r.score !== null);
  const flagged = scored.filter((r) => (r.score as number) >= threshold).length;

  return (
    <div className="bg-white border border-neutral-200 rounded-2xl p-6">
      <audio ref={audioRef} onEnded={() => setPlayingName(null)} />
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
        <div>
          <h2 className="text-base font-semibold text-neutral-950">Batch Folder Evaluation</h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Run VoiceShield sequentially across a local folder of audio files.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-50 text-xs font-medium text-neutral-900 cursor-pointer transition-colors">
            <FolderOpen className="w-3.5 h-3.5" />
            <span>Select Folder</span>
            <input
              type="file"
              webkitdirectory=""
              multiple
              className="hidden"
              onChange={(e) => pickFolder(e.target.files)}
            />
          </label>

          {running ? (
            <button
              onClick={() => {
                abort.current = true;
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-600 text-white text-xs font-medium hover:bg-red-700 transition-colors"
            >
              <Square className="w-3.5 h-3.5" /> Stop
            </button>
          ) : (
            <button
              onClick={run}
              disabled={disabled || files.length === 0}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                disabled || files.length === 0
                  ? 'bg-neutral-100 text-neutral-400 cursor-not-allowed'
                  : 'bg-neutral-950 text-white hover:bg-neutral-800 cursor-pointer'
              }`}
            >
              <Play className="w-3.5 h-3.5" /> Run ({files.length})
            </button>
          )}

          {rows.length > 0 && (
            <button
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-neutral-200 text-xs font-medium text-neutral-700 hover:bg-neutral-50 transition-colors"
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
          )}
        </div>
      </div>

      {files.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-neutral-600 bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 mb-4">
          <span>
            Processed <strong className="text-neutral-950">{done}</strong> / {files.length} files
            {scored.length > 0 && (
              <>
                {' '}
                · Flagged synthetic:{' '}
                <strong className="text-neutral-950">
                  {flagged}/{scored.length}
                </strong>
              </>
            )}
          </span>
          <label className="flex items-center gap-2">
            <span>Threshold: {threshold.toFixed(2)}</span>
            <input
              type="range"
              min="0.1"
              max="0.9"
              step="0.05"
              value={threshold}
              onChange={(e) => setThreshold(parseFloat(e.target.value))}
              className="accent-neutral-950"
            />
          </label>
        </div>
      )}

      {rows.length > 0 && (
        <div className="border border-neutral-200 rounded-xl overflow-hidden max-h-80 overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-50 text-neutral-500 border-b border-neutral-200 sticky top-0">
              <tr>
                <th className="px-4 py-2.5 font-medium">File</th>
                <th className="px-4 py-2.5 font-medium">Synthetic Score</th>
                <th className="px-4 py-2.5 font-medium">Verdict</th>
                <th className="px-4 py-2.5 font-medium text-right">Latency</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {rows.map((r) => {
                const isSyn = r.score !== null && r.score >= threshold;
                return (
                  <tr key={r.name} className="hover:bg-neutral-50">
                    <td className="px-4 py-2.5 flex items-center gap-2 font-medium text-neutral-900">
                      <button
                        onClick={() => togglePlay(r.name)}
                        className="p-1 rounded hover:bg-neutral-200 text-neutral-700"
                      >
                        {playingName === r.name ? (
                          <Pause className="w-3 h-3" />
                        ) : (
                          <Play className="w-3 h-3" />
                        )}
                      </button>
                      <span className="truncate max-w-[240px]">{r.name}</span>
                    </td>
                    <td className="px-4 py-2.5 font-mono">
                      {r.score !== null ? `${(r.score * 100).toFixed(1)}%` : '—'}
                    </td>
                    <td className="px-4 py-2.5">
                      {r.error ? (
                        <span className="text-red-600">{r.error}</span>
                      ) : (
                        <span
                          className={`px-2 py-0.5 rounded-full border text-[11px] font-medium ${
                            isSyn
                              ? 'bg-red-50 text-red-700 border-red-200'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }`}
                        >
                          {isSyn ? 'Synthetic' : 'Genuine'}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-neutral-500">
                      {r.ms !== null ? `${r.ms} ms` : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
