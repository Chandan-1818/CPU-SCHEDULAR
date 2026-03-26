// ============================================================
//  Toast.js  —  Floating Notification Component
//
//  A small overlay message that slides in from the right when
//  shown and auto-dismisses after 3 seconds (controlled by the
//  parent via the `show` prop and the onHide callback, but in
//  this app the timer is managed in App.js via setTimeout).
//
//  Props:
//    show {boolean} — whether the toast is visible
//    msg  {string}  — the message text to display
//    type {string}  — "ok" (green) | "err" (orange)
// ============================================================

import React from "react";
import "./Toast.css";

// ── Component ─────────────────────────────────────────────────
export default function Toast({ show, msg, type }) {
  return (
    // The CSS class "visible" triggers the slide-in animation
    // The "ok" or "err" class controls the border/text colour
    <div className={`toast ${type} ${show ? "visible" : ""}`}>

      {/* Icon — checkmark for success, warning sign for error */}
      <span className="toast-icon">
        {type === "ok" ? "✓" : "⚠"}
      </span>

      {/* Notification message text */}
      <span>{msg}</span>

    </div>
  );
}
