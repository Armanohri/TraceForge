// pages/History.jsx — MongoDB scan history viewer
import { useEffect, useState } from 'react';

const scoreColor = s => s<35?'#00d4aa':s<65?'#ffb347':'#ff4d6d';
const riskLabel  = s => s<35?'LOW':s<65?'MEDIUM':'HIGH';

export default function History({ api }) {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [expanded, setExpanded] = useState(null);

  const load = async () => {
    setLoading(true); setError('');
    try {
      const res  = await fetch(`${api}/history`);
      const json = await res.json();
      setData(json);
    } catch {
      setError('Could not reach the backend. Is the server running on port 5000?');
    }
    setLoading(false);
  };

  const clearAll = async () => {
    if (!window.confirm('Clear all scan history from MongoDB?')) return;
    await fetch(`${api}/history`, { method:'DELETE' });
    load();
  };

  useEffect(() => { load(); }, []);

  return (
    <div className="max-w-4xl mx-auto px-6 py-7" style={{ fontFamily:"'Syne',sans-serif" }}>

      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h2 className="text-xl font-extrabold mb-1">Scan History</h2>
          <p className="font-mono text-xs text-white/25">
            All scans persisted in MongoDB
            {data && <span className="ml-2 text-[#00d4aa]">· {data.count} record{data.count!==1?'s':''}</span>}
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={load}
            className="px-4 py-2 border border-white/10 rounded-lg text-xs font-semibold
              text-white/40 hover:text-white hover:border-white/25 transition-all">
            ↻ Refresh
          </button>
          {data?.count > 0 && (
            <button onClick={clearAll}
              className="px-4 py-2 border border-red-400/20 rounded-lg text-xs font-semibold
                text-red-400/60 hover:text-red-400 hover:border-red-400/40 transition-all">
              🗑 Clear All
            </button>
          )}
        </div>
      </div>

      {/* DB status pill */}
      <div className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl mb-5
        font-mono text-[11px] border
        ${error
          ? 'bg-red-400/8 border-red-400/20 text-red-400'
          : 'bg-emerald-400/8 border-emerald-400/20 text-emerald-400'}`}>
        <span className={`w-1.5 h-1.5 rounded-full ${error?'bg-red-400':'bg-emerald-400 animate-pulse'}`} />
        {error ? 'MongoDB: OFFLINE' : 'MongoDB: CONNECTED'}
      </div>

      {loading && (
        <div className="flex items-center gap-3 text-white/30 font-mono text-sm">
          <div className="w-4 h-4 border border-white/20 border-t-[#00d4aa] rounded-full animate-spin" />
          Loading from MongoDB…
        </div>
      )}

      {error && (
        <div className="bg-red-400/8 border border-red-400/20 rounded-xl p-5">
          <p className="text-red-400 font-mono text-sm mb-1">⚠ Backend unreachable</p>
          <p className="text-white/40 font-mono text-xs">{error}</p>
          <p className="text-white/30 font-mono text-xs mt-2">
            Make sure the server is running: <span className="text-white/50">cd server && npm run dev</span>
          </p>
        </div>
      )}

      {!loading && !error && data?.count === 0 && (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <span className="text-4xl">📭</span>
          <p className="font-mono text-white/30 text-sm">No scans saved yet.</p>
          <p className="font-mono text-white/15 text-xs">Run a scan and it will appear here.</p>
        </div>
      )}

      {/* Scan records */}
      {!loading && data?.scans?.map((scan, i) => {
        const c    = scoreColor(scan.totalExposureScore);
        const open = expanded === scan._id;
        return (
          <div key={scan._id}
            className="bg-[#13151d] border border-white/5 hover:border-white/10 rounded-xl
              mb-3 overflow-hidden transition-colors">

            {/* Summary row */}
            <button className="w-full text-left px-5 py-4 flex items-center gap-4"
              onClick={() => setExpanded(open ? null : scan._id)}>

              {/* Score */}
              <div className="w-12 h-12 rounded-xl flex items-center justify-center
                font-mono font-extrabold text-lg flex-shrink-0"
                style={{ background:`${c}15`, color:c }}>
                {scan.totalExposureScore}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-bold text-sm">
                    Scan #{String(scan._id).slice(-6)}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold
                    tracking-widest border
                    ${scan.totalExposureScore<35?'bg-emerald-400/10 text-emerald-400 border-emerald-400/20':
                      scan.totalExposureScore<65?'bg-amber-400/10 text-amber-400 border-amber-400/20':
                                                  'bg-red-400/10 text-red-400 border-red-400/20'}`}>
                    {riskLabel(scan.totalExposureScore)} RISK
                  </span>
                </div>
                <p className="font-mono text-[11px] text-white/25">
                  {scan.appList?.length || 0} apps · {new Date(scan.createdAt).toLocaleString()}
                  {scan.deviceInfo?.os && <span className="ml-2">· {scan.deviceInfo.os}</span>}
                  {scan.deviceInfo?.browser && <span> / {scan.deviceInfo.browser}</span>}
                </p>
              </div>

              {/* Breakdown mini bars */}
              <div className="hidden sm:flex gap-2 items-center">
                {[
                  { key:'cameraRisk',   color:'#ff4d6d', max:30 },
                  { key:'locationRisk', color:'#ffb347', max:25 },
                  { key:'micRisk',      color:'#a89fff', max:20 },
                  { key:'contactsRisk', color:'#00d4aa', max:25 },
                ].map(b => (
                  <div key={b.key} className="w-16">
                    <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                      <div className="h-full rounded-full"
                        style={{ width:`${((scan.breakdown?.[b.key]||0)/b.max)*100}%`, background:b.color }} />
                    </div>
                  </div>
                ))}
              </div>

              <span className="text-white/20 text-sm ml-2">{open?'▲':'▼'}</span>
            </button>

            {/* Expanded detail */}
            {open && (
              <div className="border-t border-white/5 px-5 py-4">
                <div className="grid grid-cols-2 gap-4">

                  {/* Apps list */}
                  <div>
                    <p className="font-mono text-[10px] text-white/25 tracking-widest mb-2">APPS SCANNED</p>
                    <div className="flex flex-col gap-1.5">
                      {(scan.appList||[]).map(app => (
                        <div key={app.name} className="flex items-center gap-2 bg-[#0e1018] rounded-lg px-3 py-2">
                          <span className="text-sm">{app.icon}</span>
                          <span className="text-xs font-semibold flex-1">{app.name}</span>
                          <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded
                            ${app.riskLevel==='high'?'text-red-400':app.riskLevel==='medium'?'text-amber-400':'text-emerald-400'}`}>
                            {app.riskLevel?.toUpperCase()}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Device info */}
                  <div>
                    <p className="font-mono text-[10px] text-white/25 tracking-widest mb-2">DEVICE INFO</p>
                    <div className="flex flex-col gap-1.5">
                      {Object.entries(scan.deviceInfo||{}).filter(([,v])=>v).map(([k,v]) => (
                        <div key={k} className="flex justify-between bg-[#0e1018] rounded-lg px-3 py-2">
                          <span className="font-mono text-[10px] text-white/25 capitalize">{k}</span>
                          <span className="font-mono text-[10px] text-white/60">{String(v)}</span>
                        </div>
                      ))}
                      {Object.keys(scan.deviceInfo||{}).length === 0 && (
                        <p className="font-mono text-[11px] text-white/20">No device info recorded</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
