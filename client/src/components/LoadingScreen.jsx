// components/LoadingScreen.jsx
import { useEffect, useState } from 'react';

const STEPS = [
  { label: 'Fingerprinting device & browser…',   icon: '💻' },
  { label: 'Checking real permission states…',   icon: '🔐' },
  { label: 'Mapping installed apps to OS…',      icon: '📱' },
  { label: 'Scoring exposure & saving to DB…',   icon: '📊' },
];

export default function LoadingScreen({ step }) {
  const [dots, setDots] = useState('');
  useEffect(() => {
    const t = setInterval(() => setDots(d => d.length >= 3 ? '' : d + '.'), 400);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="min-h-[calc(100vh-57px)] flex flex-col items-center justify-center gap-8 px-6">
      {/* Rings */}
      <div className="relative w-28 h-28">
        <div className="absolute inset-0 rounded-full border-2 border-white/5 border-t-[#00d4aa] animate-spin" />
        <div className="absolute inset-4 rounded-full border-2 border-white/5 border-t-[#7c6fff] animate-spin"
          style={{ animationDirection:'reverse', animationDuration:'700ms' }} />
        <div className="absolute inset-0 flex items-center justify-center text-2xl">🔍</div>
      </div>

      <div className="text-[#00d4aa] font-mono text-sm tracking-widest animate-pulse">
        SCANNING{dots}
      </div>

      <div className="flex flex-col gap-3 w-full max-w-xs">
        {STEPS.map((s, i) => {
          const done    = i < step;
          const active  = i === step - 1;
          return (
            <div key={i} className={`flex items-center gap-3 font-mono text-xs transition-all duration-500
              ${done ? 'text-[#00d4aa]' : active ? 'text-white/60' : 'text-white/20'}`}>
              <span className="text-base w-5 text-center">{done ? '✓' : s.icon}</span>
              <span>{s.label}</span>
              {active && <span className="ml-auto animate-pulse text-[#00d4aa]">●</span>}
            </div>
          );
        })}
      </div>

      <p className="text-white/20 font-mono text-[11px] text-center max-w-xs">
        Collecting real browser signals — no data leaves your machine until you confirm.
      </p>
    </div>
  );
}
