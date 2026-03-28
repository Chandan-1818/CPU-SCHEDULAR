// ============================================================
//  ReadyQueue.js  —  Ready Queue Visualiser
//
//  Visualises two things:
//    1. Process chips in scheduling order (ordered by start time)
//       showing arrival time, burst, and priority for each
//    2. A mini CPU execution trace bar (first 16 segments)
//
//  Props:
//    results  {Array} — per-process results (same as ResultsTable)
//    timeline {Array} — Gantt timeline segments for the CPU bar
// ============================================================

import React from "react";
import "./ReadyQueue.css";

// ── Component ─────────────────────────────────────────────────
export default function ReadyQueue({ results, timeline }) {

  // ── Empty State ─────────────────────────────────────────────
  if (!results?.length) {
    return (
      <div className="rq-empty">
        <span>[ Simulate to populate the ready queue ]</span>
      </div>
    );
  }

  // ── Sort processes by start time ─────────────────────────────
  // This shows them in the order they were first given the CPU
  const orderedByStart = [...results].sort(
    (a, b) => (a.st ?? 0) - (b.st ?? 0)
  );

  return (
    <div className="rq-wrap">

      {/* ── Section label ── */}
      <div className="rq-arrow-lbl">SCHEDULING ORDER →</div>

      {/* ── Process Chip Row ── */}
      {/* Each process is a small card chip with info inside */}
      <div className="rq-track">
        {orderedByStart.map((p, index) => (
          <React.Fragment key={p.name + index}>

            {/* ── Individual process chip ── */}
            <div
              className="rq-chip"
              style={{
                "--pc": p.color,                         /* CSS var for border/text colour */
                animationDelay: `${index * 0.05}s`,      /* Stagger entrance animation */
              }}
            >
              {/* Coloured stripe at the top of the chip */}
              <div
                className="rq-top"
                style={{
                  background: p.color,
                  boxShadow: `0 0 7px ${p.color}60`, /* Soft glow */
                }}
              />

              {/* Chip body with process info */}
              <div className="rq-body">
                <span className="rq-name">{p.name}</span>        {/* e.g. P1 */}
                <span className="rq-info">A:{p.arrival}</span>   {/* Arrival time */}
                <span className="rq-info">B:{p.burst}</span>     {/* Burst time */}
                <span className="rq-info">P:{p.priority}</span>  {/* Priority */}
              </div>

              {/* Position number — shows order in the queue (1-based) */}
              <span className="rq-num">{index + 1}</span>
            </div>

            {/* Arrow separator between chips (not after the last chip) */}
            {index < orderedByStart.length - 1 && (
              <span className="rq-arr">▶</span>
            )}

          </React.Fragment>
        ))}
      </div>

      {/* ── Mini CPU Execution Trace Bar ── */}
      {/* Only rendered if timeline data exists */}
      {timeline?.length > 0 && (
        <div className="rq-cpu">

          {/* Label above the bar */}
          <span className="rq-cpu-lbl">CPU EXECUTION TRACE</span>

          {/* Horizontal bar with colour-coded segments */}
          <div className="rq-cpu-bar">
            {/* Show first 16 segments to avoid overcrowding */}
            {timeline.slice(0, 16).map((seg, index) => (
              <div
                key={index}
                className={`rq-seg${seg.pid === "IDLE" ? " idle" : ""}`}
                title={`${seg.pid}: ${seg.start}→${seg.end}`} /* Hover tooltip */
                style={{
                  flex: seg.end - seg.start,   /* Width proportional to duration */
                  background: seg.pid === "IDLE" ? undefined : seg.color,
                  opacity: seg.pid === "IDLE" ? 0.35 : 0.8,
                }}
              >
                {/* Show label only if segment is wide enough */}
                {seg.end - seg.start > 1 && (
                  <span>{seg.pid}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
