// ============================================================
//  ControlPanel.js  —  Left Sidebar: Algorithm + Process Input
//
//  Renders three sections:
//    1. Algorithm selector grid (6 buttons)
//    2. Process table (editable rows + add/remove)
//    3. Simulate and Reset action buttons
//
//  Props:
//    processes     {Array}    — current list of process objects
//    setProcesses  {Function} — state setter for processes
//    algorithm     {string}   — currently selected algo key
//    setAlgorithm  {Function} — state setter for algorithm
//    quantum       {number}   — current Round Robin quantum
//    setQuantum    {Function} — state setter for quantum
//    onSimulate    {Function} — called when Simulate is clicked
//    onReset       {Function} — called when Reset is clicked
// ============================================================

import React from "react";
import "./ControlPanel.css";

// ── Available process colours (assigned in round-robin order) ─
// Each new process gets the next colour in the cycle.
const PROCESS_COLORS = [
  "#00d4ff", "#ff5200", "#1aff6e", "#be4ff0",
  "#ffbe00", "#ff2d6f", "#00eedd", "#7aff30",
  "#ff9000", "#34d48a", "#4488ff", "#ff5555",
];

// ── Algorithm Button Config ────────────────────────────────────
// Each object defines: id (key), s (short label), n (full name)
const ALGORITHMS = [
  { id: "fcfs",       s: "FCFS",  n: "First Come First Served"  },
  { id: "sjf",        s: "SJF",   n: "Shortest Job First"       },
  { id: "srtf",       s: "SRTF",  n: "Shortest Remaining Time"  },
  { id: "rr",         s: "RR",    n: "Round Robin"              },
  { id: "priority",   s: "PRI",   n: "Priority Non-Preemptive"  },
  { id: "priority_p", s: "PRI-P", n: "Priority Preemptive"      },
];

// ── Component ─────────────────────────────────────────────────
export default function ControlPanel({
  processes, setProcesses,
  algorithm, setAlgorithm,
  quantum,   setQuantum,
  onSimulate, onReset,
}) {

  // ── Add a new process to the list ──────────────────────────
  // Generates a unique id (timestamp), picks the next colour, and
  // appends a new process with default values to the list.
  const addProcess = () => {
    // Determine colour by cycling through the PROCESS_COLORS array
    const color = PROCESS_COLORS[processes.length % PROCESS_COLORS.length];

    setProcesses(prev => [
      ...prev,                           // Keep all existing processes
      {
        id:       Date.now(),            // Unique numeric id from current timestamp
        name:     `P${prev.length + 1}`, // Auto-name: P5, P6, etc.
        arrival:  0,                     // Default arrival time
        burst:    4,                     // Default burst time
        priority: 1,                     // Default priority (highest)
        color,                           // Assigned colour from cycle
      },
    ]);
  };

  // ── Remove a process by id ─────────────────────────────────
  const removeProcess = (id) => {
    // Filter out the process whose id matches the one being deleted
    setProcesses(prev => prev.filter(p => p.id !== id));
  };

  // ── Update a single field of a single process ──────────────
  // Handles both text fields (name) and numeric fields.
  const updateProcess = (id, field, rawValue) => {
    // For the "name" field, keep it as-is (string)
    // For numeric fields, parse and enforce minimum values:
    //   arrival  >= 0 (can arrive at time 0)
    //   burst    >= 1 (must have at least 1 unit of work)
    //   priority >= 1 (lowest priority number is 1)
    const value =
      field === "name"
        ? rawValue                                      // String — no conversion
        : Math.max(field === "arrival" ? 0 : 1,        // Minimum value
            parseInt(rawValue) || 0);                   // Parse int, default 0

    // Map over processes — update the matching one, keep others unchanged
    setProcesses(prev =>
      prev.map(p => p.id === id ? { ...p, [field]: value } : p)
    );
  };

  // ── Render ────────────────────────────────────────────────
  return (
    <aside className="cp">

      {/* ── Section 1: Algorithm Selector ── */}
      <section className="cbox">
        {/* Section header with numbered tag */}
        <div className="cbhdr">
          <span className="ctag">01</span>
          <span className="cttl">ALGORITHM</span>
        </div>

        {/* 3×2 grid of algorithm buttons */}
        <div className="agrid">
          {ALGORITHMS.map(algo => (
            <button
              key={algo.id}
              title={algo.n}                                     /* Tooltip with full name */
              className={`abtn${algorithm === algo.id ? " on" : ""}`} /* "on" = active state */
              onClick={() => setAlgorithm(algo.id)}              /* Update selected algo */
            >
              <span className="as">{algo.s}</span> {/* Short label e.g. "FCFS" */}
              <span className="an">{algo.n}</span> {/* Full name as sub-label */}
            </button>
          ))}
        </div>

        {/* Quantum controls — only shown when Round Robin is selected */}
        {algorithm === "rr" && (
          <div className="qrow">
            <span className="qlbl">TIME QUANTUM</span>
            <div className="qctl">
              {/* Decrement button — clamp minimum to 1 */}
              <button onClick={() => setQuantum(q => Math.max(1, q - 1))}>−</button>
              {/* Display current quantum value */}
              <span>{quantum}</span>
              {/* Increment button — clamp maximum to 20 */}
              <button onClick={() => setQuantum(q => Math.min(20, q + 1))}>+</button>
            </div>
          </div>
        )}
      </section>

      {/* ── Section 2: Process Table ── */}
      <section className="cbox cbox-flex">
        {/* Section header with process count badge */}
        <div className="cbhdr">
          <span className="ctag">02</span>
          <span className="cttl">PROCESSES</span>
          <span className="ccnt">{processes.length}</span> {/* Live count */}
        </div>

        {/* Scrollable table area — flex-grows to fill remaining sidebar height */}
        <div className="pscroll">
          <table className="ptbl">
            <thead>
              <tr>
                <th></th>        {/* Colour dot column */}
                <th>NAME</th>    {/* Process name */}
                <th>ARR</th>     {/* Arrival time */}
                <th>BURST</th>   {/* CPU burst time */}
                <th>PRI</th>     {/* Priority (lower = higher priority) */}
                <th></th>        {/* Delete button column */}
              </tr>
            </thead>
            <tbody>
              {/* Empty state row — shown when no processes exist */}
              {processes.length === 0 && (
                <tr>
                  <td colSpan="6" className="pempty">
                    No processes yet — add one below
                  </td>
                </tr>
              )}

              {/* Render one editable row per process */}
              {processes.map(p => (
                <tr key={p.id} className="prow">

                  {/* Colour indicator dot — unique colour for each process */}
                  <td>
                    <span
                      className="pdot"
                      style={{
                        background: p.color,
                        boxShadow: `0 0 6px ${p.color}`, /* Matching glow */
                      }}
                    />
                  </td>

                  {/* Editable process name — styled in the process's colour */}
                  <td>
                    <input
                      className="pi pn"
                      style={{ color: p.color }} /* Match dot colour */
                      value={p.name}
                      maxLength={5}              /* Max 5 chars e.g. "P1234" */
                      onChange={e => updateProcess(p.id, "name", e.target.value)}
                    />
                  </td>

                  {/* Editable arrival time — numeric, min 0 */}
                  <td>
                    <input
                      className="pi"
                      type="number"
                      min="0"
                      value={p.arrival}
                      onChange={e => updateProcess(p.id, "arrival", e.target.value)}
                    />
                  </td>

                  {/* Editable burst time — numeric, min 1 */}
                  <td>
                    <input
                      className="pi"
                      type="number"
                      min="1"
                      value={p.burst}
                      onChange={e => updateProcess(p.id, "burst", e.target.value)}
                    />
                  </td>

                  {/* Editable priority — numeric, min 1 (lower = higher priority) */}
                  <td>
                    <input
                      className="pi"
                      type="number"
                      min="1"
                      value={p.priority}
                      onChange={e => updateProcess(p.id, "priority", e.target.value)}
                    />
                  </td>

                  {/* Delete button — removes this process from the list */}
                  <td>
                    <button
                      className="pdel"
                      onClick={() => removeProcess(p.id)}
                    >
                      ✕
                    </button>
                  </td>

                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Add Process button — appends a new row with defaults */}
        <button className="addp" onClick={addProcess}>
          ＋ ADD PROCESS
        </button>
      </section>

      {/* ── Section 3: Action Buttons ── */}
      <div className="acts">
        {/* Run simulation — calls App.js handleSimulate */}
        <button className="run" onClick={onSimulate}>▶ SIMULATE</button>
        {/* Reset everything to defaults — calls App.js handleReset */}
        <button className="rst" onClick={onReset}>↺ RESET</button>
      </div>

    </aside>
  );
}
