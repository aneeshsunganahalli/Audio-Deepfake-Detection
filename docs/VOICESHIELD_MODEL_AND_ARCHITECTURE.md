# VoiceShield ML Model & Real-Time Architecture

This document explains how the **VoiceShield** deepfake audio detection model is structured and trained, its measured accuracy on repository benchmarks, how real-time audio streaming is achieved, and how the end-to-end system architecture works.

---

## 1. VoiceShield Model Overview & Training

**VoiceShield** is a multilingual synthetic-speech (deepfake) detection model deployed in **ONNX** format for low-overhead inference.

### Model Architecture
VoiceShield combines a self-supervised speech encoder with a graph-attention anti-spoofing back-end:

```mermaid
flowchart LR
    A["16 kHz Mono Waveform<br/>(48,000 samples / 3.0 s)"] --> B["Mean/Variance<br/>Normalization"]
    B --> C["XLS-R 300M<br/>(Self-Supervised Encoder)"]
    C --> D["AASIST<br/>(Spectro-Temporal Graph Attention)"]
    D --> E["2-Class Logits<br/>[genuine, synthetic]"]
    E --> F["Softmax Probabilities<br/>[0.0 – 1.0]"]
```

1. **Input Preprocessing**:
   - Accepts **16 kHz, mono, `float32`** audio of **exactly 48,000 samples (3.0 seconds)**.
   - Shorter clips are zero-padded; longer clips are truncated to 48,000 samples.
   - Applies per-window **mean/variance normalization** before inference:
     $$y = \frac{y - \mu}{\sqrt{\sigma^2 + 10^{-5}}}$$
2. **XLS-R 300M Front-End**:
   - A 300-million-parameter cross-lingual self-supervised speech representation model (wav2vec 2.0 family) that extracts frame-level acoustic and phonetic features directly from the raw waveform.
3. **AASIST Back-End**:
   - *Audio Anti-Spoofing using Integrated Spectro-Temporal Graph Attention Networks*. It models both spectral and temporal relationships across the XLS-R representations to detect synthesis artifacts.
4. **Classification Head**:
   - Outputs two logits `[genuine_logit, synthetic_logit]`, which are passed through a numerically stable softmax to produce `genuine_probability` (class `0`) and `synthetic_probability` (class `1`, clipped to `[0.0, 1.0]`).

### Training & Language Support
- **Multilingual Training**: VoiceShield was trained for multilingual deepfake audio detection across **5 supported languages**:
  - English (`en`)
  - Hindi (`hi`)
  - Tamil (`ta`)
  - Telugu (`te`)
  - Malayalam (`ml`)
- **Pretrained Deployment**: In this repository, VoiceShield is provisioned as a pretrained ONNX artifact (`best_model.onnx` / `voiceshield.onnx`) rather than trained from scratch by local training scripts.
- **Known Artifact Strengths & Limitations**:
  - **Strengths**: Effective at catching traditional Text-to-Speech (TTS) and older Voice Conversion (VC) systems that leave distinct phase distortions and spectral artifacts (e.g., Griffin-Lim-style vocoders).
  - **Limitations**: Struggles against **high-fidelity neural vocoders** (such as HiFi-GAN) that reconstruct phase continuity and glottal patterns closely enough to mask synthetic waveform artifacts, and can degrade on unseen accents or novel generators.

---

## 2. VoiceShield Accuracy & Evaluation Metrics

The following metrics are measured exclusively for the **VoiceShield** model from the repository's model audit (`docs/research/SIH_MODEL_AUDIT.md`) using tie-aware ROC evaluation.

### Historical Whole-Clip Benchmark
Evaluated across **1,485 internal development clips**, **1,490 internal test clips**, and **1,800 external clips** using Equal Error Rate (EER — lower is better; 50% equals random chance):

| Partition | Equal Error Rate (EER) |
|---|---:|
| Internal Development (1,485 clips) | **46.92%** |
| Internal Test (1,490 clips) | **53.31%** |
| External Evaluation (1,800 clips) | **27.89%** |

### Live-Contract 3-Second Smoke Evaluation
Evaluated on **86 usable 3-second clips** (44 genuine, 42 spoof) matching the live streaming window contract, using a raw `0.5` decision threshold:

| Metric | Result |
|---|---:|
| **AUC (Area Under ROC Curve)** | **0.5731** |
| **Equal Error Rate (EER)** | **43.18%** |
| **False Alarm Rate** (False Positives @ 0.5) | **56.82%** |
| **Miss Rate** (False Negatives @ 0.5) | **28.57%** |

**Takeaway**: On the repository's internal partitions and 3-second smoke sample, VoiceShield exhibits a high false-positive rate (`56.82%`) and near-chance internal EER, while performing comparatively better on the external evaluation split (`27.89%` EER).

---

## 3. End-to-End System Architecture

VoiceShield-AI is structured as a three-tier real-time pipeline connecting mobile/telephony audio capture to the ONNX inference service and a live monitoring dashboard.

```mermaid
flowchart LR
    A["CallVault (Android)<br/>48 kHz Mono PCM16"] -->|"WebSocket (ws://host:8010/)"| B["Media Gateway<br/>(Node.js / TypeScript)"]
    B -->|"3-sec Chunks (288,000 B)<br/>WebSocket (ws://localhost:8011)"| C["ML Service<br/>(FastAPI + VoiceShield ONNX)"]
    C -->|"JSON score response"| B
    B -->|"Async Persistence"| D["PostgreSQL<br/>(Prisma)"]
    B -->|"Live Updates (Socket.IO)"| E["Next.js Dashboard"]
    B -->|"Call Recording"| F["Disk (.wav)"]
```

### Component Breakdown

1. **CallVault (Android Audio Source)**
   - Runs a privileged background daemon (`RecorderServer`) that captures live phone call audio via `DirectAudioRecorderSession` at **48 kHz mono PCM16**.
   - Streams audio over WebSocket (`OkHttp`) via `WebSocketAudioSink`:
     1. Sends `session.start` JSON metadata (`session_id`, `source`, `sample_rate`, `channels`, `encoding`).
     2. Streams raw binary PCM16 frames.
     3. Sends `session.stop` JSON when the call ends.
   - Network errors are isolated so local call recording is never disrupted.

2. **Media Gateway (Node.js / TypeScript — Port `8010`)**
   - **`SessionManager`**: Tracks active call sessions by `session_id` and assigns each session a dedicated `AudioChunker`.
   - **`AudioChunker`**: Buffers arbitrary-sized incoming WebSocket frames and emits exact **3-second chunks**. Chunk byte size is computed dynamically from the stream format:
     $$\text{chunkBytes} = \text{sampleRate} \times \text{channels} \times \text{bytesPerSample} \times \text{durationSec}$$
     For 48 kHz mono PCM16, this equals $48{,}000 \times 1 \times 2 \times 3 = 288{,}000\text{ bytes}$ per chunk. Any trailing audio at call end is emitted as a partial final chunk via `flush()`.
   - **`MlClient`**: Maintains a persistent outbound WebSocket connection to the ML service (`ws://localhost:8011`), queuing up to 50 chunks during brief disconnects. For each chunk, it sends a JSON `audio.chunk` metadata frame followed by the binary PCM payload.
   - **Persistence & Broadcasting**: Writes the full call `.wav` to disk, asynchronously persists chunk records and ML scores to **PostgreSQL** via Prisma (`audio_chunks` and `ml_results` tables), and broadcasts real-time updates to the **Next.js** frontend over Socket.IO (`/dashboard`).

3. **ML Service (Python / FastAPI — Port `8011`)**
   - Hosts the WebSocket inference endpoint and HTTP upload/health endpoints (`/ready`, `/health`).
   - Loads the VoiceShield ONNX session once at startup (`FastAPI lifespan`) as a singleton.

---

## 4. How Real-Time Audio Processing Is Achieved

Processing live phone audio with a deep learning model requires strict control over buffering, resampling, thread concurrency, and inference latency:

1. **Fixed 3-Second Streaming Windows**:
   - Rather than waiting for a full call to finish, the Media Gateway's `AudioChunker` slices the continuous PCM stream into **3.0-second windows** as soon as 288,000 bytes arrive, enabling incremental scoring throughout an active call.
2. **Non-Blocking WebSocket State Machine**:
   - The ML server (`ml/server/websocket.py`) maintains an independent per-connection state machine (`WAIT_METADATA` $\rightarrow$ `WAIT_AUDIO`) with a bounded queue (`MAX_PENDING_CHUNKS = 10`).
   - Synchronous audio decoding and model inference are offloaded to a thread pool (`asyncio.get_event_loop().run_in_executor(...)`) so the async WebSocket event loop remains responsive across concurrent sessions.
3. **Fast High-Quality Resampling (`soxr`)**:
   - In `ml/pipeline/audio.py`, incoming little-endian `int16` PCM bytes are converted to `float32` in `[-1.0, 1.0]` and resampled from **48 kHz to 16 kHz** using `soxr.resample(..., quality="HQ")`.
   - `soxr` uses a high-quality sinc filter that preserves the exact 3-second duration (`144,000` samples $\rightarrow$ `48,000` samples) and runs significantly faster than `librosa.resample` for real-time workloads.
4. **Signal Integrity Gate**:
   - Before running VoiceShield, `assess_audio()` (`ml/pipeline/quality.py`) filters out invalid/non-finite arrays, segments under 1 second, silence/DC (`dBFS < -60`), and clips with `< 0.5 s` of active audio. Rejected windows return `null` immediately without wasting compute.
5. **ONNX Runtime Execution & Thread-Safe Serialization**:
   - VoiceShield runs through **ONNX Runtime** (`CPUExecutionProvider` by default, or `CUDAExecutionProvider` when GPU acceleration is configured), avoiding PyTorch eager-mode overhead at inference time.
   - Inference calls share the singleton ONNX session safely using a threading lock (`_inference_lock`).
6. **Latency Budget**:
   - A live alert requires the initial **3.0 seconds** of buffered audio plus resampling, ONNX inference, and WebSocket transport time. As long as per-chunk processing stays below 3.0 seconds (Real-Time Factor $< 1.0$), the pipeline keeps pace with live audio without falling behind.
