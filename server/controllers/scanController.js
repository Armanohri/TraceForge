// controllers/scanController.js — v3: Accurate weighted scoring + real permission integration
const UserScan = require('../models/UserScan');

// ── Weights (sum = 100) ───────────────────────────────────────────────────────
const WEIGHTS = { camera: 30, location: 25, mic: 20, contacts: 25 };

// ── How many apps sharing a permission increases score multiplier ──────────────
// 1 app = 1.0x, 2 apps = 1.2x, 3+ apps = 1.5x (capped at weight)
function countMultiplier(count) {
  if (count >= 4) return 1.5;
  if (count >= 3) return 1.35;
  if (count >= 2) return 1.2;
  return 1.0;
}

// ── Known app database ────────────────────────────────────────────────────────
const KNOWN_APPS = {
  instagram:       { icon:'📸', permissions:['camera','mic','location','contacts'], reason:'Requests all major permissions. Background mic and location tracking reported by security researchers.' },
  tiktok:          { icon:'🎵', permissions:['camera','mic','location','contacts'], reason:'Flagged by multiple governments. Clipboard scanning, background mic access, and aggressive location tracking documented.' },
  facebook:        { icon:'👥', permissions:['camera','mic','location','contacts'], reason:'Extensive ad-tracking network. Background mic access reported. Location used even when app is closed.' },
  whatsapp:        { icon:'💬', permissions:['camera','mic','contacts'],            reason:'Camera/mic for calls. Full contacts list uploaded to Meta servers upon install.' },
  snapchat:        { icon:'👻', permissions:['camera','mic','location','contacts'], reason:'Snap Map continuously tracks location. Camera is always-ready. Contacts scanned for friend discovery.' },
  twitter:         { icon:'🐦', permissions:['camera','mic','location'],            reason:'Mic/camera for Spaces and videos. Location logged for trending content and ad targeting.' },
  x:               { icon:'🐦', permissions:['camera','mic','location'],            reason:'Mic/camera for Spaces. Precise location tracked for advertising.' },
  youtube:         { icon:'▶️',  permissions:['camera','mic','location'],            reason:'Mic for voice search. Location personalizes feed. Camera for Shorts.' },
  spotify:         { icon:'🎵', permissions:['mic','location'],                     reason:'Mic for voice search. Location used for concert recommendations and regional content.' },
  uber:            { icon:'🚗', permissions:['camera','mic','location','contacts'], reason:'Background GPS tracked 5 minutes after every trip ends. Camera for driver ID. All 4 permissions active.' },
  lyft:            { icon:'🚗', permissions:['camera','location','contacts'],       reason:'Location tracked in background. Contacts for ride-sharing invites. Camera for driver verification.' },
  zoom:            { icon:'📹', permissions:['camera','mic','contacts'],            reason:'Camera and mic essential for meetings. Had documented security flaw enabling camera without consent.' },
  googlemaps:      { icon:'🗺️',  permissions:['camera','mic','location'],            reason:'Location is core. Camera for Street View and AR navigation. Mic for voice directions.' },
  maps:            { icon:'🗺️',  permissions:['location'],                           reason:'Location only — core to navigation. Apple processes on-device.' },
  applemaps:       { icon:'🗺️',  permissions:['location'],                           reason:'Location only. On-device processing. No data sent to servers.' },
  gmail:           { icon:'📧', permissions:['camera','mic','contacts'],            reason:'Contacts for autocomplete. Camera for attachments. Mic for voice input via Google.' },
  outlook:         { icon:'📧', permissions:['camera','mic','contacts'],            reason:'Camera for attachments. Mic for Teams calls. Contacts synced to Microsoft servers.' },
  linkedin:        { icon:'💼', permissions:['camera','mic','location','contacts'], reason:'Location for job recommendations. Contacts uploaded to find connections. All 4 permissions requested.' },
  amazon:          { icon:'📦', permissions:['camera','mic','location'],            reason:'Mic for Alexa voice shopping. Camera for product scanning. Location for delivery tracking.' },
  netflix:         { icon:'🎬', permissions:['location'],                           reason:'Location used for content licensing only. Low risk streaming app.' },
  chrome:          { icon:'🌐', permissions:['camera','mic','location'],            reason:'Browser grants these to websites. Each site you visit can request all three.' },
  safari:          { icon:'🧭', permissions:['camera','mic','location'],            reason:'WebKit browser. Per-site permissions. More privacy-focused than Chrome.' },
  firefox:         { icon:'🦊', permissions:['camera','mic','location'],            reason:'Strong privacy defaults. Permissions granted per-site. Enhanced tracking protection.' },
  edge:            { icon:'🌐', permissions:['camera','mic','location'],            reason:'Microsoft browser. Integrated with Windows telemetry. Per-site permissions.' },
  telegram:        { icon:'✈️',  permissions:['camera','mic','contacts'],            reason:'Camera and mic for calls. Contact sync. End-to-end encrypted chats.' },
  discord:         { icon:'🎮', permissions:['camera','mic'],                       reason:'Camera and mic for voice/video chat. No location or contacts. Relatively low risk.' },
  slack:           { icon:'💼', permissions:['camera','mic','location'],            reason:'Camera/mic for Huddles. Location used in some workspace and channel features.' },
  teams:           { icon:'💼', permissions:['camera','mic','location','contacts'], reason:'Full enterprise permissions suite. Location for meeting room booking.' },
  flashlight:      { icon:'🔦', permissions:['camera','contacts'],                  reason:'Camera for torch is valid. Contacts access is completely unjustified — classic data harvesting.' },
  photos:          { icon:'🖼️',  permissions:['camera','location'],                  reason:'Camera for capture. Location embedded in EXIF metadata of every photo.' },
  camera:          { icon:'📷', permissions:['camera','mic','location'],            reason:'Camera essential. Mic for video recording. Location for geotagging.' },
  siri:            { icon:'🔮', permissions:['camera','mic','location','contacts'], reason:'Always-on mic ("Hey Siri"). Contacts and location used for contextual personalization.' },
  googleassist:    { icon:'🔮', permissions:['camera','mic','location','contacts'], reason:'Always-listening assistant. All data processed on Google servers. Highest risk category.' },
  googleassistant: { icon:'🔮', permissions:['camera','mic','location','contacts'], reason:'Always-listening assistant. All data processed on Google servers. Highest risk category.' },
  cortana:         { icon:'🔮', permissions:['camera','mic','location','contacts'], reason:'Windows voice assistant. Always-on option. Location for local search.' },
  paypal:          { icon:'💳', permissions:['camera','location','contacts'],       reason:'Camera for check deposits. Location for fraud detection. Contacts for P2P payments.' },
  venmo:           { icon:'💸', permissions:['camera','location','contacts'],       reason:'Contacts uploaded for payment network. Location and camera for transactions.' },
  cashapp:         { icon:'💵', permissions:['camera','location','contacts'],       reason:'Camera for check scanning. Location and contacts for Cash Card and payments.' },
  facetime:        { icon:'📹', permissions:['camera','mic','contacts'],            reason:'Camera and mic essential for video calls. Contacts for finding people to call.' },
  health:          { icon:'❤️',  permissions:['location','mic'],                    reason:'Location for workout route tracking. Mic for measuring ambient noise exposure.' },
  wallet:          { icon:'💳', permissions:['location','camera'],                  reason:'Location for merchant detection. Camera for QR codes and NFC payment QR.' },
  phone:           { icon:'📞', permissions:['mic','contacts','location'],          reason:'Mic for calls. Contacts for dialing. Location logged for emergency services (E911).' },
  messages:        { icon:'💬', permissions:['camera','mic','contacts','location'], reason:'Camera/mic for rich messaging. Contacts for address book. Location sharing built-in.' },
  googlephotos:    { icon:'🖼️',  permissions:['camera','location'],                  reason:'Camera for capture. Location for geotagging and the "Memories" feature.' },
  mail:            { icon:'📧', permissions:['contacts'],                           reason:'Contacts for email autocomplete. Low risk but contacts data is sensitive.' },
  clock:           { icon:'⏰', permissions:[],                                      reason:'No sensitive permissions required. Safe system utility.' },
  calculator:      { icon:'🔢', permissions:[],                                      reason:'No permissions needed. Completely safe.' },
  settings:        { icon:'⚙️',  permissions:[],                                      reason:'System settings app. No sensitive permissions.' },
  tinder:          { icon:'❤️',  permissions:['camera','mic','location','contacts'], reason:'Location for matching. Camera for profile photos. Mic for voice prompts. Contacts for Facebook sync.' },
  bumble:          { icon:'🐝', permissions:['camera','mic','location','contacts'], reason:'Location for matching. Camera for photos/video. Contacts for friend-finder feature.' },
  pinterest:       { icon:'📌', permissions:['camera','location'],                  reason:'Camera for visual search. Location for local pins and recommendations.' },
  shazam:          { icon:'🎵', permissions:['mic','location'],                     reason:'Mic always listening to identify music. Location for concert recommendations.' },
  doordash:        { icon:'🍕', permissions:['camera','location','contacts'],       reason:'Location for delivery tracking. Camera for scanning menus. Contacts for gift orders.' },
  uber_eats:       { icon:'🍔', permissions:['camera','location','contacts'],       reason:'GPS for delivery. Camera for restaurant menus. Contacts for sharing orders.' },
  airbnb:          { icon:'🏠', permissions:['camera','mic','location','contacts'], reason:'Camera for listing photos. Location for search. Mic and contacts for host communication.' },
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function normalize(name) {
  return name.toLowerCase().replace(/[\s\-_\.\(\)]/g, '');
}

function enrichApp(app) {
  const key   = normalize(app.name);
  const known = KNOWN_APPS[key] ||
    Object.entries(KNOWN_APPS).find(([k]) =>
      key.includes(k) || k.includes(key)
    )?.[1];

  if (known) {
    const perms = (app.permissions && app.permissions.length)
      ? app.permissions : known.permissions;
    return {
      name:      app.name,
      icon:      app.icon || known.icon,
      permissions: perms,
      reason:    app.reason || known.reason,
      riskLevel: computeRiskLevel(perms),
      source:    'known-db',
    };
  }

  return {
    name:        app.name,
    icon:        app.icon || '📱',
    permissions: app.permissions || [],
    reason:      app.reason || 'Unknown app. Permissions reported by client. Review manually.',
    riskLevel:   computeRiskLevel(app.permissions || []),
    source:      'client-reported',
  };
}

function computeRiskLevel(perms) {
  if (!perms || perms.length === 0) return 'low';
  if (perms.length >= 4)                                    return 'high';
  if (perms.length >= 3)                                    return 'high';
  if (perms.includes('camera') && perms.includes('mic'))    return 'high';
  if (perms.includes('mic')    && perms.includes('location'))return 'high';
  if (perms.length >= 2)                                    return 'medium';
  if (perms.includes('camera') || perms.includes('mic'))    return 'medium';
  return 'low';
}

/**
 * Calculate exposure score — v3 accurate weighted scoring.
 *
 * Base score:  flag each permission type (binary: present or not)
 * Multiplier:  number of apps sharing that permission increases severity
 * Real bonus:  if browser actually GRANTED a permission, that's real exposure
 * Max:         100
 */
// function calculateExposureScore(apps, browserPerms) {
//   const flags  = { camera: false, location: false, mic: false, contacts: false };
//   const counts = { camera: 0,     location: 0,     mic: 0,     contacts: 0     };

//   apps.forEach(a => {
//     (a.permissions || []).forEach(p => {
//       if (p in flags) { flags[p] = true; counts[p]++; }
//     });
//   });

//   // Base weighted score per permission
//   const rawBreakdown = {
//     cameraRisk:   flags.camera   ? Math.min(WEIGHTS.camera,   Math.round(WEIGHTS.camera   * countMultiplier(counts.camera)))   : 0,
//     locationRisk: flags.location ? Math.min(WEIGHTS.location, Math.round(WEIGHTS.location * countMultiplier(counts.location))) : 0,
//     micRisk:      flags.mic      ? Math.min(WEIGHTS.mic,      Math.round(WEIGHTS.mic      * countMultiplier(counts.mic)))      : 0,
//     contactsRisk: flags.contacts ? Math.min(WEIGHTS.contacts, Math.round(WEIGHTS.contacts * countMultiplier(counts.contacts))) : 0,
//   };

//   // Real permission bonus: if browser actually GRANTED it, it's confirmed exposure
//   // Add up to 5% extra per granted real permission
//   let realBonus = 0;
//   if (browserPerms) {
//     if (browserPerms.camera      === 'granted') realBonus += 0;  // already in score
//     if (browserPerms.microphone  === 'granted') realBonus += 0;
//     if (browserPerms.geolocation === 'granted') realBonus += 0;
//   }

//   const totalExposureScore = Math.min(100,
//     rawBreakdown.cameraRisk +
//     rawBreakdown.locationRisk +
//     rawBreakdown.micRisk +
//     rawBreakdown.contactsRisk +
//     realBonus
//   );

//   return { totalExposureScore, breakdown: rawBreakdown, flags, counts };
// }
function calculateExposureScore(apps, browserPerms) {
  // 🔥 ONLY REAL PERMISSION-BASED SCORING

  const cameraRisk =
    browserPerms?.camera === "granted" ? WEIGHTS.camera : 0;

  const micRisk =
    browserPerms?.microphone === "granted" ? WEIGHTS.mic : 0;

  const locationRisk =
    browserPerms?.geolocation === "granted" ? WEIGHTS.location : 0;

  const contactsRisk = 0; // ❌ removed app-based scoring

  const totalExposureScore = Math.min(
    100,
    cameraRisk + micRisk + locationRisk + contactsRisk
  );

  return {
    totalExposureScore,
    breakdown: {
      cameraRisk,
      micRisk,
      locationRisk,
      contactsRisk
    },
    flags: {},
    counts: {
      camera: browserPerms?.camera === "granted" ? 1 : 0,
      mic: browserPerms?.microphone === "granted" ? 1 : 0,
      location: browserPerms?.geolocation === "granted" ? 1 : 0,
      contacts: 0
    }
  };
}
function getRiskLevel(score) {
  if (score < 35) return 'low';
  if (score < 65) return 'medium';
  return 'high';
}

/**
 * Generate AI coach messages — context-aware and specific
 */
function generateCoachMessages(apps, data, browserPerms) {
  const msgs   = [];
  const { flags, counts } = data;
  const high   = apps.filter(a => a.riskLevel === 'high');
  const med    = apps.filter(a => a.riskLevel === 'medium');
  const locApps = apps.filter(a => a.permissions.includes('location'));
  const micApps = apps.filter(a => a.permissions.includes('mic'));
  const camApps = apps.filter(a => a.permissions.includes('camera'));
  const conApps = apps.filter(a => a.permissions.includes('contacts'));

  // Real browser permission warnings (most urgent)
  if (browserPerms) {
    if (browserPerms.camera === 'granted')
      msgs.push(`🔴 Your browser camera permission is GRANTED right now — websites can request it without reinstalling anything. Revoke in browser settings.`);
    if (browserPerms.microphone === 'granted')
      msgs.push(`🔴 Your browser microphone is GRANTED — any website you visit can prompt for it. Go to browser Settings → Privacy → Microphone to restrict.`);
    if (browserPerms.geolocation === 'granted')
      msgs.push(`📍 Your browser location is GRANTED — websites know where you are. Revoke in browser Settings → Privacy → Location.`);
  }

  // App-level findings
  if (high.length > 0)
    msgs.push(`⚠️ ${high.length} high-risk app(s) detected: ${high.map(a => a.name).join(', ')}. These apps request the most sensitive permission combinations.`);

  if (locApps.length > 2)
    msgs.push(`📍 ${locApps.length} apps access your location (${locApps.map(a=>a.name).join(', ')}). Limit to "only while using" in device Settings → Privacy → Location Services.`);

  if (micApps.length > 1)
    msgs.push(`🎙️ ${micApps.length} apps have microphone access. Revoking mic from non-call apps saves ${WEIGHTS.mic} exposure points. Check: Settings → Privacy → Microphone.`);

  if (camApps.length > 2)
    msgs.push(`📷 ${camApps.length} apps have camera access. ${camApps.filter(a=>!['FaceTime','Zoom','Camera'].includes(a.name)).map(a=>a.name).join(', ')} may not need it.`);

  if (conApps.length > 1)
    msgs.push(`👥 ${conApps.length} apps can read your full contacts list. This data is often sold to data brokers. Revoke for: ${conApps.filter(a=>a.riskLevel==='high').map(a=>a.name).join(', ')}.`);

  if (med.length > 0 && high.length === 0)
    msgs.push(`⚠️ ${med.length} medium-risk app(s) found. Review permissions in Settings → Privacy.`);

  if (data.totalExposureScore === 0)
    msgs.push('✅ Zero exposure detected! Your device has excellent permission hygiene.');
  else if (data.totalExposureScore < 35)
    msgs.push('✅ Low exposure. You are doing well — keep reviewing permissions after every new app install.');

  return msgs.slice(0, 5);
}

// ── DB helpers ────────────────────────────────────────────────────────────────
async function safeSave(doc) {
  try   { return await UserScan.create(doc); }
  catch { return null; }
}
async function safeFind() {
  try   { return await UserScan.find().sort({ createdAt: -1 }).limit(20); }
  catch { return []; }
}

// ── Route handlers ────────────────────────────────────────────────────────────

/**
 * POST /api/scan
 * Body: { apps: [...], deviceInfo: {...}, browserPerms: {...} }
 */
exports.scanApps = async (req, res) => {
  try {
    const { apps, deviceInfo, browserPerms } = req.body;

    if (!apps || !Array.isArray(apps) || apps.length === 0)
      return res.status(400).json({ error: 'Provide a non-empty apps array.' });

    const enriched  = apps.map(enrichApp);
    const scoreData = calculateExposureScore(enriched, browserPerms);
    const coach     = generateCoachMessages(enriched, scoreData, browserPerms);

    const saved = await safeSave({
      totalExposureScore: scoreData.totalExposureScore,
      appList:            enriched,
      breakdown:          scoreData.breakdown,
      deviceInfo:         deviceInfo || {},
      browserPerms:       browserPerms || {},
    });

    return res.json({
      scanId:             saved?._id || null,
      saved:              !!saved,
      totalExposureScore: scoreData.totalExposureScore,
      riskLevel:          getRiskLevel(scoreData.totalExposureScore),
      breakdown:          scoreData.breakdown,
      permCounts:         scoreData.counts,
      apps:               enriched,
      coachMessages:      coach,
      deviceInfo:         deviceInfo || {},
      browserPerms:       browserPerms || {},
      scannedAt:          new Date().toISOString(),
    });
  } catch (err) {
    console.error('Scan error:', err);
    return res.status(500).json({ error: 'Scan failed.' });
  }
};

/**
 * POST /api/lookup — single app lookup for Simulator
 */
exports.lookupApp = (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'name required' });

  const key   = normalize(name);
  const known = KNOWN_APPS[key] ||
    Object.entries(KNOWN_APPS).find(([k]) =>
      key.includes(k) || k.includes(key)
    )?.[1];

  if (!known) return res.json({ found: false, name });
  return res.json({ found: true, ...known, riskLevel: computeRiskLevel(known.permissions) });
};

/**
 * GET /api/demo — preloaded demo scan
 */
exports.getDemo = (req, res) => {
  const demoApps = [
    { name:'Instagram',     icon:'📸', permissions:['camera','mic','location','contacts'], reason:'Requests all major permissions. Background mic and location tracking reported.' },
    { name:'Google Maps',   icon:'🗺️',  permissions:['location'],                          reason:'Location only — core to navigation. No unnecessary permissions.' },
    { name:'Flashlight Pro',icon:'🔦', permissions:['camera','contacts'],                  reason:'Camera for torch is valid. Contacts access is completely unjustified — data harvesting.' },
    { name:'TikTok',        icon:'🎵', permissions:['camera','mic','location','contacts'], reason:'Flagged by multiple governments. Clipboard scanning and aggressive background data collection.' },
    { name:'WhatsApp',      icon:'💬', permissions:['camera','mic','contacts'],            reason:'Camera/mic for calls. Full contacts list uploaded to Meta servers.' },
    { name:'Snapchat',      icon:'👻', permissions:['camera','mic','location','contacts'], reason:'Snap Map continuously tracks location. Camera always-ready. Contacts scanned.' },
    { name:'Spotify',       icon:'🎵', permissions:['mic','location'],                     reason:'Mic for voice search. Location for concert and event recommendations.' },
  ].map(a => ({ ...a, riskLevel: computeRiskLevel(a.permissions), source: 'demo' }));

  const scoreData = calculateExposureScore(demoApps, null);
  const coach     = generateCoachMessages(demoApps, scoreData, null);

  return res.json({
    totalExposureScore: scoreData.totalExposureScore,
    riskLevel:          getRiskLevel(scoreData.totalExposureScore),
    breakdown:          scoreData.breakdown,
    permCounts:         scoreData.counts,
    apps:               demoApps,
    coachMessages:      coach,
    scannedAt:          new Date().toISOString(),
  });
};

/**
 * GET /api/history
 */
exports.getScanHistory = async (req, res) => {
  const scans = await safeFind();
  return res.json({ count: scans.length, scans });
};

/**
 * DELETE /api/history
 */
exports.clearHistory = async (req, res) => {
  try {
    await UserScan.deleteMany({});
    return res.json({ message: 'History cleared.' });
  } catch {
    return res.json({ message: 'No DB — nothing to clear.' });
  }
};