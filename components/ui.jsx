import { clamp } from '@/lib/format';

export function ProgressBar({ value, className = '', tone }) {
  return (
    <div className={`progress ${className}`}>
      <div
        className={`progress-fill ${tone === 'gold' ? 'gold' : tone === 'mint' ? 'mint' : ''}`}
        style={{ width: `${clamp(value, 0, 100)}%` }}
      />
    </div>
  );
}

export function Ring({ value, size = 64, stroke = 6, tone }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = clamp(value, 0, 100);
  const color = tone === 'gold' ? '#FFB84D' : tone === 'mint' ? '#2EC4A0' : '#7C6CF0';
  return (
    <div className="ring-wrap" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle className="ring-bg" cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} />
        <circle
          className="ring-fg"
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v / 100)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="ring-label">{Math.round(v)}%</div>
    </div>
  );
}

export function StatCard({ emoji, num, label }) {
  return (
    <div className="card stat-card hoverable">
      <div className="stat-emoji">{emoji}</div>
      <div className="stat-num">{num}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}

export function Pill({ children, tone }) {
  return <span className={`pill ${tone || ''}`}>{children}</span>;
}

export function SectionTitle({ children }) {
  return <h3 className="section-title">{children}</h3>;
}

export function Logo({ small }) {
  return (
    <div className="logo">
      <div className="logo-mark">V</div>
      <div>
        Vocaby
        {!small && <small>Learn. Practice. Speak.</small>}
      </div>
    </div>
  );
}

export function EmptyState({ emoji = '🌱', text, sub }) {
  return (
    <div className="empty-state">
      <span className="e-emoji">{emoji}</span>
      <b>{text}</b>
      {sub && <p className="soft small mt8">{sub}</p>}
    </div>
  );
}

export function StatusTag({ status }) {
  return <span className={`tag ${status === 'Mastered' ? 'mastered' : status === 'Familiar' ? 'familiar' : 'learning'}`}>{status}</span>;
}

export function Modal({ open, onClose, children }) {
  if (!open) return null;
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}
