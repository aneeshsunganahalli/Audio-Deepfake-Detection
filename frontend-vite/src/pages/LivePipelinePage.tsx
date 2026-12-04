import { useRef, useState } from 'react';
import { GATEWAY_URL } from '@/lib/api';
import { rankChunksByAiScore } from '@/lib/chunk-ranking';
import { useGatewayStore } from '@/stores/gateway-store';
import { Activity, FileJson, Radio, ChevronDown, ChevronUp } from 'lucide-react';
import { SessionPlayer, type SessionPlayerHandle } from '@/components/SessionPlayer';
import { Chunk } from '@/lib/types';

export function LivePipelinePage() {
  const playerRefs = useRef<Record<string, SessionPlayerHandle | null>>({});
  const [activeChunk, setActiveChunk] = useState<Record<string, number | null>>({});
  const [inspectedChunk, setInspectedChunk] = useState<{
    sessionId: string;
    chunk: Chunk;
  } | null>(null);

  const status = useGatewayStore((s) => s.status);
  const sessionsMap = useGatewayStore((s) => s.sessions);
  const sessions = Object.values(sessionsMap);
  const chunks = useGatewayStore((s) => s.chunks);

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto w-full space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-neutral-950">
            Live Media Pipeline
          </h1>
          <p className="text-sm text-neutral-500 mt-0.5">
            Real-time 3-second PCM16 chunk stream, buffer telemetry, and VoiceShield inference.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="text-xs font-mono text-neutral-600 bg-neutral-50 border border-neutral-200 px-3 py-1 rounded-full">
            {sessions.length} active {sessions.length === 1 ? 'session' : 'sessions'}
          </span>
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
      </div>

      {/* Empty State */}
      {sessions.length === 0 ? (
        <div className="bg-neutral-50/70 border border-neutral-200 rounded-2xl p-14 text-center space-y-3">
          <Radio className="w-10 h-10 mx-auto text-neutral-300" />
          <p className="text-base font-medium text-neutral-950">Awaiting Active Audio Stream</p>
          <p className="text-xs text-neutral-500 max-w-md mx-auto leading-relaxed">
            Connect CallVault or a PCM16 audio source to the Media Gateway on port{' '}
            <span className="font-mono text-neutral-800">8010</span>. Incoming audio is buffered into
            3-second chunks and scored in real time by VoiceShield.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {sessions.map((session) => {
            const sessionChunks = chunks[session.sessionId] || [];
            const rankedChunks = rankChunksByAiScore(sessionChunks);
            const bufferPct =
              session.chunkBytes > 0 ? (session.bufferedBytes / session.chunkBytes) * 100 : 0;

            const scores = sessionChunks
              .map((c) => c.voiceshieldScore ?? c.deepfakeScore)
              .filter((s): s is number => typeof s === 'number' && Number.isFinite(s));
            const avgScore =
              scores.length > 0
                ? (scores.reduce((a, b) => a + b, 0) / scores.length) * 100
                : null;
            const isSuspicious = avgScore !== null && avgScore > 50;

            const currentInspected =
              inspectedChunk?.sessionId === session.sessionId
                ? sessionChunks.find((c) => c.sequence === inspectedChunk.chunk.sequence) ||
                  inspectedChunk.chunk
                : null;

            return (
              <div
                key={session.sessionId}
                className="bg-white border border-neutral-200 rounded-2xl overflow-hidden"
              >
                {/* Buffer Progress Bar */}
                <div className="w-full h-1.5 bg-neutral-100">
                  <div
                    className={`h-full transition-all duration-100 ${
                      isSuspicious ? 'bg-red-600' : 'bg-neutral-950'
                    }`}
                    style={{ width: `${Math.min(100, bufferPct)}%` }}
                  />
                </div>

                <div className="p-6 space-y-6">
                  {/* Session Header & Telemetry */}
                  <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`w-2.5 h-2.5 rounded-full animate-pulse ${
                            session.status === 'COMPLETED'
                              ? 'bg-neutral-400'
                              : isSuspicious
                                ? 'bg-red-600'
                                : 'bg-emerald-600'
                          }`}
                        />
                        <h2 className="text-lg font-semibold text-neutral-950">
                          {session.status === 'COMPLETED' ? 'Completed Session' : 'Live Session'}
                        </h2>
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-neutral-100 border border-neutral-200 text-neutral-700">
                          {session.status}
                        </span>
                      </div>
                      <p className="text-xs text-neutral-500 font-mono mt-1">
                        ID: {session.sessionId}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 w-full lg:w-auto">
                      <div className="bg-neutral-50 border border-neutral-200 rounded-xl px-3.5 py-2.5">
                        <div className="text-[11px] font-medium text-neutral-500">Volume (RMS)</div>
                        <div className="text-base font-mono font-semibold text-neutral-950 mt-0.5">
                          {(session.rms || 0).toFixed(0)}
                        </div>
                      </div>

                      <div className="bg-neutral-50 border border-neutral-200 rounded-xl px-3.5 py-2.5">
                        <div className="text-[11px] font-medium text-neutral-500">Ingested</div>
                        <div className="text-base font-mono font-semibold text-neutral-950 mt-0.5">
                          {(session.bytes / 1024).toFixed(1)} KB
                        </div>
                      </div>

                      <div className="bg-neutral-50 border border-neutral-200 rounded-xl px-3.5 py-2.5">
                        <div className="text-[11px] font-medium text-neutral-500">Chunks</div>
                        <div className="text-base font-mono font-semibold text-neutral-950 mt-0.5">
                          {session.chunksEmitted}
                        </div>
                      </div>

                      <div className="bg-neutral-50 border border-neutral-200 rounded-xl px-3.5 py-2.5">
                        <div className="text-[11px] font-medium text-neutral-500">Buffer</div>
                        <div className="text-base font-mono font-semibold text-neutral-950 mt-0.5">
                          {Math.min(100, bufferPct).toFixed(0)}%
                        </div>
                      </div>

                      <div
                        className={`border rounded-xl px-3.5 py-2.5 col-span-2 sm:col-span-1 ${
                          avgScore !== null
                            ? isSuspicious
                              ? 'bg-red-50 border-red-200'
                              : 'bg-emerald-50 border-emerald-200'
                            : 'bg-neutral-50 border-neutral-200'
                        }`}
                      >
                        <div className="text-[11px] font-medium text-neutral-600">
                          VoiceShield Avg
                        </div>
                        <div
                          className={`text-base font-mono font-semibold mt-0.5 ${
                            avgScore !== null
                              ? isSuspicious
                                ? 'text-red-700'
                                : 'text-emerald-700'
                              : 'text-neutral-400'
                          }`}
                        >
                          {avgScore !== null ? `${avgScore.toFixed(1)}%` : '--'}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Main Grid: Timeline + Ranked Sidebar */}
                  <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_20rem] gap-6">
                    <div className="space-y-4 min-w-0">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-medium text-neutral-500 uppercase tracking-wider flex items-center gap-1.5">
                          <Activity className="w-3.5 h-3.5" /> Chunk Timeline (Last 20)
                        </h3>
                        <span className="text-[11px] text-neutral-400">
                          Click a chunk to seek playback or inspect details
                        </span>
                      </div>

                      <SessionPlayer
                        ref={(h) => {
                          playerRefs.current[session.sessionId] = h;
                        }}
                        chunks={sessionChunks}
                        activeSequence={activeChunk[session.sessionId] ?? null}
                        onActiveChange={(seq) =>
                          setActiveChunk((m) => ({ ...m, [session.sessionId]: seq }))
                        }
                      />

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {sessionChunks.map((chunk) => {
                          const score = chunk.voiceshieldScore ?? chunk.deepfakeScore;
                          const scored = typeof score === 'number' && Number.isFinite(score);
                          const isActive = activeChunk[session.sessionId] === chunk.sequence;
                          const isInspected =
                            currentInspected?.sequence === chunk.sequence;

                          return (
                            <div
                              key={chunk.sequence}
                              onClick={() => {
                                playerRefs.current[session.sessionId]?.seek(chunk.sequence);
                                setInspectedChunk({ sessionId: session.sessionId, chunk });
                              }}
                              className={`rounded-xl p-4 border transition-all cursor-pointer ${
                                isActive || isInspected
                                  ? 'bg-neutral-50 border-neutral-950 ring-1 ring-neutral-950'
                                  : 'bg-white border-neutral-200 hover:border-neutral-400'
                              }`}
                            >
                              <div className="flex items-center justify-between text-[11px] font-mono text-neutral-500 mb-3">
                                <span className="bg-neutral-100 px-2 py-0.5 rounded text-neutral-800 font-medium">
                                  CHUNK {chunk.sequence}
                                </span>
                                <span>
                                  {(chunk.timestampMs / 1000).toFixed(1)}s · {chunk.durationMs}ms
                                </span>
                              </div>

                              <div className="space-y-1.5 text-xs">
                                <div className="flex justify-between items-center">
                                  <span className="text-neutral-500">Synthetic</span>
                                  <span
                                    className={`font-mono font-semibold ${
                                      chunk.mlStatus === 'PENDING' || chunk.mlStatus === 'SENT'
                                        ? 'text-neutral-400'
                                        : scored
                                          ? score > 0.5
                                            ? 'text-red-600'
                                            : 'text-emerald-700'
                                          : 'text-neutral-400'
                                    }`}
                                  >
                                    {chunk.mlStatus === 'PENDING' || chunk.mlStatus === 'SENT'
                                      ? 'Analyzing...'
                                      : scored
                                        ? `${(score * 100).toFixed(1)}%`
                                        : 'N/A'}
                                  </span>
                                </div>

                                <div className="flex justify-between items-center">
                                  <span className="text-neutral-500">Genuine</span>
                                  <span className="font-mono text-neutral-700">
                                    {typeof chunk.genuineProbability === 'number'
                                      ? `${(chunk.genuineProbability * 100).toFixed(1)}%`
                                      : '—'}
                                  </span>
                                </div>

                                <div className="flex justify-between items-center pt-1.5 border-t border-neutral-100 text-[11px]">
                                  <span className="text-neutral-400">
                                    {chunk.mlStatus} · {(chunk.bytes / 1024).toFixed(0)} KB
                                  </span>
                                  <span className="font-mono text-neutral-600">
                                    {chunk.latencyMs !== undefined
                                      ? `${chunk.latencyMs.toFixed(0)} ms`
                                      : '—'}
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })}

                        {sessionChunks.length === 0 && (
                          <div className="sm:col-span-2 lg:col-span-3 h-28 border border-dashed border-neutral-200 rounded-xl flex items-center justify-center text-neutral-400 text-xs">
                            Buffering initial 3-second audio chunk ({Math.min(100, bufferPct).toFixed(0)}%)...
                          </div>
                        )}
                      </div>

                      {/* Raw Chunk Inspector */}
                      {currentInspected && (
                        <div className="border border-neutral-200 rounded-xl overflow-hidden bg-neutral-50/50">
                          <div className="px-4 py-2.5 border-b border-neutral-200 flex items-center justify-between text-xs">
                            <span className="font-medium text-neutral-900 flex items-center gap-1.5">
                              <FileJson className="w-3.5 h-3.5" />
                              Chunk {currentInspected.sequence} Payload
                            </span>
                            <button
                              onClick={() => setInspectedChunk(null)}
                              className="text-neutral-500 hover:text-neutral-950 flex items-center gap-1"
                            >
                              Close <ChevronUp className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <pre className="p-4 bg-neutral-950 text-neutral-100 text-[11px] font-mono overflow-x-auto max-h-64">
                            {JSON.stringify(currentInspected.rawResult ?? currentInspected, null, 2)}
                          </pre>
                        </div>
                      )}
                    </div>

                    {/* Ranked Chunks Sidebar */}
                    <aside className="h-fit bg-neutral-50/70 border border-neutral-200 rounded-xl p-4">
                      <div className="flex items-center justify-between mb-1">
                        <h4 className="text-xs font-semibold text-neutral-950 uppercase tracking-wider">
                          Ranked Chunks
                        </h4>
                        <span className="text-[10px] font-mono text-neutral-400">
                          highest first
                        </span>
                      </div>
                      <p className="text-[11px] text-neutral-500 mb-3">
                        Ordered by VoiceShield synthetic score with direct audio playback.
                      </p>
                      <ol className="space-y-2.5 max-h-[34rem] overflow-y-auto pr-1">
                        {rankedChunks.map((chunk, rank) => {
                          const score = chunk.voiceshieldScore ?? chunk.deepfakeScore;
                          const scored = typeof score === 'number' && Number.isFinite(score);
                          return (
                            <li
                              key={chunk.sequence}
                              className="rounded-lg border border-neutral-200 bg-white p-3"
                            >
                              <div className="flex items-center justify-between text-xs mb-1">
                                <span className="font-mono text-[10px] text-neutral-500">
                                  #{rank + 1} · CHUNK {chunk.sequence}
                                </span>
                                <span
                                  className={`font-mono font-semibold ${
                                    scored && score > 0.5
                                      ? 'text-red-600'
                                      : scored
                                        ? 'text-emerald-700'
                                        : 'text-neutral-400'
                                  }`}
                                >
                                  {scored ? `${(score * 100).toFixed(1)}%` : 'Analyzing'}
                                </span>
                              </div>
                              <audio
                                controls
                                preload="none"
                                className="mt-1.5 h-7 w-full"
                                src={`${GATEWAY_URL}/api/live-sessions/${encodeURIComponent(
                                  session.sessionId,
                                )}/chunks/${chunk.sequence}/audio`}
                              />
                            </li>
                          );
                        })}
                        {rankedChunks.length === 0 && (
                          <li className="text-xs text-neutral-400">Waiting for first chunk...</li>
                        )}
                      </ol>
                    </aside>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
