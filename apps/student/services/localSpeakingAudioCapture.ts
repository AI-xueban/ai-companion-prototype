// Local-only recording for original-voice replay. No upload or recognition.
export class LocalSpeakingAudioCapture {
  private version = 0;
  private recorder: MediaRecorder | null = null;
  private stream: MediaStream | null = null;
  private result: Promise<Blob | null> = Promise.resolve(null);
  async start() {
    this.cancel();
    const version = ++this.version;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') throw new Error('当前浏览器不支持原音录制');
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (version !== this.version) { stream.getTracks().forEach(track => track.stop()); return; }
    this.stream = stream;
    try {
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      this.recorder = recorder;
      this.result = new Promise(resolve => {
        recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
        recorder.onerror = () => { resolve(null); stream.getTracks().forEach(track => track.stop()); };
        recorder.onstop = () => {
          stream.getTracks().forEach(track => track.stop());
          resolve(chunks.length ? new Blob(chunks, { type: recorder.mimeType || chunks[0].type }) : null);
        };
      });
      recorder.start();
    } catch (error) { stream.getTracks().forEach(track => track.stop()); this.stream = null; throw error; }
  }
  stop(): Promise<Blob | null> {
    ++this.version; // A permission response after release must not start recording.
    const recorder = this.recorder;
    this.recorder = null;
    this.stream = null;
    if (!recorder || recorder.state === 'inactive') return Promise.resolve(null);
    recorder.stop();
    return this.result;
  }
  cancel() {
    ++this.version;
    const recorder = this.recorder;
    this.recorder = null;
    if (recorder && recorder.state !== 'inactive') recorder.stop();
    this.stream?.getTracks().forEach(track => track.stop());
    this.stream = null;
  }
}
