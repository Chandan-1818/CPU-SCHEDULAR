// ============================================================
//  App.js  —  Root Application Component
//
//  This is the top-level React component. It owns all shared
//  application state and passes data and callbacks down to
//  child components via props.
//
//  State managed here:
//    - processes    : list of process objects to be scheduled
//    - algorithm    : selected scheduling algorithm key
//    - quantum      : Round Robin time quantum value
//    - timeline     : Gantt chart segments from last simulation
//    - results      : per-process metrics from last simulation
//    - metrics      : aggregate metrics (TAT, WT, CPU%, throughput)
//    - simTime      : total simulation duration (for header display)
//    - simDoc       : packaged document ready to save to MongoDB store
//    - activeTab    : which of the three result tabs is visible
//    - toast        : notification popup state
// ============================================================

// React core imports
import React, { useState, useCallback } from "react";

// App-level layout styles
import "./App.css";

// Algorithm runner and metrics calculator from our pure-JS module
import { runAlgorithm, calcMetrics } from "./algorithms";

// All child components
import Header        from "./components/Header";        // Top navigation bar
import ControlPanel  from "./components/ControlPanel";  // Left sidebar with controls
import GanttChart    from "./components/GanttChart";    // Execution timeline chart
import MetricsBar    from "./components/MetricsBar";    // Performance metric cards
import ResultsTable  from "./components/ResultsTable";  // Per-process results table
import ReadyQueue    from "./components/ReadyQueue";    // Ready queue visualiser
import DBPanel       from "./components/DBPanel";       // MongoDB localStorage panel
import Toast         from "./components/Toast";         // Notification toast

// ── Default Seed Processes ────────────────────────────────────
// These four processes pre-populate the form when the app loads.
// Each has a unique id, a display name, arrival/burst/priority,
// and a distinctive colour used throughout all visualisations.
const DEFAULT_PROCESSES = [
  { id: 1, name: "P1", arrival: 0, burst: 6, priority: 3, color: "#00d4ff" }, // Cyan
  { id: 2, name: "P2", arrival: 1, burst: 4, priority: 1, color: "#ff5200" }, // Orange
  { id: 3, name: "P3", arrival: 2, burst: 5, priority: 2, color: "#1aff6e" }, // Green
  { id: 4, name: "P4", arrival: 3, burst: 8, priority: 4, color: "#be4ff0" }, // Purple
];

// ── Tab Configuration ─────────────────────────────────────────
// Defines the three result-view tabs shown in the main content area.
const RESULT_TABS = [
  { id: "gantt",   label: "GANTT CHART"   }, // Animated execution timeline
  { id: "results", label: "RESULTS TABLE" }, // Per-process turnaround/waiting times
  { id: "queue",   label: "READY QUEUE"   }, // Visual queue order and CPU trace
];

// ── Root Component ────────────────────────────────────────────
export default function App() {

  // ── Simulation Configuration State ─────────────────────────

  // Array of process objects — each has id, name, arrival, burst, priority, color
  const [processes, setProcesses] = useState(DEFAULT_PROCESSES);

  // Currently selected algorithm key — matches keys in algorithms.js switch
  const [algorithm, setAlgorithm] = useState("fcfs");

  // Round Robin time quantum — only relevant when algorithm === "rr"
  const [quantum, setQuantum] = useState(2);

  // ── Simulation Result State ─────────────────────────────────

  // Array of Gantt chart segments: [{ pid, start, end, color }, ...]
  const [timeline, setTimeline] = useState([]);

  // Array of per-process results: [{ name, tat, wt, rt, st, ft, ... }, ...]
  const [results, setResults] = useState([]);

  // Aggregate metrics object: { avgTAT, avgWT, cpuUtil, throughput }
  const [metrics, setMetrics] = useState(null);

  // Total simulation time shown in the header status bar
  const [simTime, setSimTime] = useState(0);

  // The document object ready to be saved to the MongoDB-style store
  // null when no simulation has been run yet
  const [simDoc, setSimDoc] = useState(null);

  // ── UI State ────────────────────────────────────────────────

  // Which tab panel is currently displayed: "gantt" | "results" | "queue"
  const [activeTab, setActiveTab] = useState("gantt");

  // Toast notification: { show: bool, msg: string, type: "ok" | "err" }
  const [toast, setToast] = useState({ show: false, msg: "", type: "ok" });

  // ── Toast Helper ─────────────────────────────────────────────
  // useCallback memoises this function so it doesn't recreate on every render.
  // Shows a toast message, then automatically hides it after 3 seconds.
  const notify = useCallback((msg, type = "ok") => {
    setToast({ show: true, msg, type }); // Show with message and type
    setTimeout(() => {
      setToast(prev => ({ ...prev, show: false })); // Hide after 3 seconds
    }, 3000);
  }, []); // Empty deps array — this function never needs to change

  // ── Simulate Handler ─────────────────────────────────────────
  // Called when the user clicks the "SIMULATE" button.
  // Runs the selected algorithm, updates all result state, and
  // prepares the simulation document for optional DB storage.
  const handleSimulate = () => {
    // Validate: at least one process must exist before simulating
    if (!processes.length) {
      notify("Add at least one process before simulating", "err");
      return;
    }

    // Run the selected scheduling algorithm — returns Gantt and per-process results
    const { tl, res } = runAlgorithm(algorithm, processes, quantum);

    // Calculate aggregate metrics from the results
    const m = calcMetrics(res, tl);

    // Determine total simulation duration from the last timeline segment
    const totalTime = tl.at(-1)?.end ?? 0;

    // Update all result state at once
    setTimeline(tl);       // Gantt chart data
    setResults(res);       // Per-process metrics table
    setMetrics(m);         // Aggregate metrics bar
    setSimTime(totalTime); // Header display time

    // Switch to the Gantt tab so the user sees results immediately
    setActiveTab("gantt");

    // Build a complete document suitable for MongoDB-style storage
    // This is stored separately so DBPanel can save it without re-simulating
    setSimDoc({
      algorithm,                           // Algorithm key ("fcfs", "rr", etc.)
      quantum,                             // Quantum value (relevant for RR)
      processes: processes.map(p => ({ ...p })), // Deep copy of process list
      timeline:  tl,                       // Full Gantt timeline
      results:   res,                      // Full per-process results
      metrics:   m,                        // Aggregate metrics
    });

    // Notify user of successful simulation
    notify(`Simulation complete — ${res.length} process${res.length !== 1 ? "es" : ""} scheduled`);
  };

  // ── Reset Handler ─────────────────────────────────────────
  // Resets every piece of state back to the initial defaults.
  const handleReset = () => {
    setProcesses(DEFAULT_PROCESSES); // Restore the four default processes
    setAlgorithm("fcfs");            // Reset algorithm to FCFS
    setQuantum(2);                   // Reset quantum to default value
    setTimeline([]);                 // Clear Gantt chart
    setResults([]);                  // Clear results table
    setMetrics(null);                // Clear metrics cards
    setSimTime(0);                   // Reset header timer
    setSimDoc(null);                 // Clear pending save document
    setActiveTab("gantt");           // Go back to the Gantt tab
    notify("Simulator reset to default state");
  };

  // ── Restore Handler ──────────────────────────────────────
  // Called by DBPanel when the user clicks "RESTORE" on a history record.
  // Loads a saved simulation's process config back into the control panel.
  const handleRestore = (savedDoc) => {
    // Restore process list from the saved document
    // Re-assign IDs to ensure they're unique and React can diff them correctly
    setProcesses(
      savedDoc.processes.map(p => ({
        ...p,
        id: p.id ?? Date.now() + Math.random(), // Ensure unique id
      }))
    );
    setAlgorithm(savedDoc.algorithm);       // Restore algorithm selection
    setQuantum(savedDoc.quantum ?? 2);      // Restore quantum (default 2 if missing)

    // Clear previous simulation results — user must re-simulate to see new Gantt
    setTimeline([]);
    setResults([]);
    setMetrics(null);
    setSimTime(0);
    setSimDoc(null);

    notify("Simulation restored — click ▶ SIMULATE to run it");
  };

  // ── Render ──────────────────────────────────────────────────
  return (
    <div className="app">
      {/* ── Top Navigation Bar ── */}
      {/* Displays app name, active algorithm, and sim time */}
      <Header
        algorithm={algorithm}   // Shown in the centre badge
        simTime={simTime}        // Shown in the right status pill
      />

      {/* ── Main Two-Column Layout ── */}
      <div className="layout">

        {/* ── Left Sidebar: Controls ── */}
        {/* Sticky panel for algorithm selection and process list editing */}
        <div className="sidebar">
          <ControlPanel
            processes={processes}     setProcesses={setProcesses}
            algorithm={algorithm}     setAlgorithm={setAlgorithm}
            quantum={quantum}         setQuantum={setQuantum}
            onSimulate={handleSimulate} // Run simulation callback
            onReset={handleReset}       // Reset all state callback
          />
        </div>

        {/* ── Right Content Area ── */}
        <div className="content">

          {/* ── Tab Navigation Bar ── */}
          {/* Three tabs: Gantt / Results / Queue */}
          <div className="tabs">
            {RESULT_TABS.map(tab => (
              <button
                key={tab.id}
                // Append "active" class to the currently selected tab
                className={`tab ${activeTab === tab.id ? "active" : ""}`}
                onClick={() => setActiveTab(tab.id)} // Switch active tab
              >
                {tab.label} {/* Display tab label text */}
              </button>
            ))}
          </div>

          {/* ── Tab 1: Gantt Chart + Metrics ── */}
          {activeTab === "gantt" && (
            <div className="tab-pane">
              {/* Gantt chart panel */}
              <div className="pbox">
                <div className="pbox-bar">
                  <span className="ptag">01</span>
                  <span className="ptitle">EXECUTION TIMELINE — GANTT CHART</span>
                </div>
                {/* GanttChart renders the animated coloured execution blocks */}
                <GanttChart timeline={timeline} />
              </div>

              {/* Metrics cards panel */}
              <div className="pbox">
                <div className="pbox-bar">
                  <span className="ptag">02</span>
                  <span className="ptitle">PERFORMANCE METRICS</span>
                </div>
                {/* MetricsBar shows 4 aggregate metric cards */}
                <MetricsBar metrics={metrics} />
              </div>
            </div>
          )}

          {/* ── Tab 2: Per-Process Results Table ── */}
          {activeTab === "results" && (
            <div className="tab-pane">
              <div className="pbox">
                <div className="pbox-bar">
                  <span className="ptag">03</span>
                  <span className="ptitle">PER-PROCESS SCHEDULING RESULTS</span>
                </div>
                {/* Table of start, finish, TAT, WT, RT per process */}
                <ResultsTable results={results} />
              </div>
            </div>
          )}

          {/* ── Tab 3: Ready Queue Visualiser ── */}
          {activeTab === "queue" && (
            <div className="tab-pane">
              <div className="pbox">
                <div className="pbox-bar">
                  <span className="ptag">04</span>
                  <span className="ptitle">READY QUEUE VISUALISER</span>
                </div>
                {/* Shows process chips in scheduling order + mini CPU bar */}
                <ReadyQueue results={results} timeline={timeline} />
              </div>
            </div>
          )}

          {/* ── MongoDB Storage Panel ── */}
          {/* Always visible below the tab panes — not part of the tab system */}
          <div className="pbox">
            <div className="pbox-bar">
              <span className="ptag db-tag">DB</span>
              <span className="ptitle">MONGODB — localStorage COLLECTION</span>
              {/* Shows the collection name like a MongoDB URI */}
              <span className="ptitle-sub">schedviz__simulations</span>
            </div>
            {/* DBPanel handles all save/load/delete operations */}
            <DBPanel
              simDoc={simDoc}           // Current sim document to optionally save
              onRestore={handleRestore} // Callback to restore a saved simulation
              notify={notify}           // Shared toast notification function
            />
          </div>

        </div> {/* end .content */}
      </div> {/* end .layout */}

      {/* ── Toast Notification ── */}
      {/* Floating success/error message that auto-dismisses */}
      <Toast
        show={toast.show}   // Whether the toast is visible
        msg={toast.msg}     // Message text
        type={toast.type}   // "ok" = green, "err" = orange
      />
    </div> // end .app
  );
}
