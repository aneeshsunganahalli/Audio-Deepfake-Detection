export interface RankableChunk {
  sequence: number;
  deepfakeScore?: number | null;
  voiceshieldScore?: number | null;
}

/** Highest synthetic-speech evidence first; equal or unknown values remain chronological. */
export function rankChunksByAiScore<T extends RankableChunk>(chunks: T[]): T[] {
  return [...chunks].sort((left, right) => {
    const leftScore = left.voiceshieldScore ?? left.deepfakeScore;
    const rightScore = right.voiceshieldScore ?? right.deepfakeScore;
    const leftIsScored = typeof leftScore === 'number' && Number.isFinite(leftScore);
    const rightIsScored = typeof rightScore === 'number' && Number.isFinite(rightScore);

    if (leftIsScored && rightIsScored && leftScore !== rightScore) return rightScore - leftScore;
    if (leftIsScored !== rightIsScored) return leftIsScored ? -1 : 1;
    return left.sequence - right.sequence;
  });
}
