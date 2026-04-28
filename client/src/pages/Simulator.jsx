// pages/Simulator.jsx — v2 with live backend lookup + custom app adding
import { useState, useCallback } from 'react';

const WEIGHTS = { camera:30, location:25, mic:20, contacts:25 };
const PERM_META = [
  { key:'camera',   icon:'📷', label:'Camera' },
  { key:'location', icon:'📍', label:'Location' },
  { key:'mic',      icon:'🎙️', label:'Microphone' },
  { key:'contacts', icon:'👥', label:'Contacts' },
];

const DEFAULT_APPS = [
  { name:'Instagram',     icon:'📸', permissions:['camera','mic','location','contacts'] },
  { name:'Google Maps',   icon:'🗺️',  permissions:['location'] },
  { name:'Flashlight Pro',icon:'🔦', permissions:['camera','contacts'] },
  { name:'TikTok',        icon:'🎵', permissions:['camera','mic','location'] },
  { name:'WhatsApp',      icon:'💬', permissions:['camera','mic','contacts'] },
];

function initPerms(apps) {
  const map = {};
  apps.forEach(app => {
    map[app.name] = {};
    ['camera','location','mic','contacts'].forEach(p => {
     map[app.name][p] = false;
    });
  });
  return map;
}

function calcScore(apps, perms) {
  const flags = { camera:false, location:false, mic:false, contacts:false };
  apps.forEach(app => {
    ['camera','location','mic','contacts'].forEach(p => {
      if (perms[app.name]?.[p]) flags[p] = true;
    });
  });
  return Object.entries(flags).reduce((s,[p,on]) => s + (on ? WEIGHTS[p] : 0), 0);
}

const scoreColor = s => s<35?'#00d4aa':s<65?'#ffb347':'#ff4d6d';
const meterColor = s => s<35?'bg-emerald-400':s<65?'bg-amber-400':'bg-red-400';
const riskWord   = s => s<35?'LOW':s<65?'MEDIUM':'HIGH';

export default function Simulator() {
  const [apps,  setApps]  = useState(DEFAULT_APPS);
  const [perms, setPerms] = useState(() => initPerms(DEFAULT_APPS));
  const [newApp, setNewApp] = useState('');
  const [looking, setLooking] = useState(false);
  const [lookMsg, setLookMsg] = useState('');

  const score = calcScore(apps, perms);
  const color = scoreColor(score);

  const togglePerm = (appName, perm) => {
    setPerms(prev => ({
      ...prev,
      [appName]: { ...prev[appName], [perm]: !prev[appName][perm] }
    }));
  };

  const reduceRisk = () => {
    setPerms(prev => {
      const next = { ...prev };
      apps.forEach(app => {
        // Disable non-essential perms on high-risk apps
        if (['Instagram','TikTok','Flashlight Pro'].includes(app.name)) {
          next[app.name] = { ...next[app.name], location:false, mic:false };
        }
      });
      return next;
    });
  };

  const resetAll = () => {
    setApps(DEFAULT_APPS);
    setPerms(initPerms(DEFAULT_APPS));
  };

  // Live lookup from backend
  const addApp = useCallback(async () => {
    const name = newApp.trim();
    if (!name) return;
    setLooking(true);
    setLookMsg('');
    try {
      const res = await fetch('http://localhost:5000/api/lookup', {
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body: JSON.stringify({ name }),
      });
      const data = await res.json();
      const app = data.found
        ? { name, icon:data.icon, permissions:data.permissions }
        : { name, icon:'📱', permissions:[] };

      setApps(prev => [...prev.filter(a=>a.name!==name), app]);
      setPerms(prev => ({
        ...prev,
        [name]: Object.fromEntries(['camera','location','mic','contacts'].map(p =>
          [p, app.permissions.includes(p)]
        ))
      }));
      setLookMsg(data.found ? `✓ Found in database — ${data.permissions.length} permissions loaded` : '⚠ Unknown app — no permissions loaded, add manually');
    } catch {
      const app = { name, icon:'📱', permissions:[] };
      setApps(prev => [...prev.filter(a=>a.name!==name), app]);
      setPerms(prev => ({ ...prev, [name]: { camera:false,location:false,mic:false,contacts:false } }));
      setLookMsg('Backend offline — app added with no permissions');
    }
    setNewApp('');
    setLooking(false);
  }, [newApp]);

  const removeApp = (name) => {
    setApps(prev => prev.filter(a => a.name !== name));
    setPerms(prev => { const n={...prev}; delete n[name]; return n; });
  };

  return (
    <div className="max-w-3xl mx-auto px-6 py-7" style={{ fontFamily:"'Syne',sans-serif" }}>
      <h2 className="text-xl font-extrabold mb-1">What-If Simulator</h2>
      <p className="font-mono text-xs text-white/25 mb-5">
        Toggle app permissions live — score updates instantly. Add any app to look it up.
      </p>

      {/* Add App */}
      <div className="bg-[#13151d] border border-white/5 rounded-xl p-4 mb-5">
        <p className="text-xs font-bold mb-3 text-white/50">ADD APP TO SIMULATE</p>
        <div className="flex gap-2">
          <input value={newApp}
            onChange={e => setNewApp(e.target.value)}
            onKeyDown={e => e.key==='Enter' && addApp()}
            placeholder="App name (e.g. Zoom, Snapchat, LinkedIn)…"
            className="flex-1 bg-[#0e1018] border border-white/8 rounded-lg px-4 py-2.5
              text-sm font-mono text-white/80 placeholder-white/20 outline-none
              focus:border-[#00d4aa]/40 transition-colors" />
          <button onClick={addApp} disabled={looking || !newApp.trim()}
            className="px-5 py-2.5 rounded-lg text-sm font-bold text-[#0a0b0f] transition-all
              disabled:opacity-40 disabled:cursor-not-allowed hover:-translate-y-0.5"
            style={{ background:'#00d4aa' }}>
            {looking ? '…' : 'Add'}
          </button>
        </div>
        {lookMsg && <p className="font-mono text-[11px] mt-2.5"
          style={{ color: lookMsg.startsWith('✓') ? '#00d4aa' : '#ffb347' }}>{lookMsg}</p>}
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 220px', gap:20 }}>

        {/* App list */}
        <div>
          {apps.map(app => (
            <div key={app.name}
              className="bg-[#13151d] border border-white/5 rounded-xl p-4 mb-3">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2 font-bold text-sm">
                  <span>{app.icon}</span> {app.name}
                </div>
                <button onClick={() => removeApp(app.name)}
                  className="text-white/20 hover:text-red-400 text-xs font-mono transition-colors">
                  ✕
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {PERM_META.map(p => (
                  <div key={p.key} className="flex items-center justify-between
                    bg-[#0e1018] rounded-lg px-3 py-2">
                    <span className="font-mono text-[11px] text-white/40 flex items-center gap-1.5">
                      {p.icon} {p.label}
                    </span>
                    <button
                      onClick={() => togglePerm(app.name, p.key)}
                      className={`w-9 h-5 rounded-full border relative transition-all flex-shrink-0
                        ${perms[app.name]?.[p.key]
                          ? 'border-[#00d4aa] bg-[#00d4aa]/15'
                          : 'border-white/15 bg-white/3'}`}>
                      <span className={`absolute top-0.5 w-3.5 h-3.5 rounded-full transition-all
                        ${perms[app.name]?.[p.key]
                          ? 'left-[18px] bg-[#00d4aa]'
                          : 'left-0.5 bg-white/25'}`} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Score panel */}
        <div className="sticky top-20">
          <div className="bg-[#13151d] border border-white/5 rounded-2xl p-5 text-center">
            <p className="font-mono text-[10px] text-white/25 tracking-widest mb-4">LIVE EXPOSURE</p>

            <div className="text-[58px] font-extrabold font-mono leading-none mb-1
              transition-colors duration-300" style={{ color }}>
              {score}
            </div>
            <p className="font-mono text-[10px] text-white/25 mb-4">
              {riskWord(score)} RISK
            </p>

            <div className="h-2 bg-white/5 rounded-full overflow-hidden mb-5">
              <div className={`h-full rounded-full transition-all duration-500 ${meterColor(score)}`}
                style={{ width:`${score}%` }} />
            </div>

            <div className="flex flex-col gap-2 mb-3">
              {WEIGHTS && Object.entries(WEIGHTS).map(([p,w]) => {
                const active = apps.some(a => perms[a.name]?.[p]);
                return (
                  <div key={p} className="flex justify-between items-center
                    bg-[#0e1018] rounded-lg px-3 py-1.5">
                    <span className="font-mono text-[10px] text-white/30 capitalize">{p}</span>
                    <span className="font-mono text-[11px] font-bold"
                      style={{ color: active ? scoreColor(score) : '#2a2d38' }}>
                      {active ? `+${w}` : `+0`}
                    </span>
                  </div>
                );
              })}
            </div>

            <button onClick={reduceRisk}
              className="w-full py-2.5 rounded-lg text-sm font-bold mb-2
                border border-[#00d4aa]/25 text-[#00d4aa] bg-[#00d4aa]/8
                hover:bg-[#00d4aa]/15 transition-all">
              ✨ Auto-Reduce Risk
            </button>
            <button onClick={resetAll}
              className="w-full py-2 text-white/20 text-xs font-mono
                hover:text-white/40 transition-colors">
              Reset to defaults
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
