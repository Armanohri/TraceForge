// components/NavBar.jsx
export default function NavBar({ page, navigate, hasScan }) {
  const tabs = [
    { id: 'landing',   label: 'Home',      always: true },
    { id: 'dashboard', label: 'Dashboard', always: false },
    { id: 'apps',      label: 'Risky Apps',always: false },
    { id: 'simulator', label: 'Simulator', always: true },
    { id: 'history',   label: 'History',   always: true },
  ];

  return (
    <nav style={{ fontFamily:"'Syne',sans-serif" }}
      className="sticky top-0 z-50 flex items-center justify-between px-6 py-3
        border-b border-white/5 bg-[#0a0b0f]/96 backdrop-blur-md">

      {/* Logo */}
      <button onClick={() => navigate('landing')}
        className="flex items-center gap-2 text-[17px] font-extrabold tracking-tight">
        <span className="w-7 h-7 rounded-lg flex items-center justify-center text-sm"
          style={{ background:'linear-gradient(135deg,#00d4aa,#7c6fff)' }}>🔍</span>
        Trace<span style={{ color:'#00d4aa' }}>Forge</span>
      </button>

      {/* Tabs */}
      <div className="flex gap-1">
        {tabs.map(tab => {
          const disabled = !tab.always && !hasScan;
          const active   = page === tab.id;
          return (
            <button key={tab.id}
              onClick={() => !disabled && navigate(tab.id)}
              className={`px-4 py-1.5 rounded-lg text-[13px] font-semibold transition-all
                ${active   ? 'bg-[#00d4aa]/10 text-[#00d4aa]' :
                  disabled ? 'text-white/15 cursor-not-allowed' :
                             'text-white/40 hover:text-white hover:bg-white/5'}`}>
              {tab.label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
