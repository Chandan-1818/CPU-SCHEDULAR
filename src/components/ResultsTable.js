// ============================================================
//  ResultsTable.js  —  Per-Process Scheduling Results Table
//
//  Displays a table of scheduling metrics for each process
//  after simulation. Columns:
//    PID, Arrival, Burst, Priority, Start, Finish,
//    Turnaround (TAT), Waiting (WT), Response (RT)
//
//  Props:
//    results {Array} — per-process result objects from algorithms.js
//                      Each: { name, arrival, burst, priority, color,
//                              st, ft, tat, wt, rt }
// ============================================================

import React from "react";
import "./ResultsTable.css";

// ── Component ─────────────────────────────────────────────────
export default function ResultsTable({ results }) {

  // ── Empty State ─────────────────────────────────────────────
  // Show placeholder text if no simulation has been run yet
  if (!results?.length) {
    return (
      <div className="rt-empty">
        <span>[ Run a simulation to see per-process results ]</span>
      </div>
    );
  }

  // ── Sort Results by Process Name ─────────────────────────────
  // Extract numeric suffix from name (e.g. "P3" → 3) for natural sort order
  const sortedResults = [...results].sort((a, b) => {
    const numA = parseInt(a.name.replace(/\D/g, "")) || 0; // Strip non-digits
    const numB = parseInt(b.name.replace(/\D/g, "")) || 0;
    return numA - numB; // Sort ascending by number
  });

  return (
    <div className="rt-wrap">
      <table className="rt">

        {/* ── Table Header ── */}
        <thead>
          <tr>
            <th>PID</th>                                            {/* Process ID with colour dot */}
            <th>ARRIVAL</th>                                        {/* Arrival time */}
            <th>BURST</th>                                          {/* CPU burst time */}
            <th>PRIORITY</th>                                       {/* Scheduling priority */}
            <th>START</th>                                          {/* First CPU access time */}
            <th>FINISH</th>                                         {/* Completion time */}
            <th style={{ color: "var(--accent)"  }}>TURNAROUND</th>{/* TAT = finish - arrival */}
            <th style={{ color: "var(--accent2)" }}>WAITING</th>   {/* WT  = TAT - burst */}
            <th style={{ color: "var(--accent3)" }}>RESPONSE</th>  {/* RT  = start - arrival */}
          </tr>
        </thead>

        {/* ── Table Body — one row per process ── */}
        <tbody>
          {sortedResults.map((p, index) => (
            <tr
              key={p.name + index}   /* Unique key for React reconciliation */
              className="rt-row"
              // Stagger the row entrance animation for a cascade effect
              style={{ animationDelay: `${index * 0.04}s` }}
            >
              {/* PID cell — coloured dot + process name */}
              <td>
                <span className="rt-pid" style={{ color: p.color }}>
                  {/* Small colour indicator square */}
                  <span
                    className="rt-dot"
                    style={{
                      background: p.color,
                      boxShadow: `0 0 5px ${p.color}`, /* Matching glow */
                    }}
                  />
                  {p.name} {/* Process name e.g. "P1" */}
                </span>
              </td>

              <td>{p.arrival}</td>   {/* Arrival time */}
              <td>{p.burst}</td>     {/* Burst time */}
              <td>{p.priority}</td>  {/* Priority number */}
              <td>{p.st ?? "—"}</td> {/* Start time (null-safe with fallback) */}
              <td>{p.ft}</td>        {/* Finish time */}

              {/* Turnaround time — highlighted cyan */}
              <td style={{ color: "var(--accent)",  fontWeight: 600 }}>
                {p.tat}
              </td>

              {/* Waiting time — highlighted orange */}
              <td style={{ color: "var(--accent2)", fontWeight: 600 }}>
                {p.wt}
              </td>

              {/* Response time — highlighted green */}
              <td style={{ color: "var(--accent3)", fontWeight: 600 }}>
                {p.rt ?? "—"} {/* Null-safe fallback */}
              </td>

            </tr>
          ))}
        </tbody>

      </table>
    </div>
  );
}
