# ⚡ SchedViz — CPU Scheduling Simulator

A mini project built with **React.js**, **HTML**, **CSS**, and **JavaScript**.  
MongoDB-style storage implemented via `localStorage` (no backend, no Node.js, no API needed).

---

## 📁 Project Structure

```
cpu-scheduler/
├── public/
│   └── index.html              ← HTML entry point
├── src/
│   ├── components/
│   │   ├── Header.js / .css    ← App header
│   │   ├── ControlPanel.js/.css← Algorithm picker + process editor
│   │   ├── GanttChart.js / .css← Animated Gantt timeline
│   │   ├── MetricsBar.js / .css← Performance metrics cards
│   │   ├── ResultsTable.js/.css← Per-process result breakdown
│   │   ├── ReadyQueue.js / .css← Ready queue + CPU trace
│   │   ├── DBPanel.js / .css   ← MongoDB-style CRUD UI
│   │   └── Toast.js / .css     ← Notifications
│   ├── algorithms.js           ← All 6 scheduling algorithms (pure JS)
│   ├── storage.js              ← MongoDB-style localStorage layer
│   ├── App.js / App.css        ← Root component + layout
│   ├── index.js                ← React entry point
│   └── index.css               ← Global CSS variables + reset
└── package.json
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** v16+ and **npm** (only needed to run React dev server)

### Install & Run

```bash
npm install
npm start
# Opens at http://localhost:3000
```

### Build for production

```bash
npm run build
```

---

## 🧠 Scheduling Algorithms

| Algorithm        | Type           | Key                |
|------------------|----------------|--------------------|
| FCFS             | Non-Preemptive | `fcfs`             |
| SJF              | Non-Preemptive | `sjf`              |
| SRTF             | Preemptive     | `srtf`             |
| Round Robin      | Preemptive     | `rr`               |
| Priority         | Non-Preemptive | `priority`         |
| Priority-P       | Preemptive     | `priority_p`       |

---

## 🗄️ MongoDB Storage (localStorage)

`storage.js` implements a MongoDB-style document store using `localStorage`:

```js
mongoDB.insertOne(doc)   // INSERT
mongoDB.find()           // SELECT *
mongoDB.findById(id)     // SELECT WHERE _id
mongoDB.deleteOne(id)    // DELETE WHERE _id
mongoDB.drop()           // DROP COLLECTION
mongoDB.count()          // COUNT
```

- Collection key: `schedviz__simulations`
- Stores up to 30 simulation documents
- Each document includes: algorithm, processes, timeline, results, metrics, createdAt

---

## 📊 Metrics

- **Avg Turnaround Time** = Finish − Arrival
- **Avg Waiting Time** = Turnaround − Burst
- **CPU Utilization %** = Busy Time / Total Time × 100
- **Throughput** = Processes / Total Time

---

## 🛠 Tech Stack

| Layer     | Technology                        |
|-----------|-----------------------------------|
| UI        | React 18, JSX                     |
| Styling   | CSS3 with custom properties       |
| Logic     | Vanilla JavaScript (ES2022)       |
| Storage   | localStorage (MongoDB-style CRUD) |
| Fonts     | Orbitron, Share Tech Mono, Rajdhani |
