import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Play, Pause, Upload, X } from 'lucide-react';

export interface PlayerChunk {
  sequence: number;
  durationMs?: number;
  deepfakeScore?: number | null;
  voiceshieldScore?: number | null;
  mlStatus?: string;
}

interface Props {
  chunks: PlayerChunk[];
  activeSequence: number | null;
  onActiveChange: (seq: number | null) => void;
}

export interface SessionPlayerHandle {
  seek: (sequence: number) => void;
  play: (sequence: number) => void;
}

export const SessionPlayer = forwardRef<SessionPlayerHandle, Props>(function SessionPlayer(
  { chunks, activeSequence, onActiveChange }: Props,
  ref,
) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [name, setName] = useState<string>('');
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);

  const chunkMs = useMemo(() => {
    const ds = chunks
      .map((c) => c.durationMs)
      .filter((d): d is number => !!d)
      .sort((a, b) => a - b);
    return ds.length ? ds[Math.floor(ds.length / 2)] : 3000;
  }, [chunks]);

  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );

  const pick = (f: File | null) => {
    if (!f) return;
    if (url) URL.revokeObjectURL(url);
    setUrl(URL.createObjectURL(f));
    setName(f.name);
    setT(0);
    onActiveChange(null);
  };

  const onTime = () => {
    const a = audioRef.current;
    if (!a) return;
    setT(a.currentTime);
    const idx = Math.floor((a.currentTime * 1000) / chunkMs);
    const hit = chunks.find((c) => c.sequence === idx);
    onActiveChange(hit ? hit.sequence : null);
  };

  const seekTo = (seq: number) => {
    const a = audioRef.current;
    if (!a) return;
    a.currentTime = (seq * chunkMs) / 1000;
    setT(a.currentTime);
    onActiveChange(seq);
  };

  const playChunk = (seq: number) => {
    seekTo(seq);
    void audioRef.current?.play();
  };

  useImperativeHandle(ref, () => ({ seek: seekTo, play: playChunk }), [chunkMs, chunks]);

  const fmt = (s: number) =>
    `${Math.floor(s / 60)}:${Math.floor(s % 60).toString().padStart(2, '0')}`;

  if (!url) {
    return (
      <label className="inline-flex items-center gap-2.5 text-xs text-neutral-600 bg-neutral-50 border border-dashed border-neutral-300 rounded-lg px-3.5 py-2 cursor-pointer hover:border-neutral-500 hover:text-neutral-950 transition-colors">
        <Upload className="w-3.5 h-3.5" />
        <span>Load local audio file to sync playback with chunks</span>
        <input
          type="file"
          accept="audio/*"
          className="hidden"
          onChange={(e) => pick(e.target.files?.[0] ?? null)}
        />
      </label>
    );
  }

  const pct = dur ? (t / dur) * 100 : 0;

  return (
    <div className="bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-3 flex items-center gap-4">
      <audio
        ref={audioRef}
        src={url}
        onTimeUpdate={onTime}
        onLoadedMetadata={() => setDur(audioRef.current?.duration || 0)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          onActiveChange(null);
        }}
      />
      <button
        onClick={() => (playing ? audioRef.current?.pause() : void audioRef.current?.play())}
        className="w-8 h-8 rounded-full bg-neutral-950 text-white flex items-center justify-center shrink-0 hover:bg-neutral-800 transition-colors"
      >
        {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
      </button>

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="font-medium text-neutral-900 truncate">{name}</span>
          <span className="font-mono text-neutral-500 shrink-0 ml-2">
            {fmt(t)} / {fmt(dur)}
            {activeSequence !== null ? ` · Chunk ${activeSequence}` : ''}
          </span>
        </div>
        <div
          className="w-full h-1.5 bg-neutral-200 rounded-full overflow-hidden cursor-pointer"
          onClick={(e) => {
            if (!audioRef.current || !dur) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
            audioRef.current.currentTime = ratio * dur;
          }}
        >
          <div className="h-full bg-neutral-950 transition-all" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <button
        onClick={() => {
          audioRef.current?.pause();
          if (url) URL.revokeObjectURL(url);
          setUrl(null);
          setName('');
          onActiveChange(null);
        }}
        className="p-1 text-neutral-400 hover:text-neutral-950 transition-colors"
        title="Unload audio"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
});
