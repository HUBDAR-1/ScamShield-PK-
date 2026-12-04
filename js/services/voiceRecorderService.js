/**
 * MAHA AI - Real-Time WhatsApp-Style Voice Recorder & Web Audio Waveform Engine
 * Developer: Hubdar Hussain (Vibe Coder · Website Developer)
 */

export class VoiceRecorderService {
  constructor() {
    this.mediaStream = null;
    this.mediaRecorder = null;
    this.audioContext = null;
    this.analyser = null;
    this.sourceNode = null;
    this.animationFrameId = null;
    this.recordedChunks = [];
    this.recordingStartTime = 0;
    this.pausedElapsed = 0;
    this.timerInterval = null;
    this.state = 'idle'; // 'idle' | 'recording' | 'paused' | 'stopped'
    this.mimeType = 'audio/webm';
    this.audioBlob = null;
    this.audioBase64 = null;
    this.durationSeconds = 0;
  }

  isRecordingOrPaused() {
    return this.state === 'recording' || this.state === 'paused';
  }

  async startRecording(canvasElement, onTimerTick, onError) {
    if (this.state !== 'idle') return;

    try {
      this.mediaStream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        } 
      });
    } catch (err) {
      console.error('Microphone permission error:', err);
      if (onError) onError(err);
      return false;
    }

    // Determine optimal supported MIME type
    const types = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/ogg;codecs=opus',
      'audio/ogg',
      'audio/mp4',
      'audio/wav'
    ];
    this.mimeType = types.find(t => MediaRecorder.isTypeSupported(t)) || 'audio/webm';

    this.recordedChunks = [];
    this.mediaRecorder = new MediaRecorder(this.mediaStream, { mimeType: this.mimeType });

    this.mediaRecorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) {
        this.recordedChunks.push(e.data);
      }
    };

    // Setup Web Audio API for actual amplitude waveform
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      this.audioContext = new AudioCtx();
      this.sourceNode = this.audioContext.createMediaStreamSource(this.mediaStream);
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 64;
      this.analyser.smoothingTimeConstant = 0.65;
      this.sourceNode.connect(this.analyser);
    }

    this.state = 'recording';
    this.mediaRecorder.start(100); // 100ms chunk slices
    this.recordingStartTime = Date.now();
    this.pausedElapsed = 0;

    // Start Timer
    this.timerInterval = setInterval(() => {
      if (this.state === 'recording') {
        const totalMs = (Date.now() - this.recordingStartTime) + this.pausedElapsed;
        this.durationSeconds = Math.floor(totalMs / 1000);
        const mins = String(Math.floor(this.durationSeconds / 60)).padStart(2, '0');
        const secs = String(this.durationSeconds % 60).padStart(2, '0');
        if (onTimerTick) onTimerTick(`${mins}:${secs}`, this.durationSeconds);
      }
    }, 200);

    // Start Waveform
    if (canvasElement && this.analyser) {
      this.startWaveformLoop(canvasElement);
    }

    return true;
  }

  startWaveformLoop(canvas) {
    const ctx = canvas.getContext('2d');
    const bufferLength = this.analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const draw = () => {
      if (this.state !== 'recording' && this.state !== 'paused') return;

      this.animationFrameId = requestAnimationFrame(draw);

      if (this.state === 'paused') {
        // Keep static bars when paused
        return;
      }

      this.analyser.getByteFrequencyData(dataArray);

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const numBars = 28;
      const barWidth = 3;
      const gap = 4;
      const totalWidth = numBars * (barWidth + gap);
      const startX = Math.max(0, (canvas.width - totalWidth) / 2);

      for (let i = 0; i < numBars; i++) {
        const dataIdx = Math.floor((i / numBars) * bufferLength);
        const val = dataArray[dataIdx] || 0;
        // Normalize between 4px and max canvas height - 4
        const barHeight = Math.max(4, (val / 255) * (canvas.height - 6));
        const x = startX + i * (barWidth + gap);
        const y = (canvas.height - barHeight) / 2;

        ctx.fillStyle = '#EF4444'; // Red recording wave
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(x, y, barWidth, barHeight, 2) : ctx.rect(x, y, barWidth, barHeight);
        ctx.fill();
      }
    };

    draw();
  }

  pauseRecording() {
    if (this.state !== 'recording' || !this.mediaRecorder) return;
    try {
      this.mediaRecorder.pause();
      this.pausedElapsed += (Date.now() - this.recordingStartTime);
      this.state = 'paused';
    } catch (e) {
      console.warn('Pause error:', e);
    }
  }

  resumeRecording() {
    if (this.state !== 'paused' || !this.mediaRecorder) return;
    try {
      this.mediaRecorder.resume();
      this.recordingStartTime = Date.now();
      this.state = 'recording';
    } catch (e) {
      console.warn('Resume error:', e);
    }
  }

  cancelRecording() {
    this.cleanup();
    this.state = 'idle';
    this.recordedChunks = [];
    this.audioBlob = null;
    this.audioBase64 = null;
  }

  async stopAndFinalize() {
    return new Promise((resolve) => {
      if (!this.mediaRecorder || this.state === 'idle') {
        resolve(null);
        return;
      }

      this.mediaRecorder.onstop = async () => {
        const cleanMime = (this.mimeType || 'audio/webm').split(';')[0].trim();
        const blob = new Blob(this.recordedChunks, { type: cleanMime });
        this.audioBlob = blob;

        if (blob.size === 0) {
          this.cleanup();
          this.state = 'idle';
          resolve(null);
          return;
        }

        // Convert to base64
        const reader = new FileReader();
        reader.onloadend = () => {
          this.audioBase64 = reader.result;
          const result = {
            blob: this.audioBlob,
            base64: this.audioBase64,
            mimeType: cleanMime,
            duration: this.durationSeconds,
            durationFormatted: `${String(Math.floor(this.durationSeconds / 60)).padStart(2, '0')}:${String(this.durationSeconds % 60).padStart(2, '0')}`
          };
          this.cleanup();
          this.state = 'idle';
          resolve(result);
        };
        reader.readAsDataURL(blob);
      };

      try {
        if (this.mediaRecorder.state !== 'inactive') {
          try { this.mediaRecorder.requestData(); } catch (e) {}
          this.mediaRecorder.stop();
        }
      } catch (e) {
        this.cleanup();
        this.state = 'idle';
        resolve(null);
      }
    });
  }

  cleanup() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(t => t.stop());
      this.mediaStream = null;
    }
    if (this.audioContext && this.audioContext.state !== 'closed') {
      try { this.audioContext.close(); } catch (e) {}
      this.audioContext = null;
    }
    this.sourceNode = null;
    this.analyser = null;
    this.mediaRecorder = null;
  }
}

export const voiceRecorder = new VoiceRecorderService();
