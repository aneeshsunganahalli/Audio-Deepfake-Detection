import { GATEWAY_URL } from './api';

export const ML_SERVER_URL =
  import.meta.env.VITE_ML_URL ||
  (typeof window !== 'undefined'
    ? `http://${window.location.hostname}:8011`
    : 'http://localhost:8011');

export class MlApi {
  static async getReady() {
    const res = await fetch(`${ML_SERVER_URL}/ready`);
    if (!res.ok) throw new Error('ML service not ready');
    return res.json();
  }

  static async getModels() {
    const res = await fetch(`${ML_SERVER_URL}/api/models`);
    if (!res.ok) throw new Error('Failed to fetch model status');
    return res.json();
  }

  /** Run the VoiceShield model endpoint (dhwani backend route) and log to gateway DB. */
  static async runVoiceShield(file: File) {
    const formData = new FormData();
    formData.append('audio', file);
    const res = await fetch(`${ML_SERVER_URL}/api/inference/dhwani`, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Failed to run VoiceShield model');
    }
    const data = await res.json();
    this.saveTestRun(file.name, data);
    return data;
  }

  static async getTestHistory() {
    const res = await fetch(`${GATEWAY_URL}/api/tests`);
    if (!res.ok) throw new Error('Failed to fetch test history');
    return res.json();
  }

  private static async saveTestRun(filename: string, resultData: any) {
    try {
      const score =
        resultData?.result?.synthetic_probability ??
        resultData?.result?.fusion?.aiGeneratedScore ??
        null;

      await fetch(`${GATEWAY_URL}/api/tests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename,
          duration: resultData.input?.durationSec,
          model: 'dhwani',
          model_version: resultData.modelVersion,
          status: resultData.status,
          latency_ms: resultData.latencyMs,
          result_json: resultData.result,
          fusion_config_json: null,
          final_score: score,
          is_pipeline: false,
        }),
      });
    } catch (e) {
      console.error('Failed to save test history to DB', e);
    }
  }
}
