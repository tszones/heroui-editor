import { CircleCheck, CircleX, TriangleAlert, X } from 'lucide-react';
import {
  createContext,
  useContext,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react';
import * as Aria from 'react-aria-components';
import './extras.css';

type Size = 'sm' | 'md' | 'lg';
type Tone = 'accent' | 'current' | 'danger' | 'success' | 'warning';
type IndicatorProps = { size?: Size; color?: Tone };

type AvatarProps = ComponentProps<'span'> & { size?: Size };
type ImageProps = ComponentProps<'img'> & {
  onLoadingStatusChange?: (status: 'loaded' | 'error') => void;
};

function AvatarRoot({ size, ...props }: AvatarProps) {
  return (
    <span
      role={props['aria-label'] || props['aria-labelledby'] ? 'img' : undefined}
      {...props}
      data-slot="avatar"
      data-size={size}
    />
  );
}

function ImageRequest({ onLoadingStatusChange, onLoad, onError, ...props }: ImageProps) {
  const [loaded, setLoaded] = useState(false);
  return (
    <img
      alt=""
      {...props}
      data-slot="avatar-image"
      data-loaded={loaded || undefined}
      onLoad={(event) => {
        setLoaded(true);
        onLoad?.(event);
        onLoadingStatusChange?.('loaded');
      }}
      onError={(event) => {
        setLoaded(false);
        onError?.(event);
        onLoadingStatusChange?.('error');
      }}
    />
  );
}

export const Avatar = Object.assign(AvatarRoot, {
  Image(props: ImageProps) {
    // Isolate late load/error events when a list reuses a row for another person.
    if (!props.src && !props.srcSet) return null;
    return <ImageRequest key={JSON.stringify([props.src, props.srcSet])} {...props} />;
  },
  Fallback: (props: ComponentProps<'span'>) => <span {...props} data-slot="avatar-fallback" />,
});

const ProgressContext = createContext<Aria.ProgressBarRenderProps>({
  percentage: 0, valueText: '', isIndeterminate: false,
});
type ProgressProps = ComponentProps<typeof Aria.ProgressBar> & IndicatorProps;

function Progress({ children, size, color, ...props }: ProgressProps) {
  return (
    <Aria.ProgressBar {...props} data-slot="progress" data-size={size} data-color={color}>
      {(state) => (
        <ProgressContext.Provider value={state}>
          {typeof children === 'function' ? children(state) : children}
        </ProgressContext.Provider>
      )}
    </Aria.ProgressBar>
  );
}

function usePercentage() {
  const { percentage } = useContext(ProgressContext);
  return percentage === undefined ? undefined : Math.min(100, Math.max(0, percentage));
}

export const ProgressBar = Object.assign(Progress, {
  Track: (props: ComponentProps<'div'>) => <div {...props} data-slot="progress-track" />,
  Fill({ style, ...props }: ComponentProps<'div'>) {
    const percentage = usePercentage();
    const width = percentage === undefined ? undefined : `${percentage}%`;
    return <div {...props} data-slot="progress-fill" style={{ ...style, width }} />;
  },
  Output(props: ComponentProps<'span'>) {
    return <span {...props} data-slot="progress-output">{useContext(ProgressContext).valueText}</span>;
  },
});

export const ProgressCircle = Object.assign((props: ProgressProps) => <Progress {...props} />, {
  Track: (props: ComponentProps<'svg'>) => (
    <svg viewBox="0 0 40 40" aria-hidden="true" {...props} data-slot="progress-ring" />
  ),
  TrackCircle: (props: ComponentProps<'circle'>) => (
    <circle cx={20} cy={20} r={17} {...props} data-slot="ring-track" />
  ),
  FillCircle: (props: ComponentProps<'circle'>) => (
    <circle cx={20} cy={20} r={17} {...props} data-slot="ring-fill" pathLength={100}
      strokeDasharray={`${usePercentage() ?? 30} 100`} />
  ),
});

export function Spinner({ size, color, ...props }: ComponentProps<'span'> & IndicatorProps) {
  // LoadingIcon owns the localized live region. Busy buttons pass aria-hidden here.
  return <span {...props} data-slot="spinner" data-size={size} data-color={color} />;
}

function SliderRoot<T extends number | number[]>(props: Aria.SliderProps<T>) {
  return <Aria.Slider {...props} data-slot="slider" />;
}
export const Slider = Object.assign(SliderRoot, {
  Track: (props: ComponentProps<typeof Aria.SliderTrack>) => <Aria.SliderTrack {...props} data-slot="slider-track" />,
  Fill: (props: ComponentProps<typeof Aria.SliderFill>) => <Aria.SliderFill {...props} data-slot="slider-fill" />,
  Thumb: (props: ComponentProps<typeof Aria.SliderThumb>) => <Aria.SliderThumb {...props} data-slot="slider-thumb" />,
});

const icons = { success: CircleCheck, danger: CircleX, warning: TriangleAlert };
type Notice = { kind: keyof typeof icons; message: ReactNode };
type ToastOptions = { timeout?: number; onClose?: () => void };
// First notification can arrive before the lazily imported region commits.
const queue = new Aria.UNSTABLE_ToastQueue<Notice>({ maxVisibleToasts: 3 });
function send(kind: Notice['kind']) {
  return (message: ReactNode, { timeout = 5000, onClose }: ToastOptions = {}) =>
    queue.add({ kind, message }, { timeout, onClose });
}
export const toast = {
  success: send('success'), danger: send('danger'), warning: send('warning'),
  clear: () => queue.clear(),
};

// A region only mounts when the queue is nonempty. Discard the backlog when
// its portal leaves the DOM, but keep it on StrictMode's immediate ref replay.
function watchRegion(region: HTMLDivElement | null) {
  if (!region) return;
  return () => {
    if (!queue.visibleToasts.length) return;
    queueMicrotask(() => {
      if (!region.isConnected) queue.clear();
    });
  };
}

function ToastProvider({ placement = 'bottom' }: { placement?: 'bottom' }) {
  return (
    <Aria.UNSTABLE_ToastRegion ref={watchRegion} queue={queue} data-slot="toaster" data-placement={placement}>
      {({ toast: note }) => {
        const Icon = icons[note.content.kind];
        return (
          <Aria.UNSTABLE_Toast
            toast={note}
            data-slot="toast"
            data-kind={note.content.kind}
            render={(props) => (
              <div {...props} onKeyDownCapture={(event) => {
                if (event.key !== 'Escape' || event.nativeEvent.isComposing) return;
                event.stopPropagation();
                queue.close(note.key);
              }} />
            )}
          >
            <Icon aria-hidden="true" size={18} />
            <Aria.UNSTABLE_ToastContent data-slot="toast-content">
              <Aria.Text slot="title">{note.content.message}</Aria.Text>
            </Aria.UNSTABLE_ToastContent>
            <Aria.Button slot="close" data-slot="toast-close"><X aria-hidden="true" size={16} /></Aria.Button>
          </Aria.UNSTABLE_Toast>
        );
      }}
    </Aria.UNSTABLE_ToastRegion>
  );
}
export const Toast = { Provider: ToastProvider };

export const extras = {
  Avatar, ProgressBar, ProgressCircle, Slider, Spinner, Toast, toast,
  Autocomplete: { Filter: Aria.Autocomplete },
  Form: Aria.Form,
  FieldError: (props: ComponentProps<typeof Aria.FieldError>) => <Aria.FieldError {...props} data-slot="field-error" />,
};
