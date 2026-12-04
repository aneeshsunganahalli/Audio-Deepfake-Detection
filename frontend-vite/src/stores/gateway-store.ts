import { create } from 'zustand';
import { GatewayStatus, LiveSession, NetworkInfo, Chunk } from '../lib/types';
import { io, Socket } from 'socket.io-client';

interface GatewayState {
  status: GatewayStatus;
  network: NetworkInfo | null;
  sessions: Record<string, LiveSession>;
  chunks: Record<string, Chunk[]>;

  setStatus: (status: GatewayStatus) => void;
  setNetwork: (network: NetworkInfo) => void;
  updateSession: (sessionId: string, data: Partial<LiveSession>) => void;
  addChunk: (sessionId: string, chunk: Chunk) => void;
  removeSession: (sessionId: string) => void;
  connectWebsocket: (url: string) => void;
  disconnectWebsocket: () => void;
}

let socket: Socket | null = null;

export const useGatewayStore = create<GatewayState>((set, get) => ({
  status: 'OFFLINE',
  network: null,
  sessions: {},
  chunks: {},

  setStatus: (status) => set({ status }),
  setNetwork: (network) => set({ network }),

  updateSession: (sessionId, data) =>
    set((state) => ({
      sessions: {
        ...state.sessions,
        [sessionId]: {
          ...(state.sessions[sessionId] || {
            sessionId,
            status: 'STREAMING',
            rms: 0,
            bytes: 0,
            bufferedBytes: 0,
            chunkBytes: 96000,
            chunksEmitted: 0,
          }),
          ...data,
        },
      },
    })),

  addChunk: (sessionId, chunk) =>
    set((state) => {
      const existing = state.chunks[sessionId] || [];
      if (existing.some((c) => c.sequence === chunk.sequence)) {
        return state;
      }
      return {
        chunks: {
          ...state.chunks,
          [sessionId]: [...existing, chunk].slice(-20),
        },
      };
    }),

  removeSession: (sessionId) =>
    set((state) => {
      const { [sessionId]: _, ...restSessions } = state.sessions;
      const { [sessionId]: __, ...restChunks } = state.chunks;
      return { sessions: restSessions, chunks: restChunks };
    }),

  connectWebsocket: (url) => {
    if (socket) return;
    const httpUrl = url.replace('ws://', 'http://').replace('wss://', 'https://');
    const ioSocket = io(httpUrl.endsWith('/dashboard') ? httpUrl : `${httpUrl}/dashboard`, {
      transports: ['websocket'],
    });
    socket = ioSocket;

    ioSocket.on('connect', () => {
      if (socket === ioSocket) set({ status: 'ONLINE' });
    });

    ioSocket.on('disconnect', () => {
      if (socket === ioSocket) set({ status: 'OFFLINE' });
    });

    ioSocket.on('gateway_state', (msg) => {
      if (socket !== ioSocket) return;
      get().setNetwork(msg.network);
      get().setStatus('ONLINE');
    });

    ioSocket.on('stats', (msg) => {
      if (socket !== ioSocket) return;
      get().updateSession(msg.session_id, {
        status: msg.status,
        rms: msg.rms,
        bytes: msg.bytes,
        bufferedBytes: msg.buffered_bytes,
        chunkBytes: msg.chunk_bytes,
        chunksEmitted: msg.chunks_emitted,
      });
    });

    ioSocket.on('chunk_created', (msg) => {
      if (socket !== ioSocket) return;
      get().addChunk(msg.session_id, {
        sequence: msg.sequence,
        bytes: msg.bytes,
        durationMs: msg.durationMs,
        timestampMs: msg.timestampMs,
        mlStatus: 'SENT',
      });
    });

    ioSocket.on('session.stopped', (msg) => {
      if (socket !== ioSocket) return;
      get().updateSession(msg.session_id, { status: 'COMPLETED' });
      setTimeout(() => get().removeSession(msg.session_id), 10000);
    });

    ioSocket.on('ml_result', (msg) => {
      if (socket !== ioSocket) return;
      const vsSynthetic =
        msg.signals?.dhwani?.synthetic_probability ??
        msg.detectors?.dhwani?.score ??
        msg.signals?.deepfake_probability ??
        null;
      const vsGenuine = msg.signals?.dhwani?.genuine_probability ?? null;

      set((state) => {
        const existing = state.chunks[msg.session_id] || [];
        return {
          chunks: {
            ...state.chunks,
            [msg.session_id]: existing.map((c) =>
              c.sequence === msg.window_seq
                ? {
                    ...c,
                    mlStatus: msg.status,
                    voiceshieldScore: vsSynthetic,
                    deepfakeScore: vsSynthetic,
                    genuineProbability: vsGenuine,
                    latencyMs: msg.inference_ms ?? msg.signals?.dhwani?.latency_ms,
                    rawResult: msg,
                  }
                : c,
            ),
          },
        };
      });
    });
  },

  disconnectWebsocket: () => {
    if (socket) {
      const s = socket;
      socket = null;
      s.disconnect();
    }
  },
}));
