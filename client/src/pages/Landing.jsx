// pages/Landing.jsx — v3: Real-time permission detection with live prompting
import { useEffect, useState } from 'react';
import { checkBrowserPermissions, collectDeviceInfo } from '../utils/deviceScan';

export default function Landing({ onRealScan, onDemoScan, onSim }) {
  const [perms,    setPerms]    = useState(null);
  const [device,   setDevice]   = useState(null);
  const [scanning, setScanning] = useState(false);

  // On mount — immediately read device info and live permission states
  useEffect(() => {
    const info = collectDeviceInfo();
    setDevice(info);
    // Poll permissions every 2s so the UI updates if user changes them
    const refresh = async () => {
      const p = await checkBrowserPermissions();
      setPerms(p);
    };
    refresh();
    const interval = setInterval(refresh, 2000);
    return () => clearInterval(interval);
  }, []);

  const handleRealScan = async () => {
    setScanning(true);
    await onRealScan();
    setScanning(false);
  };

  const permColor = s =>
    s === 'granted' ? '#00d4aa' :
    s === 'denied'  ? '#ff4d6d' :
    s === 'prompt'  ? '#ffb347' : '#4a4f60';

  const permLabel = s =>
    s === 'granted' ? 'GRANTED' :
    s === 'denied'  ? 'BLOCKED' :
    s === 'prompt'  ? 'NOT SET' : 'UNKNOWN';

  const permBg = s =>
    s === 'granted' ? 'rgba(0,212,170,0.08)'  :
    s === 'denied'  ? 'rgba(255,77,109,0.08)' :
    s === 'prompt'  ? 'rgba(255,179,71,0.08)' : 'rgba(255,255,255,0.03)';

  const permBorder = s =>
    s === 'granted' ? 'rgba(0,212,170,0.2)'  :
    s === 'denied'  ? 'rgba(255,77,109,0.2)' :
    s === 'prompt'  ? 'rgba(255,179,71,0.2)' : 'rgba(255,255,255,0.06)';

  // Overall risk from real permissions
  const grantedCount = perms
    ? ['camera','microphone','geolocation'].filter(k => perms[k] === 'granted').length
    : 0;
  const liveRisk = grantedCount >= 2 ? 'HIGH' : grantedCount === 1 ? 'MEDIUM' : 'LOW';
  const liveRiskColor = grantedCount >= 2 ? '#ff4d6d' : grantedCount === 1 ? '#ffb347' : '#00d4aa';

  return (
    <div className="min-h-[calc(100vh-57px)] flex flex-col items-center justify-center
      text-center px-6 relative overflow-hidden">

      {/* Grid BG */}
      <div className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: 'linear-gradient(rgba(0,212,170,0.03) 1px,transparent 1px),linear-gradient(90deg,rgba(0,212,170,0.03) 1px,transparent 1px)',
          backgroundSize: '44px 44px'
        }} />

      {/* Glow orb */}
      <div className="absolute pointer-events-none rounded-full"
        style={{ width:600, height:600, top:'50%', left:'50%',
          transform:'translate(-50%,-55%)',
          background:'radial-gradient(circle,rgba(0,212,170,0.04) 0%,transparent 70%)' }} />

      {/* Live badge */}
      <div className="inline-flex items-center gap-2 px-4 py-1.5 mb-6 rounded-full
        border border-[#00d4aa]/25 bg-[#00d4aa]/5 font-mono text-[#00d4aa] text-xs relative">
        <span className="w-1.5 h-1.5 rounded-full bg-[#00d4aa] animate-pulse" />
        TraceForge v3.0 · Real-Time Privacy Scanner
      </div>

      {/* Headline */}
      <h1 className="font-extrabold leading-[1.05] tracking-tight mb-5 relative"
        style={{ fontSize:'clamp(38px,6.5vw,68px)', letterSpacing:'-2px' }}>
        How <span style={{ color:'#ff4d6d' }}>exposed</span><br />are you?
      </h1>

      <p className="font-mono text-white/35 text-sm max-w-[500px] leading-relaxed mb-8 relative">
        TraceForge reads your <strong className="text-white/60">real browser permissions</strong>,
        detects your device OS, maps installed apps, and calculates your actual digital exposure score — saved to MongoDB.
      </p>

      {/* Live Permission Panel */}
      <div className="w-full max-w-md mb-8 relative">
        <div className="bg-[#13151d] border border-white/5 rounded-2xl p-5">

          {/* Header row */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#00d4aa] animate-pulse" />
              <span className="font-mono text-[11px] text-white/40 tracking-widest uppercase">
                Live Browser Permissions
              </span>
            </div>
            {perms && (
              <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full"
                style={{ color: liveRiskColor, background: `${liveRiskColor}15`,
                  border: `1px solid ${liveRiskColor}30` }}>
                {liveRisk} RISK
              </span>
            )}
          </div>

          {/* Permission grid */}
          {!perms ? (
            <div className="flex items-center justify-center py-6 gap-2 text-white/25 font-mono text-xs">
              <div className="w-3 h-3 border border-white/20 border-t-[#00d4aa] rounded-full animate-spin" />
              Checking permissions…
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3 mb-4">
              {[
                { key:'camera',      label:'Camera',      icon:'📷' },
                { key:'microphone',  label:'Microphone',  icon:'🎙️' },
                { key:'geolocation', label:'Location',    icon:'📍' },
              ].map(p => {
                const state = perms[p.key] || 'unknown';
                return (
                  <div key={p.key} className="rounded-xl p-3 text-center transition-all"
                    style={{ background: permBg(state), border: `1px solid ${permBorder(state)}` }}>
                    <div className="text-2xl mb-2">{p.icon}</div>
                    <div className="font-mono text-[10px] font-bold mb-1"
                      style={{ color: permColor(state) }}>
                      {permLabel(state)}
                    </div>
                    <div className="font-mono text-[9px] text-white/25">{p.label}</div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Device info footer */}
          {device && (
            <div className="pt-3.5 border-t border-white/5 grid grid-cols-3 gap-2 text-center">
              {[
                ['💻', device.os],
                ['🌐', device.browser],
                ['📐', device.screenRes],
              ].map(([icon, val]) => (
                <div key={val} className="bg-[#0e1018] rounded-lg py-2 px-1">
                  <div className="text-sm mb-0.5">{icon}</div>
                  <div className="font-mono text-[9px] text-white/40 truncate">{val}</div>
                </div>
              ))}
            </div>
          )}

          {/* Warning if any granted */}
          {grantedCount > 0 && (
            <div className="mt-3 px-3 py-2 rounded-lg bg-red-400/8 border border-red-400/15">
              <p className="font-mono text-[11px] text-red-300 text-center">
                ⚠️ {grantedCount} browser permission{grantedCount > 1 ? 's are' : ' is'} currently GRANTED —
                this will affect your exposure score
              </p>
            </div>
          )}
        </div>
      </div>

      {/* CTA Buttons */}
      <div className="flex gap-3 flex-wrap justify-center relative">
        <button onClick={handleRealScan} disabled={scanning}
          className="px-8 py-3.5 rounded-xl font-bold text-[15px] text-[#0a0b0f]
            transition-all hover:-translate-y-0.5 disabled:opacity-60 disabled:cursor-wait
            flex items-center gap-2"
          style={{ background:'#00d4aa',
            boxShadow: scanning ? 'none' : '0 4px 20px rgba(0,212,170,0.25)' }}>
          {scanning ? (
            <>
              <span className="w-4 h-4 border-2 border-[#0a0b0f]/30 border-t-[#0a0b0f]
                rounded-full animate-spin" />
              Scanning…
            </>
          ) : '🔍 Scan My Device'}
        </button>

        <button onClick={onDemoScan}
          className="px-8 py-3.5 rounded-xl font-semibold text-[15px] text-white/50
            border border-white/10 hover:text-white hover:border-white/25 transition-all">
          Run Demo Scan
        </button>

        <button onClick={onSim}
          className="px-8 py-3.5 rounded-xl font-semibold text-[15px] text-white/25
            border border-white/5 hover:text-white/50 hover:border-white/15 transition-all">
          Try Simulator
        </button>
      </div>

      {/* Stats row */}
      <div className="flex gap-12 mt-12 relative">
        {[
          ['40+', 'apps in knowledge DB'],
          ['4',   'risk categories'],
          ['100', 'max exposure score'],
        ].map(([n, l]) => (
          <div key={l} className="text-center">
            <div className="text-3xl font-extrabold font-mono" style={{ color:'#00d4aa' }}>{n}</div>
            <div className="font-mono text-[10px] text-white/20 mt-1">{l}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
