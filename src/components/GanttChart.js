// ============================================================
//  GanttChart.js  —  Animated CPU Execution Timeline
//
//  Renders a horizontal Gantt chart from an array of timeline
//  segments. Each segment is a coloured block proportional to
//  its duration. IDLE periods are shown as hatched blocks.
//
//  Includes a hover tooltip showing pid, start, end, duration.
//
//  Props:
//    timeline {Array} — [{ pid, start, end, color }, ...]
//                       (comes from algorithms.js output .tl)
// ============================================================

import React, { useState } from "react";
import "./GanttChart.css";

// ── Component ─────────────────────────────────────────────────
export default function GanttChart({ timeline }) {

  // Tooltip state: null when hidden, object { seg, x, y } when shown
  // seg = the hovered timeline segment, x/y = mouse cursor position
  const [tooltip, setTooltip] = useState(null);

  // ── Empty State ─────────────────────────────────────────────
  // If no timeline data exists, show a placeholder message
  if (!timeline?.length) {
    return (
      <div className="gc-empty">
        <span className="gc-ico">▦</span> {/* Decorative icon */}
        <span>Run a simulation to see the Gantt chart</span>
      </div>
    );
  }

  // ── Calculate total simulation time ─────────────────────────
  // The last segment's end time = total duration of the simulation
  const totalTime = timeline.at(-1).end;

  return (
    <div className="gc-wrap">

      {/* ── Gantt Track — horizontal row of blocks ── */}
      <div className="gc-track">
        {timeline.map((seg, index) => {
          // Calculate width as a percentage of total timeline duration
          const widthPct = ((seg.end - seg.start) / totalTime) * 100;

          // Identify IDLE segments (CPU is unused)
          const isIdle = seg.pid === "IDLE";

          return (
            <div
              key={index}
              className={`gcb ${isIdle ? "idle" : "proc"}`} /* CSS class determines style */
              style={{
                width: `${Math.max(widthPct, 1.2)}%`, /* Min 1.2% so tiny blocks are visible */
                // Only coloured blocks get background/shadow; IDLE uses CSS pattern
                background:  isIdle ? undefined : seg.color,
                boxShadow:   isIdle ? undefined : `0 0 10px ${seg.color}55`,
                // Stagger animation so blocks reveal left-to-right
                animationDelay: `${index * 0.03}s`,
              }}
              // Show tooltip when mouse enters a block
              onMouseEnter={e => setTooltip({ seg, x: e.clientX, y: e.clientY })}
              // Update tooltip position as mouse moves across the block
              onMouseMove={e  => setTooltip(t => t ? { ...t, x: e.clientX, y: e.clientY } : null)}
              // Hide tooltip when mouse leaves the block
              onMouseLeave={()=> setTooltip(null)}
            >
              {/* Show process name label only if block is wide enough */}
              {widthPct > 2.5 && (
                <span className="gcb-lbl">{seg.pid}</span>
              )}
            </div>
          );
        })}
      </div>

      {/* ── Time Axis — tick marks below the track ── */}
      <div className="gc-axis">
        {/* Render a tick at the start time of every segment */}
        {timeline.map((seg, index) => (
          <span
            key={index}
            className="tick"
            // Position each tick proportionally along the axis
            style={{ left: `${(seg.start / totalTime) * 100}%` }}
          >
            {seg.start} {/* Display the start time number */}
          </span>
        ))}
        {/* Final tick at the very end of the timeline */}
        <span className="tick" style={{ left: "100%" }}>{totalTime}</span>
      </div>

      {/* ── Hover Tooltip ── */}
      {/* Only rendered when tooltip state is non-null */}
      {tooltip && (
        <div
          className="gc-tip"
          style={{
            left: tooltip.x + 14, /* 14px to the right of cursor */
            top:  tooltip.y - 8,  /* 8px above cursor */
            position: "fixed",    /* Fixed positioning tracks cursor on scroll */
            zIndex: 9999,         /* Above all other elements */
          }}
        >
          {/* Process name — coloured or grey for IDLE */}
          <div
            className="gc-tip-pid"
            style={{ color: tooltip.seg.color || "var(--text-dim)" }}
          >
            {tooltip.seg.pid}
          </div>

          {/* Start time row */}
          <div className="gc-tip-row">
            <span>Start</span>
            <span>{tooltip.seg.start}</span>
          </div>

          {/* End time row */}
          <div className="gc-tip-row">
            <span>End</span>
            <span>{tooltip.seg.end}</span>
          </div>

          {/* Duration row — calculated from end - start */}
          <div className="gc-tip-row">
            <span>Duration</span>
            <span>
              {tooltip.seg.end - tooltip.seg.start} unit
              {tooltip.seg.end - tooltip.seg.start !== 1 ? "s" : ""}
            </span>
          </div>
        </div>
      )}

    </div>
  );
}
