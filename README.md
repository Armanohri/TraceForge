# 🔍 TraceForge — Digital Privacy Scanner

> A hackathon-ready full-stack web app that analyzes app permissions and shows how exposed your digital life really is.

---

## 🚀 Quick Start (Local Dev)

### Prerequisites
- Node.js v18+
- MongoDB running locally (or a free [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) cluster)

### 1. Clone & Install

```bash
# Install root concurrently tool
npm install

# Install all dependencies (server + client)
npm run install:all
```

### 2. Configure Environment

```bash
cd server
cp .env.example .env
# Edit .env with your MongoDB URI if needed
```

### 3. Run (Both Client + Server)

```bash
# From the root folder:
npm run dev
```

This starts:
- 🖥️ **Backend** → `http://localhost:5000`
- 🌐 **Frontend** → `http://localhost:3000`

---

## 📁 Project Structure

```
traceforge/
├── package.json              ← root scripts (concurrently)
│
├── server/                   ← Node.js + Express backend
│   ├── index.js              ← entry point, DB connection
│   ├── package.json
│   ├── .env.example
│   ├── models/
│   │   ├── App.js            ← Mongoose schema: single app + permissions
│   │   └── UserScan.js       ← Mongoose schema: full scan result
│   ├── routes/
│   │   └── scanRoutes.js     ← API route definitions
│   └── controllers/
│       └── scanController.js ← scoring logic + AI coach
│
└── client/                   ← React 18 + Tailwind CSS frontend
    ├── package.json
    ├── tailwind.config.js
    ├── public/
    │   └── index.html
    └── src/
        ├── App.jsx            ← root component, routing state
        ├── index.js
        ├── index.css
        ├── components/
        │   ├── NavBar.jsx
        │   └── LoadingScreen.jsx
        └── pages/
            ├── Landing.jsx    ← hero page
            ├── Dashboard.jsx  ← score ring + breakdown + coach
            ├── RiskyApps.jsx  ← app list with permission chips
            └── Simulator.jsx  ← live what-if toggle simulator
```

---

## 🌐 API Endpoints

### `GET /api/demo`
Returns a pre-loaded demo scan with 5 apps (Instagram, Maps, Flashlight, TikTok, WhatsApp).

**Response:**
```json
{
  "totalExposureScore": 100,
  "riskLevel": "high",
  "breakdown": {
    "cameraRisk": 30,
    "locationRisk": 25,
    "micRisk": 20,
    "contactsRisk": 25
  },
  "apps": [ ... ],
  "coachMessages": [ "3 apps are tracking your location...", ... ]
}
```

---

### `POST /api/scan`
Submit a custom list of apps to analyze.

**Request Body:**
```json
{
  "apps": [
    {
      "name": "My App",
      "icon": "📱",
      "permissions": ["camera", "location"],
      "reason": "Optional explanation"
    }
  ]
}
```

**Response:** Same shape as `/api/demo`.

---

### `GET /api/history`
Returns the last 10 scan results stored in MongoDB.

---

## ⚙️ Scoring Logic

| Permission | Weight |
|------------|--------|
| Camera     | 30 pts |
| Location   | 25 pts |
| Microphone | 20 pts |
| Contacts   | 25 pts |
| **Total**  | **100 pts** |

Each permission type contributes its full weight if **any** app holds it.

**Risk Levels:**
- 🟢 **Low** — score 0–34
- 🟡 **Medium** — score 35–64
- 🔴 **High** — score 65–100

---

## 🤖 AI Privacy Coach (Rule-Based)

The coach generates contextual messages based on your scan:

- Flags high-risk apps by name
- Warns when multiple apps share the same sensitive permission
- Calculates point savings per permission revocation
- Praises low-exposure profiles

---

## 🎨 Features

| Feature | Description |
|---------|-------------|
| **Exposure Score** | 0–100 animated ring gauge |
| **Risk Breakdown** | Per-category cards (camera / location / mic / contacts) |
| **Risky Apps** | List with color-coded permission chips and risk badges |
| **AI Coach** | Rule-based privacy recommendations |
| **Simulator** | Toggle permissions live → score updates instantly |
| **Demo Mode** | One-click pre-loaded scan, no setup needed |
| **Reduce Risk** | Auto-disables non-essential high-risk permissions |
| **Scan History** | MongoDB-persisted scan results via `/api/history` |

---

## 🧪 Testing the API (curl)

```bash
# Demo mode
curl http://localhost:5000/api/demo

# Custom scan
curl -X POST http://localhost:5000/api/scan \
  -H "Content-Type: application/json" \
  -d '{
    "apps": [
      { "name": "TestApp", "permissions": ["camera", "mic"] }
    ]
  }'

# History
curl http://localhost:5000/api/history
```

---

## 📦 Tech Stack

- **Frontend:** React 18, Tailwind CSS, Axios
- **Backend:** Node.js, Express 4
- **Database:** MongoDB + Mongoose
- **Fonts:** Syne (display), Space Mono (code/data)
- **Dev tools:** nodemon, concurrently

---

## 🏆 Hackathon Tips

- Run `npm run dev` and demo with the **Run Demo Scan** button on the landing page
- The simulator works **100% offline** — no backend needed for the toggle UI
- MongoDB is optional — the API falls back gracefully if no DB is connected
- All scoring logic lives in `server/controllers/scanController.js` — easy to extend

---

*Built with ❤️ for hackathons. Fork it, ship it, win it.*
