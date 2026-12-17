"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Microphone recording for the practice room. Audio stays in the browser: it
 * is recorded with MediaRecorder for replay and measured with the Web Audio
 * API for talk time and pauses. Nothing is uploaded.
 *
 * Optional live transcription uses the browser's own speech service when the
 * person turns it on. That service may send audio to the browser's maker, so
 * it is off by default and the UI says so.
 */

type RecognitionResultList = ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
type Recognition = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: { resultIndex: number; results: RecognitionResultList }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};
type RecognitionCtor = new () => Recognition;

function recognitionCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export type Delivery = {
  durationSec: number;
  /** Seconds with voice above the noise floor. */
  talkSec: number;
  /** Silences of 1.5 seconds or more, after the first word. */
  pauses: number;
  longestPauseSec: number;
};

export type RecorderState = "idle" | "requesting" | "recording" | "done" | "denied" | "unsupported";

const PAUSE_MIN = 1.5;

export function useRecorder() {
  const [state, setState] = useState<RecorderState>("idle");
  const [elapsed, setElapsed] = useState(0);
  const [level, setLevel] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [delivery, setDelivery] = useState<Delivery | null>(null);
  const [transcript, setTranscript] = useState("");
  const [interim, setInterim] = useState("");
  const [transcribeError, setTranscribeError] = useState<string | null>(null);

  const refs = useRef<{
    stream?: MediaStream;
    rec?: MediaRecorder;
    ctx?: AudioContext;
    raf?: number;
    chunks: Blob[];
    started: number;
    speech?: Recognition;
    lastLoud: number;
    talk: number;
    pauses: number;
    longest: number;
    spoke: boolean;
    lastFrame: number;
  }>({ chunks: [], started: 0, lastLoud: 0, talk: 0, pauses: 0, longest: 0, spoke: false, lastFrame: 0 });

  const canTranscribe = recognitionCtor() !== null;

  const cleanup = useCallback(() => {
    const r = refs.current;
    if (r.raf) cancelAnimationFrame(r.raf);
    r.stream?.getTracks().forEach((t) => t.stop());
    void r.ctx?.close().catch(() => {});
    r.ctx = undefined;
    r.stream = undefined;
  }, []);

  useEffect(() => () => cleanup(), [cleanup]);
  useEffect(() => () => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
  }, [audioUrl]);

  const start = useCallback(
    async ({ transcribe }: { transcribe: boolean }) => {
      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
        setState("unsupported");
        return;
      }
      setState("requesting");
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch {
        setState("denied");
        return;
      }
      const r = refs.current;
      Object.assign(r, { stream, chunks: [], started: performance.now(), lastLoud: performance.now(), talk: 0, pauses: 0, longest: 0, spoke: false, lastFrame: performance.now() });
      setAudioUrl(null);
      setDelivery(null);
      setTranscript("");
      setInterim("");
      setTranscribeError(null);

      const rec = new MediaRecorder(stream);
      rec.ondataavailable = (e) => e.data.size && r.chunks.push(e.data);
      rec.onstop = () => setAudioUrl(URL.createObjectURL(new Blob(r.chunks, { type: rec.mimeType || "audio/webm" })));
      rec.start(250);
      r.rec = rec;

      const ctx = new AudioContext();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      ctx.createMediaStreamSource(stream).connect(analyser);
      r.ctx = ctx;
      const buf = new Float32Array(analyser.fftSize);
      const tick = () => {
        analyser.getFloatTimeDomainData(buf);
        let sum = 0;
        for (const v of buf) sum += v * v;
        const rms = Math.sqrt(sum / buf.length);
        const now = performance.now();
        const dt = (now - r.lastFrame) / 1000;
        r.lastFrame = now;
        if (rms > 0.02) {
          const gap = (now - r.lastLoud) / 1000;
          if (r.spoke && gap >= PAUSE_MIN) {
            r.pauses += 1;
            r.longest = Math.max(r.longest, gap);
          }
          r.spoke = true;
          r.lastLoud = now;
          r.talk += dt;
        }
        setLevel(Math.min(1, rms * 8));
        setElapsed(Math.floor((now - r.started) / 1000));
        r.raf = requestAnimationFrame(tick);
      };
      r.raf = requestAnimationFrame(tick);

      const Ctor = recognitionCtor();
      if (transcribe && Ctor) {
        const sr = new Ctor();
        sr.continuous = true;
        sr.interimResults = true;
        sr.lang = navigator.language || "en-AU";
        sr.onresult = (e) => {
          let final = "";
          let live = "";
          for (let i = e.resultIndex; i < e.results.length; i++) {
            const res = e.results[i];
            if (res.isFinal) final += `${res[0].transcript} `;
            else live += res[0].transcript;
          }
          if (final) setTranscript((t) => `${t}${final}`.replace(/\s+/g, " "));
          setInterim(live);
        };
        sr.onerror = (e) => setTranscribeError(e.error === "not-allowed" ? "Transcription was blocked." : "Transcription stopped. You can type what you said instead.");
        sr.onend = () => setInterim("");
        try {
          sr.start();
          r.speech = sr;
        } catch {
          setTranscribeError("Transcription isn't available right now.");
        }
      }
      setState("recording");
    },
    [],
  );

  const stop = useCallback(() => {
    const r = refs.current;
    const durationSec = Math.round((performance.now() - r.started) / 1000);
    if (r.rec && r.rec.state !== "inactive") r.rec.stop();
    r.speech?.stop();
    r.speech = undefined;
    cleanup();
    setLevel(0);
    setDelivery({ durationSec, talkSec: Math.round(r.talk), pauses: r.pauses, longestPauseSec: Math.round(r.longest * 10) / 10 });
    setState("done");
  }, [cleanup]);

  const reset = useCallback(() => {
    setState("idle");
    setElapsed(0);
    setDelivery(null);
    setAudioUrl(null);
    setTranscript("");
    setInterim("");
  }, []);

  return { state, elapsed, level, audioUrl, delivery, transcript, setTranscript, interim, transcribeError, canTranscribe, start, stop, reset };
}
