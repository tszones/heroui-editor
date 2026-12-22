import { Still, type StillName } from './still.tsx';
import { type TrialKind, useFrame, useStage } from './use-trial.ts';

/**
 * The paid editor itself, from the online trial. A picture of the same page
 * stands in until the frame is ready, and stays when there is no trial.
 */
export function TrialFrame({
  kind,
  title,
  still,
  inert,
  onReady,
}: {
  kind: TrialKind;
  title: string;
  still: StillName;
  inert?: boolean;
  onReady?: (page: Window) => void;
}) {
  const { stage, source } = useStage(kind);
  const { frame, state } = useFrame(onReady);
  return (
    <div ref={stage} className="pro-stage" data-kind={kind} data-state={state}>
      <Still name={still} first={kind === 'page'} />
      {source && state !== 'missing' ? (
        <iframe
          key={source}
          ref={frame}
          src={source}
          title={title}
          tabIndex={inert ? -1 : undefined}
          inert={inert}
          className="pro-frame"
        />
      ) : null}
    </div>
  );
}
