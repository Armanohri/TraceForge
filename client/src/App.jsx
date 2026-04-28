// App.jsx — TraceForge v3: Real permission-driven scan
import { useState } from 'react';
import NavBar from './components/NavBar';
import LoadingScreen from './components/LoadingScreen';
import Landing from './pages/Landing';
import Dashboard from './pages/Dashboard';
import RiskyApps from './pages/RiskyApps';
import Simulator from './pages/Simulator';
import History from './pages/History';
import { collectDeviceInfo, checkBrowserPermissions, generateSystemAppList } from './utils/deviceScan';

const API = '/api';

export default function App() {
  const [page,     setPage]     = useState('landing');
  const [scanData, setScanData] = useState(null);
  const [loadStep, setLoadStep] = useState(0);

  // ── Real system scan ──────────────────────────────────────────────────────
 const runRealScan = async () => {
  setLoadStep(0);
  setPage('loading');

  try {
    // ── Step 1: Device info ─────────────────────────────
    setLoadStep(1);
    const deviceInfo = collectDeviceInfo();
    await delay(600);

    // ── Step 2: 🔥 FORCE REAL PERMISSION POPUP ──────────
    setLoadStep(2);

    try {
      // This triggers REAL browser permission UI
      await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      });
    } catch (err) {
      console.log("User denied permissions (still continuing)");
    }

    // Now read ACTUAL updated states
    const browserPerms = await checkBrowserPermissions();

    console.log("✅ Real Permissions:", browserPerms);
    await delay(600);

    // ── Step 3: Detect REAL apps/sites ──────────────────
    setLoadStep(3);
    const apps = await generateSystemAppList(deviceInfo.os, browserPerms);

    console.log("✅ Detected Apps:", apps);
    await delay(600);

    // ── Step 4: Send to backend ─────────────────────────
    setLoadStep(4);

    const res = await fetch(`${API}/scan`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        apps,
        deviceInfo,
        browserPerms
      }),
    });

    if (!res.ok) throw new Error("Backend error");

    const data = await res.json();

    // Attach frontend info
    data.browserPerms = browserPerms;
    data.isRealScan = true;

    await delay(400);

    // ── Step 5: Show dashboard ──────────────────────────
    setScanData(data);
    setPage("dashboard");

  } catch (err) {
    console.error("❌ Real scan failed:", err);

    // fallback
    runDemoScan();
  }
};
  // ── Demo scan (uses backend /demo endpoint) ───────────────────────────────
 const runDemoScan = async () => {
  setLoadStep(0);
  setPage('loading');

  try {
    setLoadStep(1); await delay(500);
    setLoadStep(2); await delay(500);
    setLoadStep(3); await delay(500);
    setLoadStep(4);

    // ❌ REMOVE BACKEND CALL
    // const res = await fetch(`${API}/demo`);

    // ✅ USE LOCAL DEMO DATA
    const data = offlineDemoData();
    data.isRealScan = false;

    await delay(350);

    setScanData(data);
    setPage('dashboard');
  } catch {
    setScanData({ ...offlineDemoData(), isRealScan: false });
    setPage('dashboard');
  }
};

  const navigate = (p) => setPage(p);

  return (
    <div className="min-h-screen bg-[#0a0b0f] text-white"
      style={{ fontFamily: "'Syne', sans-serif" }}>
      <NavBar page={page} navigate={navigate} hasScan={!!scanData} />

      {page === 'landing'   && <Landing   onRealScan={runRealScan} onDemoScan={runDemoScan} onSim={() => navigate('simulator')} />}
      {page === 'loading'   && <LoadingScreen step={loadStep} />}
      {page === 'dashboard' && <Dashboard data={scanData} onRescan={runRealScan} onDemoScan={runDemoScan} navigate={navigate} />}
      {page === 'apps'      && <RiskyApps apps={scanData?.apps || []} />}
      {page === 'simulator' && <Simulator api={API} />}
      {page === 'history'   && <History   api={API} />}
    </div>
  );
}

const delay = ms => new Promise(r => setTimeout(r, ms));

function offlineDemoData() {
  const apps = [
    { name:'Instagram',     icon:'📸', permissions:['camera','mic','location','contacts'], riskLevel:'high',   reason:'All 4 major permissions. Background mic and location tracking confirmed.' },
    { name:'TikTok',        icon:'🎵', permissions:['camera','mic','location','contacts'], riskLevel:'high',   reason:'Flagged by governments. Clipboard scanning, aggressive background collection.' },
    { name:'Google Maps',   icon:'🗺️',  permissions:['location'],                          riskLevel:'low',    reason:'Location only — core to navigation.' },
    { name:'Flashlight Pro',icon:'🔦', permissions:['camera','contacts'],                  riskLevel:'high',   reason:'Contacts access completely unjustified for a flashlight app.' },
    { name:'WhatsApp',      icon:'💬', permissions:['camera','mic','contacts'],            riskLevel:'medium', reason:'Camera/mic for calls. Full contacts uploaded to Meta servers.' },
    { name:'Snapchat',      icon:'👻', permissions:['camera','mic','location','contacts'], riskLevel:'high',   reason:'Snap Map tracks location continuously. All 4 permissions active.' },
    { name:'Spotify',       icon:'🎵', permissions:['mic','location'],                     riskLevel:'medium', reason:'Mic for voice search. Location for concert recommendations.' },
  ];
  return {
    totalExposureScore: 100,
    riskLevel: 'high',
    breakdown: { cameraRisk:30, locationRisk:25, micRisk:20, contactsRisk:25 },
    permCounts: { camera:5, location:4, mic:5, contacts:4 },
    apps,
    coachMessages: [
      '🔴 4 high-risk apps detected: Instagram, TikTok, Flashlight Pro, Snapchat.',
      '📍 4 apps access your location. Set all to "only while using" in Settings → Privacy.',
      '🎙️ 5 apps have microphone access. Revoking mic from non-call apps saves 20 pts.',
      '👥 4 apps read your contacts — often sold to data brokers. Review in Settings → Privacy.',
      '⚠️ Instagram and TikTok have ALL 4 permissions. Consider deleting or severely restricting.',
    ],
    scannedAt: new Date().toISOString(),
  };
}
