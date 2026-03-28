// ============================================================
//  DBPanel.js  —  MongoDB-Style localStorage Storage UI
//
//  Provides a full CRUD interface for simulation documents:
//    - insertOne()  → saves the current simulation to the store
//    - find()       → loads and displays all stored simulations
//    - deleteOne()  → removes a single document by _id
//    - drop()       → clears the entire collection
//
//  The terminal log mimics a mongosh (MongoDB shell) session,
//  showing timestamped operation logs in colour.
//
//  Props:
//    simDoc    {Object|null} — the simulation document to save
//                             (null if no simulation run yet)
//    onRestore {Function}   — called with a doc when user clicks RESTORE
//    notify    {Function}   — App-level toast notification helper
// ============================================================

import React, { useState } from "react";
import { mongoDB } from "../storage"; // MongoDB-style localStorage module
import "./DBPanel.css";

// ── Algorithm Label Map ────────────────────────────────────────
// Maps algorithm keys to readable names for display in the history table.
const ALGO_LABEL = {
  fcfs:       "FCFS",
  sjf:        "SJF",
  srtf:       "SRTF",
  rr:         "Round Robin",
  priority:   "Priority",
  priority_p: "Priority-P",
};

// ── Component ─────────────────────────────────────────────────
export default function DBPanel({ simDoc, onRestore, notify }) {

  // ── Terminal Log State ──────────────────────────────────────
  // Array of log entries: { t: type string, m: message string }
  // Types: "dim" (grey), "info" (cyan), "ok" (green), "err" (red), "warn" (yellow)
  const [logs, setLogs] = useState([
    { t: "info", m: "[INIT] schedviz__simulations collection ready"    },
    { t: "dim",  m: "[INFO] Using localStorage as MongoDB store"       },
    { t: "dim",  m: "[INFO] Save a simulation to begin"                },
  ]);

  // ── History State ───────────────────────────────────────────
  // Array of simulation documents loaded from the store via find()
  const [history, setHistory] = useState([]);

  // ── Whether to show the history table ──────────────────────
  // Toggled by the find() button; closed by the CLOSE button
  const [showHistory, setShowHistory] = useState(false);

  // ── Log Helper ──────────────────────────────────────────────
  // Appends a new line to the terminal log with a HH:MM:SS timestamp.
  // Keeps only the last 22 entries to prevent the log from growing forever.
  const log = (message, type = "dim") => {
    const timestamp = new Date().toLocaleTimeString("en-US", { hour12: false });
    setLogs(prev => [
      ...prev.slice(-22),                          // Keep last 22 entries
      { t: type, m: `[${timestamp}] ${message}` }, // Append new entry
    ]);
  };

  // ── insertOne ── Save current simulation to the store ───────
  const handleSave = () => {
    // Guard: no simulation has been run yet
    if (!simDoc) {
      log("Nothing to save — run a simulation first", "warn");
      return;
    }

    try {
      // Insert document into the MongoDB-style localStorage collection
      const saved = mongoDB.insertOne(simDoc);

      // Log the successful operation with the generated _id
      log(`db.simulations.insertOne() → _id: ${saved._id}`, "ok");
      log(`Saved: ${ALGO_LABEL[saved.algorithm]} | ${saved.processes.length} process(es)`, "ok");

      // Show toast notification
      notify("Simulation saved to MongoDB store ✓");
    } catch (err) {
      log(`insertOne() failed: ${err.message}`, "err");
    }
  };

  // ── find ── Load all documents and show history table ────────
  const handleFind = () => {
    try {
      // Retrieve all documents from the store (newest first)
      const docs = mongoDB.find();

      // Update local state with loaded documents
      setHistory(docs);
      setShowHistory(true); // Show the history table

      // Log the result
      log(`db.simulations.find() → ${docs.length} document(s) returned`, "info");

      // Inform user if collection is empty
      if (docs.length === 0) {
        log("Collection is empty — save a simulation first", "dim");
      }
    } catch (err) {
      log(`find() failed: ${err.message}`, "err");
    }
  };

  // ── deleteOne ── Remove a single document by _id ─────────────
  const handleDeleteOne = (id) => {
    try {
      mongoDB.deleteOne(id); // Remove from localStorage store

      // Remove from local state so the UI updates immediately
      setHistory(prev => prev.filter(doc => doc._id !== id));

      // Log the operation showing only the last 6 chars of the id
      log(`db.simulations.deleteOne({ _id: "${id}" }) → ok`, "warn");
    } catch (err) {
      log(`deleteOne() failed: ${err.message}`, "err");
    }
  };

  // ── drop ── Delete the entire collection ─────────────────────
  const handleDrop = () => {
    // Confirm before destroying all data
    if (!window.confirm("Drop the entire simulations collection? This cannot be undone.")) {
      return;
    }

    try {
      mongoDB.drop();           // Remove all data from localStorage
      setHistory([]);           // Clear local history state
      log("db.simulations.drop() → collection cleared", "warn");
      notify("Collection dropped — all simulations deleted");
    } catch (err) {
      log(`drop() failed: ${err.message}`, "err");
    }
  };

  // ── Restore a simulation from history ────────────────────────
  // Calls the parent App.js handler to reload processes and algorithm
  const handleRestore = (doc) => {
    onRestore(doc); // Pass selected document up to App.js
    log(`Restored simulation _id: ${doc._id} (${ALGO_LABEL[doc.algorithm] ?? doc.algorithm})`, "ok");
    setShowHistory(false); // Close the history panel after restoring
  };

  // ── Render ───────────────────────────────────────────────────
  return (
    <div className="dbp">

      {/* ── Action Button Row ── */}
      <div className="dbp-btns">

        {/* insertOne — save current simulation */}
        <button className="db-btn save" onClick={handleSave}>
          <span>💾</span> insertOne()
        </button>

        {/* find — load history from store */}
        <button className="db-btn find" onClick={handleFind}>
          <span>🔍</span> find()
        </button>

        {/* drop — only shown when history is loaded and visible */}
        {history.length > 0 && showHistory && (
          <button className="db-btn drop" onClick={handleDrop}>
            <span>🗑</span> drop()
          </button>
        )}

        {/* Close history panel */}
        {showHistory && (
          <button className="db-btn close" onClick={() => setShowHistory(false)}>
            ✕ CLOSE
          </button>
        )}
      </div>

      {/* ── Terminal Log ── */}
      {/* Mimics a mongosh terminal with colour-coded log lines */}
      <div className="dbp-terminal">

        {/* Fake macOS-style window title bar */}
        <div className="term-bar">
          <span className="term-dot red" />    {/* Red close button */}
          <span className="term-dot yellow" /> {/* Yellow minimise button */}
          <span className="term-dot green" />  {/* Green maximise button */}
          <span className="term-title">mongosh — schedviz__simulations</span>
        </div>

        {/* Log output body */}
        <div className="term-body">
          {/* Render one line per log entry */}
          {logs.map((entry, index) => (
            <div key={index} className={`tline ${entry.t}`}>
              {entry.m} {/* Log message with timestamp */}
            </div>
          ))}
        </div>
      </div>

      {/* ── History / Collection Viewer ── */}
      {/* Only shown after find() is called */}
      {showHistory && (
        <div className="dbp-collection">

          {/* Collection header with document count */}
          <div className="coll-hdr">
            <span className="coll-title">
              schedviz__simulations
              {/* Document count badge */}
              <span className="coll-count">{history.length} documents</span>
            </span>
          </div>

          {/* Empty collection message */}
          {history.length === 0 ? (
            <div className="coll-empty">Collection is empty</div>
          ) : (
            // Scrollable list of document cards
            <div className="coll-scroll">
              {history.map(doc => (
                <div key={doc._id} className="doc-card">

                  {/* ── Document Header ── */}
                  <div className="doc-hdr">
                    {/* Truncated _id — shows brevity like a MongoDB ObjectId */}
                    <span className="doc-id">
                      _id: <b>{doc._id}</b>
                    </span>
                    {/* Algorithm badge with colour variant matching algo */}
                    <span className={`doc-algo algo-${doc.algorithm}`}>
                      {ALGO_LABEL[doc.algorithm] ?? doc.algorithm}
                    </span>
                    {/* Human-readable creation timestamp */}
                    <span className="doc-ts">
                      {new Date(doc.createdAt).toLocaleString()}
                    </span>
                  </div>

                  {/* ── Process Colour Chips ── */}
                  {/* Small coloured squares — one per process in the simulation */}
                  <div className="doc-procs">
                    {doc.processes.map((p, i) => (
                      <span
                        key={i}
                        className="doc-proc-chip"
                        style={{ borderColor: p.color, color: p.color }}
                      >
                        {/* Colour square */}
                        <span style={{
                          background: p.color,
                          width: 7, height: 7,
                          borderRadius: 1,
                          display: "inline-block",
                          marginRight: 4,
                        }} />
                        {p.name} {/* Process name e.g. P1 */}
                        {/* Arrival and burst as secondary info */}
                        <span className="doc-proc-info">A:{p.arrival} B:{p.burst}</span>
                      </span>
                    ))}
                  </div>

                  {/* ── Metrics Strip ── */}
                  {/* Shows the four aggregate metrics stored in the document */}
                  {doc.metrics && (
                    <div className="doc-metrics">
                      {/* Turnaround — cyan */}
                      <span>TAT <b style={{ color: "var(--accent)"  }}>{doc.metrics.avgTAT}</b></span>
                      {/* Waiting — orange */}
                      <span>WT  <b style={{ color: "var(--accent2)" }}>{doc.metrics.avgWT}</b></span>
                      {/* CPU utilisation — green */}
                      <span>CPU <b style={{ color: "var(--accent3)" }}>{doc.metrics.cpuUtil}%</b></span>
                      {/* Throughput — purple */}
                      <span>TP  <b style={{ color: "var(--accent4)" }}>{doc.metrics.throughput}</b></span>
                    </div>
                  )}

                  {/* ── Document Action Buttons ── */}
                  <div className="doc-actions">
                    {/* RESTORE — reloads this simulation's config into the control panel */}
                    <button
                      className="doc-btn restore"
                      onClick={() => handleRestore(doc)}
                    >
                      ↩ RESTORE
                    </button>

                    {/* DELETE — removes this single document from the collection */}
                    <button
                      className="doc-btn del"
                      onClick={() => handleDeleteOne(doc._id)}
                    >
                      ✕ DELETE
                    </button>
                  </div>

                </div> // end .doc-card
              ))}
            </div> // end .coll-scroll
          )}

        </div> // end .dbp-collection
      )}

    </div> // end .dbp
  );
}
