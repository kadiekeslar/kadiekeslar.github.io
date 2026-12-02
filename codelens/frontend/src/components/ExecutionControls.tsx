import type { usePlayback } from "../playback/usePlayback";

export function ExecutionControls({ playback, available }: { playback: ReturnType<typeof usePlayback>; available: boolean }) {
  const { index, last, playing, goTo, toggle } = playback;
  return <div className="controls" aria-label="Execution controls">
    <div className="transport"><button disabled={!available || index === 0} onClick={() => goTo(0)}>Restart</button><button disabled={!available || index === 0} onClick={() => goTo(index - 1)}>Previous step</button><button className="play-button" disabled={!available} onClick={toggle}>{playing ? "Pause" : "Play"}</button><button disabled={!available || index === last} onClick={() => goTo(index + 1)}>Next step</button></div>
    <div className="timeline"><input aria-label="Execution timeline" type="range" min={0} max={last} value={index} disabled={!available} onChange={e => goTo(Number(e.target.value))} /><output aria-label="Current step">{index} / {last}</output></div>
  </div>;
}
