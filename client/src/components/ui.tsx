import { useEffect, type ReactNode } from 'react';

export const Spinner = () => <div className="spinner" role="status" aria-label="Yükleniyor" />;
export const ErrorBox = ({ message }: { message: string }) => <p className="error" role="alert">⚠️ {message}</p>;

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="panel modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="row between"><h2>{title}</h2><button className="btn small ghost" onClick={onClose}>✕</button></div>
        {children}
      </div>
    </div>
  );
}

export function Confetti() {
  const colors = ['var(--primary)', 'var(--accent)', 'var(--good)', 'var(--text)'];
  return (
    <div className="confetti" aria-hidden>
      {Array.from({ length: 36 }, (_, i) => (
        <i key={i} style={{ left: `${(i * 97) % 100}%`, background: colors[i % 4], animationDuration: `${2.2 + (i % 5) * 0.4}s`, animationDelay: `${(i % 7) * 0.12}s` }} />
      ))}
    </div>
  );
}

export const money = (n: number) => `${n} TL`;
export const pts = (n: number) => `${n > 0 ? '+' : ''}${n}`;
