import { useEffect, useState } from "react";
import type { ExecutionTrace } from "../types/trace";

export function usePlayback(trace: ExecutionTrace | null) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [delay, setDelay] = useState(2200);
  const last = Math.max(0, (trace?.snapshots.length ?? 1) - 1);
  useEffect(() => { setIndex(0); setPlaying(false); }, [trace]);
  useEffect(() => {
    if (!playing || !trace) return;
    if (index >= last) { setPlaying(false); return; }
    const timer = window.setTimeout(() => setIndex(i => Math.min(i + 1, last)), delay);
    return () => window.clearTimeout(timer);
  }, [playing, index, trace, last, delay]);
  const goTo = (step: number) => { setPlaying(false); setIndex(Math.max(0, Math.min(step, last))); };
  const toggle = () => {
    if (!trace) return;
    if (index === last) setIndex(0);
    setPlaying(p => !p);
  };
  return { index, last, playing, delay, setDelay, goTo, toggle,
    snapshot: trace?.snapshots[index] ?? null, previous: trace?.snapshots[index - 1] ?? null };
}
