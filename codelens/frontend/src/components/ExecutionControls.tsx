import type { usePlayback } from "../playback/usePlayback";

export function ExecutionControls({ playback, available }: { playback: ReturnType<typeof usePlayback>; available: boolean }) {
  const { index, last, playing, goTo, toggle, delay, setDelay } = playback;
  return <div className="controls">
    <div className="transport">
      <button disabled={!available || index === 0} onClick={() => goTo(0)}>Reset</button>
      <button disabled={!available || index === 0} onClick={() => goTo(index - 1)}>Previous</button>
      <button className="primary play" disabled={!available} onClick={toggle}>{playing ? "Pause" : "Play"}</button>
      <button disabled={!available || index === last} onClick={() => goTo(index + 1)}>Next</button>
    </div>
    <div className="step-row">
      <span className="step-count" aria-live="polite">Step {index} of {available ? last : 0}</span>
      <input aria-label="Execution step" type="range" min={0} max={last} value={index} disabled={!available} onChange={e => goTo(Number(e.target.value))} />
      <label className="speed">Speed <select aria-label="Playback speed" value={delay} onChange={e => setDelay(Number(e.target.value))}>
        <option value={1400}>Slow</option><option value={900}>Normal</option><option value={350}>Fast</option>
      </select></label>
    </div>
  </div>;
}
