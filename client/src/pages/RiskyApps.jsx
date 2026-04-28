// pages/RiskyApps.jsx — v4: Shows detection method + real vs inferred data
const CHIP = {
  camera:   'bg-red-400/10 text-red-300 border-red-400/20',
  location: 'bg-amber-400/10 text-amber-300 border-amber-400/20',
  mic:      'bg-violet-400/10 text-violet-300 border-violet-400/20',
  contacts: 'bg-emerald-400/10 text-emerald-300 border-emerald-400/20',
};
const CHIP_LABEL = { camera:'📷 Camera', location:'📍 Location', mic:'🎙️ Mic', contacts:'👥 Contacts' };
const RISK_CLASS = {
  high:   'bg-red-400/10 text-red-400 border border-red-400/20',
  medium: 'bg-amber-400/10 text-amber-400 border border-amber-400/20',
  low:    'bg-emerald-400/10 text-emerald-400 border border-emerald-400/20',
};

// Human-readable detection method labels
const DETECTED_BY = {
  'network-traffic':   { label:'Live Network Traffic',   color:'#ff4d6d', tip:'Detected via real network requests made in your browser' },
  'current-page':      { label:'Current Page',           color:'#ff4d6d', tip:'This is the page you are currently on' },
  'browser-referrer':  { label:'Browser Referrer',       color:'#ffb347', tip:'You navigated here from this site' },
  'local-storage':     { label:'LocalStorage Data',      color:'#ffb347', tip:'This site stored data in your browser' },
  'browser-cookie':    { label:'Browser Cookie',         color:'#ffb347', tip:'This site has an active cookie in your browser' },
  'page-script':       { label:'Loaded Script',          color:'#a89fff', tip:'A script from this domain is running on this page' },
  'permissions-api':   { label:'Permissions API',        color:'#00d4aa', tip:'Detected via browser Permissions API — real state' },
  'os-default':        { label:'OS System App',          color:'#6b7080', tip:'Common system app for your operating system' },
  'os-context':        { label:'OS Context',             color:'#6b7080', tip:'Likely installed based on your OS' },
};

import { useState } from 'react';

export default function RiskyApps({ apps }) {
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  if (!apps.length) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <span className="text-4xl">📭</span>
        <p className="font-mono text-white/30 text-sm">No scan data. Run a scan first.</p>
      </div>
    );
  }

  const realApps  = apps.filter(a => a.isRealData);
  const counts    = { all: apps.length, high: 0, medium: 0, low: 0 };
  apps.forEach(a => counts[a.riskLevel]++);

  const filtered = apps
    .filter(a => filter === 'all' || a.riskLevel === filter)
    .filter(a => a.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="max-w-3xl mx-auto px-6 py-7" style={{ fontFamily:"'Syne',sans-serif" }}>

      <h2 className="text-xl font-extrabold mb-1">Risky Apps & Sites</h2>
      <p className="font-mono text-xs text-white/25 mb-2">
        Sites and apps detected in your browser environment
      </p>

      {/* Real detection summary */}
      {realApps.length > 0 && (
        <div className="bg-red-400/5 border border-red-400/15 rounded-xl px-4 py-3 mb-5
          flex items-center gap-3">
          <span className="text-xl">🔴</span>
          <div>
            <p className="text-sm font-bold text-red-300">
              {realApps.length} site{realApps.length > 1 ? 's' : ''} detected from your live browser
            </p>
            <p className="font-mono text-[11px] text-white/30">
              Detected via: network traffic, cookies, localStorage, referrer & Permissions API
            </p>
          </div>
        </div>
      )}

      {/* Filter row */}
      <div className="flex items-center gap-3 mb-5 flex-wrap">
        <div className="flex gap-1.5">
          {[
            { id:'all',    label:`All (${counts.all})` },
            { id:'high',   label:`🔴 High (${counts.high})` },
            { id:'medium', label:`🟡 Medium (${counts.medium})` },
            { id:'low',    label:`🟢 Low (${counts.low})` },
          ].map(f => (
            <button key={f.id} onClick={() => setFilter(f.id)}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold font-mono transition-all
                ${filter === f.id
                  ? 'bg-[#00d4aa]/10 text-[#00d4aa] border border-[#00d4aa]/25'
                  : 'text-white/30 bg-white/3 border border-white/5 hover:text-white/60'}`}>
              {f.label}
            </button>
          ))}
        </div>
        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search…"
          className="ml-auto bg-[#13151d] border border-white/8 rounded-lg px-3 py-1.5
            text-sm font-mono text-white/70 placeholder-white/20 outline-none
            focus:border-[#00d4aa]/40 w-32" />
      </div>

      {/* App cards */}
      {filtered.map(app => {
        const detection = DETECTED_BY[app.detectedBy] || DETECTED_BY['os-default'];
        return (
          <div key={app.name + app.detectedBy}
            className="bg-[#13151d] border border-white/5 hover:border-white/10
              rounded-xl p-5 mb-3 transition-colors">

            <div className="flex items-start gap-4">
              {/* Icon */}
              <div className="w-12 h-12 bg-white/5 rounded-xl flex items-center
                justify-center text-2xl flex-shrink-0">
                {app.icon}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <p className="text-sm font-bold">{app.name}</p>

                  {/* Detection method badge */}
                  <span className="font-mono text-[9px] font-bold px-2 py-0.5 rounded-full border"
                    style={{
                      color:       detection.color,
                      background:  `${detection.color}12`,
                      borderColor: `${detection.color}30`,
                    }}
                    title={detection.tip}>
                    {app.isRealData ? '⚡ ' : ''}{detection.label.toUpperCase()}
                  </span>

                  {app.domain && (
                    <span className="font-mono text-[9px] text-white/20">{app.domain}</span>
                  )}
                </div>

                <p className="font-mono text-[11px] text-white/30 leading-relaxed mb-3">
                  {app.reason}
                </p>

                <div className="flex flex-wrap gap-1.5">
                  {app.permissions.map(p => (
                    <span key={p} className={`px-2.5 py-0.5 rounded-full text-[10px]
                      font-mono font-bold uppercase tracking-wider border ${CHIP[p]}`}>
                      {CHIP_LABEL[p]}
                    </span>
                  ))}
                  {app.permissions.length === 0 && (
                    <span className="font-mono text-[11px] text-white/20">
                      No sensitive permissions
                    </span>
                  )}
                </div>
              </div>

              {/* Risk badge */}
              <span className={`px-3 py-1 rounded-full text-[10px] font-mono font-bold
                tracking-widest uppercase flex-shrink-0 ${RISK_CLASS[app.riskLevel]}`}>
                {app.riskLevel}
              </span>
            </div>
          </div>
        );
      })}

      {filtered.length === 0 && (
        <p className="text-center font-mono text-white/20 text-sm mt-10">
          No apps match this filter.
        </p>
      )}

      {/* Legend */}
      <div className="mt-6 bg-[#13151d] border border-white/5 rounded-xl p-4">
        <p className="font-mono text-[10px] text-white/25 mb-3 tracking-widest">
          DETECTION METHOD LEGEND
        </p>
        <div className="grid grid-cols-2 gap-2">
          {Object.entries(DETECTED_BY).map(([key, val]) => (
            <div key={key} className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                style={{ background: val.color }} />
              <div>
                <span className="font-mono text-[10px] font-bold" style={{ color: val.color }}>
                  {val.label}
                </span>
                <p className="font-mono text-[9px] text-white/20">{val.tip}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
