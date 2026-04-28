// pages/Dashboard.jsx — v3: Real permission counts + accurate breakdown
import { useEffect, useState } from 'react';

const WEIGHTS   = { camera:30, location:25, mic:20, contacts:25 };
const BREAKDOWN = [
  { key:'cameraRisk',   icon:'📷', label:'Camera',     color:'#ff4d6d', max:30, perm:'camera'   },
  { key:'locationRisk', icon:'📍', label:'Location',   color:'#ffb347', max:25, perm:'location' },
  { key:'micRisk',      icon:'🎙️', label:'Microphone', color:'#a89fff', max:20, perm:'mic'      },
  { key:'contactsRisk', icon:'👥', label:'Contacts',   color:'#00d4aa', max:25, perm:'contacts' },
];

const scoreColor = s => s < 35 ? '#00d4aa' : s < 65 ? '#ffb347' : '#ff4d6d';
const riskWord   = s => s < 35 ? 'LOW RISK' : s < 65 ? 'MEDIUM RISK' : 'HIGH RISK';
const riskClass  = l =>
  l === 'high'   ? 'bg-red-400/10 text-red-400 border-red-400/20' :
  l === 'medium' ? 'bg-amber-400/10 text-amber-400 border-amber-400/20' :
                   'bg-emerald-400/10 text-emerald-400 border-emerald-400/20';

const permStateColor = s => s==='granted'?'#00d4aa':s==='denied'?'#ff4d6d':s==='prompt'?'#ffb347':'#4a4f60';
const permStateLabel = s => s==='granted'?'GRANTED':s==='denied'?'BLOCKED':s==='prompt'?'NOT SET':'UNKNOWN';

export default function Dashboard({ data, onRescan, onDemoScan, navigate }) {
  const [count, setCount] = useState(0);
  const score  = data?.totalExposureScore ?? 0;
  const color  = scoreColor(score);

  // Animated score counter
  useEffect(() => {
    setCount(0);
    if (score === 0) return;
    let v = 0;
    const step = score / 50;
    const t = setInterval(() => {
      v += step;
      if (v >= score) { setCount(score); clearInterval(t); }
      else setCount(Math.round(v));
    }, 20);
    return () => clearInterval(t);
  }, [score]);

  const R = 60, C = 2 * Math.PI * R;
  const offset = C - (score / 100) * C;

  const device      = data?.deviceInfo  || {};
  const bPerms      = data?.browserPerms || {};
  const permCounts  = data?.permCounts   || {};

  // Real-granted permissions warning
  const realGranted = Object.entries(bPerms)
    .filter(([, v]) => v === 'granted')
    .map(([k]) => k);

  return (
    <div className="max-w-5xl mx-auto px-6 py-7" style={{ fontFamily:"'Syne',sans-serif" }}>

      {/* ── Header ── */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <div className="flex items-center gap-2.5 mb-1 flex-wrap">
            <h1 className="text-xl font-extrabold">Privacy Dashboard</h1>

            {data?.saved && (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold
                tracking-widest border bg-emerald-400/10 text-emerald-400 border-emerald-400/20">
                ✓ SAVED TO DB
              </span>
            )}
            {data?.isRealScan && (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold
                tracking-widest border bg-violet-400/10 text-violet-400 border-violet-400/20">
                ⚡ REAL SCAN
              </span>
            )}
            {realGranted.length > 0 && (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold
                tracking-widest border bg-red-400/10 text-red-400 border-red-400/20">
                🔴 {realGranted.length} PERMISSION{realGranted.length>1?'S':''} LIVE
              </span>
            )}
          </div>
          <p className="font-mono text-xs text-white/25">
            {data?.scannedAt ? new Date(data.scannedAt).toLocaleString() : '—'}
            {data?.scanId && (
              <span className="ml-3 text-white/15">ID: {String(data.scanId).slice(-8)}</span>
            )}
          </p>
        </div>

        <div className="flex gap-2">
          <button onClick={onDemoScan}
            className="px-4 py-2 border border-white/8 rounded-lg text-xs font-semibold
              text-white/35 hover:text-white hover:border-white/20 transition-all">
            Demo
          </button>
          <button onClick={onRescan}
            className="px-5 py-2 rounded-lg text-sm font-bold text-[#0a0b0f]
              hover:-translate-y-0.5 transition-all"
            style={{ background:'#00d4aa' }}>
            🔍 Re-Scan
          </button>
        </div>
      </div>

      {/* ── Score ring + AI Coach ── */}
      <div className="grid gap-5 mb-5" style={{ gridTemplateColumns:'240px 1fr' }}>

        {/* Score ring */}
        <div className="bg-[#13151d] border border-white/5 rounded-2xl p-6
          flex flex-col items-center justify-center">
          <div className="relative w-36 h-36 mb-4">
            <svg viewBox="0 0 140 140" className="w-36 h-36 -rotate-90">
              <circle cx="70" cy="70" r={R} fill="none" stroke="#1a1e28" strokeWidth="10"/>
              <circle cx="70" cy="70" r={R} fill="none" strokeWidth="10" strokeLinecap="round"
                stroke={color} strokeDasharray={C} strokeDashoffset={offset}
                style={{ transition:'stroke-dashoffset 1.4s cubic-bezier(0.4,0,0.2,1)' }}/>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[40px] font-extrabold font-mono leading-none"
                style={{ color }}>{count}</span>
              <span className="font-mono text-xs text-white/25">/ 100</span>
            </div>
          </div>

          <p className="font-mono text-[10px] text-white/25 mb-2">EXPOSURE SCORE</p>
          <span className={`px-3 py-1 rounded-full text-[11px] font-mono font-bold
            tracking-widest border ${riskClass(data?.riskLevel)}`}>
            {riskWord(score)}
          </span>
          <p className="font-mono text-[10px] text-white/20 mt-3 text-center">
            {data?.apps?.length || 0} apps · {data?.isRealScan ? 'Real scan' : 'Demo scan'}
          </p>
        </div>

        {/* AI Coach */}
        <div className="bg-[#13151d] border border-white/5 rounded-2xl p-5">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-base"
              style={{ background:'rgba(124,111,255,0.2)' }}>🤖</div>
            <div>
              <p className="text-sm font-bold">AI Privacy Coach</p>
              <p className="font-mono text-[10px] text-white/25">
                {data?.isRealScan ? 'Based on your real device permissions' : 'Demo recommendations'}
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-2">
            {(data?.coachMessages || []).map((m, i) => (
              <div key={i} className="px-4 py-2.5 rounded-xl text-[12px] leading-relaxed"
                style={{ background:'rgba(124,111,255,0.06)',
                  border:'1px solid rgba(124,111,255,0.15)', color:'#c4bfff' }}>
                {m}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Breakdown cards with app counts ── */}
      <div className="grid grid-cols-4 gap-3.5 mb-5">
        {BREAKDOWN.map(b => {
          const val   = data?.breakdown?.[b.key] ?? 0;
          const pct   = Math.round((val / b.max) * 100);
          const count = permCounts[b.perm] || 0;
          const isReal = bPerms[b.perm === 'mic' ? 'microphone' : b.perm === 'location' ? 'geolocation' : b.perm] === 'granted';

          return (
            <div key={b.key} className="bg-[#13151d] border rounded-xl p-4 transition-all"
              style={{ borderColor: isReal ? `${b.color}30` : 'rgba(255,255,255,0.05)' }}>
              <div className="flex justify-between items-start mb-3">
                <span className="text-xl">{b.icon}</span>
                <div className="text-right">
                  <span className="font-mono text-lg font-bold block leading-none"
                    style={{ color: b.color }}>{val}/{b.max}</span>
                  {isReal && (
                    <span className="font-mono text-[9px]" style={{ color: b.color }}>LIVE</span>
                  )}
                </div>
              </div>

              <p className="font-mono text-[9px] text-white/25 mb-2 tracking-widest">
                {b.label.toUpperCase()} RISK
              </p>

              <div className="h-1.5 rounded-full overflow-hidden bg-white/5 mb-2">
                <div className="h-full rounded-full transition-all duration-1000"
                  style={{ width:`${pct}%`, background:b.color }} />
              </div>

              <p className="font-mono text-[9px] text-white/20">
                {count} app{count !== 1 ? 's' : ''} · {pct}% of max
              </p>
            </div>
          );
        })}
      </div>

      {/* ── Real browser permissions (if real scan) ── */}
      {Object.keys(bPerms).length > 0 && (
        <div className="bg-[#13151d] border border-white/5 rounded-2xl p-5 mb-5">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-base">🔐</span>
            <p className="text-sm font-bold">Real Browser Permission States</p>
            <span className="ml-auto font-mono text-[10px] text-[#7c6fff] bg-[#7c6fff]/10
              px-2 py-0.5 rounded-full border border-[#7c6fff]/20 tracking-widest">
              LIVE FROM PERMISSIONS API
            </span>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {[
              { key:'camera',      icon:'📷', label:'Camera' },
              { key:'microphone',  icon:'🎙️', label:'Microphone' },
              { key:'geolocation', icon:'📍', label:'Geolocation' },
            ].map(p => {
              const state = bPerms[p.key] || 'unknown';
              const c     = permStateColor(state);
              return (
                <div key={p.key}
                  className="flex items-center justify-between bg-[#0e1018] rounded-xl px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <span className="text-lg">{p.icon}</span>
                    <span className="text-sm font-semibold">{p.label}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full" style={{ background:c }} />
                    <span className="font-mono text-[11px] font-bold" style={{ color:c }}>
                      {permStateLabel(state)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="font-mono text-[9px] text-white/15 text-center mt-3">
            These are your actual browser permission states — read directly from the Permissions API
          </p>
        </div>
      )}

      {/* ── Device fingerprint ── */}
      {Object.keys(device).length > 0 && (
        <div className="bg-[#13151d] border border-white/5 rounded-2xl p-5 mb-5">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-base">💻</span>
            <p className="text-sm font-bold">Device Fingerprint</p>
            <span className="ml-auto font-mono text-[10px] text-[#00d4aa] bg-[#00d4aa]/10
              px-2 py-0.5 rounded-full border border-[#00d4aa]/20">LIVE</span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[
              ['OS',       device.os],
              ['Browser',  device.browser],
              ['Screen',   device.screenRes],
              ['Timezone', device.timezone],
              ['Language', device.language],
              ['Cores',    device.hardwareConcurrency ? `${device.hardwareConcurrency} cores` : null],
              ['Memory',   device.deviceMemory || null],
              ['DNT',      device.doNotTrack === '1' ? 'Enabled ✓' : 'Disabled'],
            ].filter(([, v]) => v).map(([k, v]) => (
              <div key={k} className="bg-[#0e1018] rounded-lg px-3 py-2">
                <p className="font-mono text-[8px] text-white/20 mb-0.5 tracking-widest uppercase">{k}</p>
                <p className="font-mono text-[11px] text-white/65 truncate">{v}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Quick nav ── */}
      <div className="flex gap-3 justify-center">
        {[
          ['View Risky Apps →', 'apps'],
          ['Open Simulator →',  'simulator'],
          ['Scan History →',    'history'],
        ].map(([label, page]) => (
          <button key={page} onClick={() => navigate(page)}
            className="px-5 py-2.5 border border-white/8 rounded-xl text-sm text-white/35
              hover:text-white hover:border-white/20 transition-all font-semibold">
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
