// ============================================================
//  MetricsBar.js  —  Aggregate Performance Metric Cards
//
//  Renders a row of four cards, one for each aggregate metric:
//    1. Average Turnaround Time (TAT)
//    2. Average Waiting Time (WT)
//    3. CPU Utilisation percentage
//    4. Throughput (processes per time unit)
//
//  Props:
//    metrics {Object|null} — { avgTAT, avgWT, cpuUtil, throughput }
//                            null before first simulation run
// ============================================================

import React from "react";
import "./MetricsBar.css";

// ── Card Configuration ─────────────────────────────────────────
// Each entry defines which metric key to display, its label,
// its unit, its accent colour, and an optional value suffix.
const METRIC_CARDS = [
  {
    key:   "avgTAT",          // Key in the metrics object
    label: "AVG TURNAROUND",  // Displayed label on the card
    unit:  "time units",      // Unit of measurement text
    color: "var(--accent)",   // Cyan accent
    suffix: "",               // No suffix for plain numbers
  },
  {
    key:   "avgWT",
    label: "AVG WAITING",
    unit:  "time units",
    color: "var(--accent2)",  // Orange accent
    suffix: "",
  },
  {
    key:   "cpuUtil",
    label: "CPU UTILIZATION",
    unit:  "percent",
    color: "var(--accent3)",  // Green accent
    suffix: "%",              // Append % to the value
  },
  {
    key:   "throughput",
    label: "THROUGHPUT",
    unit:  "proc / unit",
    color: "var(--accent4)",  // Purple accent
    suffix: "",
  },
];

// ── Root Component ─────────────────────────────────────────────
export default function MetricsBar({ metrics }) {
  return (
    <div className="mb">
      {/* Render one card for each metric in METRIC_CARDS */}
      {METRIC_CARDS.map((card, index) => {
        // Read the raw value from the metrics prop
        const rawValue = metrics?.[card.key];

        // Format the display value:
        //   - If metric exists: append suffix (e.g. "87.5%")
        //   - If metrics not yet computed: show dash placeholder
        const displayValue =
          rawValue != null
            ? `${rawValue}${card.suffix}` // e.g. "12.50" or "87.5%"
            : "—";                         // Placeholder before simulation

        return (
          <div
            key={card.key}
            className="mc"
            style={{
              "--mc": card.color,                  // CSS var for colour theming
              animationDelay: `${index * 0.07}s`,  // Stagger card entrance
            }}
          >
            {/* Corner decorations — top-left and top-right accent lines */}
            <div className="mc-tl" /> {/* Top-left corner bracket */}
            <div className="mc-tr" /> {/* Top-right corner bracket */}

            {/* Metric label e.g. "AVG TURNAROUND" */}
            <div className="mc-lbl">{card.label}</div>

            {/* Primary value — large display number */}
            <div className="mc-val">{displayValue}</div>

            {/* Unit of measurement e.g. "time units" */}
            <div className="mc-unit">{card.unit}</div>

            {/* Coloured accent line at bottom of card */}
            <div className="mc-line" />
          </div>
        );
      })}
    </div>
  );
}
