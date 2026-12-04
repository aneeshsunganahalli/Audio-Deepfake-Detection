import { useEffect, useState } from 'react';
import { MlApi } from '@/lib/mlApi';
import { FileAudio, Activity, Calendar } from 'lucide-react';

export function TestHistoryPage() {
  const [tests, setTests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    MlApi.getTestHistory()
      .then((data) => {
        const list = Array.isArray(data) ? data : [];
        // Expose only VoiceShield (backend key: dhwani) test runs
        setTests(list.filter((t) => !t.is_pipeline && t.model === 'dhwani'));
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto w-full">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-neutral-950">
          VoiceShield Test History
        </h1>
        <p className="text-sm text-neutral-500 mt-0.5">
          Log of all isolated audio file evaluations run through VoiceShield.
        </p>
      </div>

      <div className="bg-white border border-neutral-200 rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-12 flex justify-center text-neutral-400">
            <Activity className="w-6 h-6 animate-spin" />
          </div>
        ) : tests.length === 0 ? (
          <div className="p-12 text-center text-sm text-neutral-500">
            No VoiceShield test runs recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50 text-xs text-neutral-500">
                  <th className="px-5 py-3.5 font-medium">Date</th>
                  <th className="px-5 py-3.5 font-medium">File</th>
                  <th className="px-5 py-3.5 font-medium">Model</th>
                  <th className="px-5 py-3.5 font-medium">Status</th>
                  <th className="px-5 py-3.5 font-medium">Synthetic Score</th>
                  <th className="px-5 py-3.5 font-medium text-right">Latency</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {tests.map((test) => {
                  const score = test.final_score;
                  return (
                    <tr key={test.id} className="hover:bg-neutral-50/70 transition-colors">
                      <td className="px-5 py-3.5 text-xs text-neutral-600">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-3.5 h-3.5 text-neutral-400" />
                          {new Date(test.created_at).toLocaleString()}
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-neutral-100 border border-neutral-200 flex items-center justify-center shrink-0">
                            <FileAudio className="w-4 h-4 text-neutral-700" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-neutral-950">{test.filename}</p>
                            <p className="text-xs text-neutral-500">
                              {test.duration ? `${test.duration.toFixed(1)}s` : 'Unknown length'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="px-2 py-0.5 bg-neutral-100 border border-neutral-200 text-neutral-900 text-xs font-medium rounded">
                          VoiceShield
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`px-2 py-0.5 rounded-full border text-[11px] font-medium uppercase ${
                            test.status === 'success'
                              ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                              : 'text-red-700 bg-red-50 border-red-200'
                          }`}
                        >
                          {test.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold">
                        {score !== null && score !== undefined ? (
                          <span className={score > 0.5 ? 'text-red-600' : 'text-emerald-700'}>
                            {(score * 100).toFixed(1)}%
                          </span>
                        ) : (
                          <span className="text-neutral-400">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono text-xs text-neutral-500">
                        {test.latency_ms} ms
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
