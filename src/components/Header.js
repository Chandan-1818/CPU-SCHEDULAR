// ============================================================
//  Header.js  —  Application Top Navigation Bar
//
//  Displays:
//    - Left   : App logo (chip icon + SCHEDVIZ title)
//    - Centre : Currently active algorithm badge
//    - Right  : Simulation time pill + storage indicator pill
//
//  Props:
//    algorithm {string} — active algorithm key (e.g. "fcfs")
//    simTime   {number} — total units from last simulation
// ============================================================

import React from "react";
import "./Header.css"; // Component-scoped styles

// ── Algorithm Display Map ─────────────────────────────────────
// Maps internal algorithm keys to human-readable display labels.
const ALGO_LABEL = {
  fcfs:       "FCFS",
  sjf:        "SJF",
  srtf:       "SRTF",
  rr:         "ROUND ROBIN",
  priority:   "PRIORITY",
  priority_p: "PRIORITY-P",
};

// ── Component ─────────────────────────────────────────────────
export default function Header({ algorithm, simTime }) {
  return (
    <header className="hdr">

      {/* ── Logo Section ── */}
      <div className="hdr-logo">

        {/* CPU chip icon — decorative visual element */}
        <div className="hdr-chip">
          {/* "CPU" text inside the chip */}
          CPU
          {/* Chip pins at the bottom — purely decorative via CSS */}
          <div className="pins">
            {/* Render 5 individual pin elements */}
            {[...Array(5)].map((_, i) => (
              <span key={i} /> /* Each span becomes a vertical pin via CSS */
            ))}
          </div>
        </div>

        {/* App name and subtitle */}
        <div>
          <h1>SCHEDVIZ</h1>          {/* Application name in Orbitron font */}
          <p>CPU SCHEDULING SIMULATOR</p> {/* Subtitle in monospace */}
        </div>
      </div>

      {/* ── Centre Algorithm Badge ── */}
      {/* Prominently shows which algorithm is currently selected */}
      <div className="hdr-badge">
        <span className="hdr-badge-lbl">ALGORITHM</span> {/* Label */}
        {/* Look up the display name from the map, fallback to "—" */}
        <span className="hdr-badge-val">
          {ALGO_LABEL[algorithm] ?? "—"}
        </span>
      </div>

      {/* ── Right Status Pills ── */}
      <div className="hdr-pills">

        {/* Simulation time pill — shows total time units elapsed */}
        <div className="pill">
          <span className="dot" />          {/* Pulsing green dot indicator */}
          <span className="plbl">SIM TIME</span> {/* Label */}
          <span className="pval">T = {simTime}</span> {/* Time value */}
        </div>

        {/* Storage indicator — always shows localStorage as store */}
        <div className="pill db-pill">
          <span className="plbl">STORAGE</span> {/* Label */}
          <span className="pval">● localStorage</span> {/* Storage status */}
        </div>

      </div>
    </header>
  );
}
