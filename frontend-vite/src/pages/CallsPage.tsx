import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchCalls, getRecordingUrl } from '@/lib/api';
import { Download, FileText, Search, ArrowUpDown, History } from 'lucide-react';
import { Link } from 'react-router-dom';

type SortField = 'date' | 'duration' | 'likelihood';
type SortOrder = 'asc' | 'desc';

export function CallsPage() {
  const { data: calls, isLoading, error } = useQuery({
    queryKey: ['calls'],
    queryFn: fetchCalls,
    refetchInterval: 5000,
  });

  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');

  const filteredAndSortedCalls = useMemo(() => {
    if (!calls) return [];

    const result = calls.filter(
      (call) =>
        call.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (call.source || '').toLowerCase().includes(searchTerm.toLowerCase()),
    );

    result.sort((a, b) => {
      let comparison = 0;
      if (sortField === 'date') {
        comparison = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      } else if (sortField === 'duration') {
        comparison = (a.duration_ms || 0) - (b.duration_ms || 0);
      } else if (sortField === 'likelihood') {
        comparison = (a.ai_likelihood_pct || 0) - (b.ai_likelihood_pct || 0);
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });

    return result;
  }, [calls, searchTerm, sortField, sortOrder]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  if (isLoading) return <div className="p-8 text-sm text-neutral-500">Loading call history...</div>;
  if (error)
    return (
      <div className="p-8 text-sm text-red-600">
        Failed to load calls. Gateway or database may be offline.
      </div>
    );

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto w-full">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-neutral-950">Call History</h1>
          <p className="text-sm text-neutral-500 mt-0.5">
            Recorded call sessions and VoiceShield analysis summaries.
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            placeholder="Search by Call ID or Source..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-white border border-neutral-200 rounded-lg pl-9 pr-3.5 py-2 text-sm text-neutral-950 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-950 transition-colors"
          />
        </div>
      </div>

      {!calls || calls.length === 0 ? (
        <div className="bg-neutral-50 border border-neutral-200 rounded-2xl p-12 text-center text-neutral-500">
          <History className="w-10 h-10 mx-auto mb-3 text-neutral-300" />
          <p className="text-sm">No historical calls found.</p>
        </div>
      ) : (
        <div className="bg-white border border-neutral-200 rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-neutral-50 text-neutral-500 border-b border-neutral-200 text-xs">
              <tr>
                <th
                  className="px-5 py-3.5 font-medium cursor-pointer hover:text-neutral-950"
                  onClick={() => toggleSort('date')}
                >
                  <div className="flex items-center gap-1.5">
                    Date <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="px-5 py-3.5 font-medium">Source</th>
                <th
                  className="px-5 py-3.5 font-medium cursor-pointer hover:text-neutral-950"
                  onClick={() => toggleSort('duration')}
                >
                  <div className="flex items-center gap-1.5">
                    Duration <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="px-5 py-3.5 font-medium">Audio Processed</th>
                <th
                  className="px-5 py-3.5 font-medium cursor-pointer hover:text-neutral-950"
                  onClick={() => toggleSort('likelihood')}
                >
                  <div className="flex items-center gap-1.5">
                    VoiceShield Score <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="px-5 py-3.5 font-medium">Status</th>
                <th className="px-5 py-3.5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {filteredAndSortedCalls.map((call) => {
                const stream = call.audio_streams?.[0];
                const recording = call.recordings?.[0];

                return (
                  <tr key={call.id} className="hover:bg-neutral-50/70 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-neutral-950">
                        {new Date(call.created_at).toLocaleDateString()}
                      </div>
                      <div className="text-neutral-500 text-xs">
                        {new Date(call.created_at).toLocaleTimeString()}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 max-w-[200px]">
                      <span
                        className="inline-block bg-neutral-100 text-neutral-800 px-2 py-0.5 rounded text-xs font-medium border border-neutral-200 truncate max-w-full"
                        title={call.source}
                      >
                        {call.source}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-neutral-700 text-xs">
                      {call.duration_ms > 0 ? `${(call.duration_ms / 1000).toFixed(1)}s` : '—'}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-neutral-700 text-xs">
                      {stream?.bytes_received
                        ? `${(stream.bytes_received / 1024).toFixed(1)} KB`
                        : '—'}
                    </td>
                    <td className="px-5 py-3.5 font-mono font-semibold text-xs">
                      {call.ai_likelihood_pct !== null && call.ai_likelihood_pct !== undefined ? (
                        <span
                          className={
                            call.ai_likelihood_pct > 50 ? 'text-red-600' : 'text-emerald-700'
                          }
                        >
                          {call.ai_likelihood_pct.toFixed(1)}%
                        </span>
                      ) : (
                        <span className="text-neutral-400">—</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-medium border uppercase ${
                          call.status === 'COMPLETED'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-neutral-100 text-neutral-700 border-neutral-200'
                        }`}
                      >
                        {call.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-2">
                      <Link
                        to={`/calls/${call.id}`}
                        className="text-neutral-500 hover:text-neutral-950 transition-colors inline-block p-1"
                        title="View Details"
                      >
                        <FileText className="w-4 h-4" />
                      </Link>
                      {recording && (
                        <a
                          href={getRecordingUrl(call.id)}
                          download={`${call.id}.wav`}
                          className="text-neutral-500 hover:text-neutral-950 transition-colors inline-block p-1"
                          title="Download WAV"
                        >
                          <Download className="w-4 h-4" />
                        </a>
                      )}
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
