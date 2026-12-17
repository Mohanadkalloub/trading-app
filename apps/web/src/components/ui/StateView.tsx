import type { ReactNode } from 'react';
import styles from './ui.module.css';

type Props =
  | { kind: 'loading'; label?: string }
  | { kind: 'error'; message: string; onRetry?: () => void }
  | { kind: 'empty'; icon: ReactNode; title: string; message: string; action?: ReactNode };

/** One component for loading / error / empty so every view handles them the same way. */
export function StateView(props: Props) {
  if (props.kind === 'loading') {
    return (
      <div className={styles.state} role="status">
        <span className={styles.spinner} />
        <span className="visually-hidden">{props.label ?? 'Loading'}</span>
      </div>
    );
  }

  if (props.kind === 'error') {
    return (
      <div className={styles.state} role="alert">
        <span className={styles.stateIcon} aria-hidden>
          ⚠
        </span>
        <p className={styles.stateTitle}>Something went wrong</p>
        <p className={styles.stateMessage}>{props.message}</p>
        {props.onRetry && (
          <button className={styles.stateButton} onClick={props.onRetry}>
            Try again
          </button>
        )}
      </div>
    );
  }

  return (
    <div className={styles.state}>
      <span className={styles.stateIcon}>{props.icon}</span>
      <p className={styles.stateTitle}>{props.title}</p>
      <p className={styles.stateMessage}>{props.message}</p>
      {props.action}
    </div>
  );
}
