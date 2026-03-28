// ============================================================
//  algorithms.js  —  CPU Scheduling Algorithms (Pure JavaScript)
//
//  Contains implementations of 6 classical CPU scheduling
//  algorithms plus a metrics calculator.
//
//  Every function receives an array of process objects and
//  returns: { tl: timeline[], res: result[] }
//
//  timeline item shape : { pid, start, end, color }
//  result item shape   : { ...process, st, ft, tat, wt, rt }
//
//  Where:
//    pid   = process name or "IDLE"
//    start = time unit when this segment began
//    end   = time unit when this segment finished
//    st    = start time of process (first CPU access)
//    ft    = finish time of process
//    tat   = turnaround time  = ft - arrival
//    wt    = waiting time     = tat - burst
//    rt    = response time    = st - arrival
// ============================================================

// ── Public API ───────────────────────────────────────────────
// runAlgorithm is the single entry-point exported to App.js.
// It dispatches to the correct algorithm based on the algo key.
export function runAlgorithm(algo, processes, quantum = 2) {
  // Deep-clone all process objects so original state is never mutated
  const p = processes.map(x => ({ ...x }));

  // Route to the correct algorithm function
  switch (algo) {
    case "fcfs":        return fcfs(p);            // First Come First Served
    case "sjf":         return sjf(p);             // Shortest Job First (non-preemptive)
    case "srtf":        return srtf(p);            // Shortest Remaining Time First
    case "rr":          return rr(p, quantum);     // Round Robin with time quantum
    case "priority":    return priNP(p);           // Priority Non-Preemptive
    case "priority_p":  return priP(p);            // Priority Preemptive
    default:            return fcfs(p);            // Fallback to FCFS if unknown key
  }
}

// ── Internal Helper ──────────────────────────────────────────
// Creates an IDLE timeline segment between two time points.
// Used whenever the CPU has no process to run.
const makeIdle = (start, end) => ({
  pid: "IDLE",   // Special sentinel value — not a real process
  start,         // When idle period started
  end,           // When idle period ended
  color: null,   // No colour — rendered as a hatched pattern in GanttChart
});

// ─────────────────────────────────────────────────────────────
//  ALGORITHM 1: FCFS — First Come First Served
//  Processes are executed in the order they arrive.
//  Non-preemptive: once started, a process runs to completion.
// ─────────────────────────────────────────────────────────────
function fcfs(procs) {
  // Sort all processes by arrival time ascending
  // If two processes arrive at the same time, break ties by process ID
  const sorted = [...procs].sort((a, b) => a.arrival - b.arrival || a.id - b.id);

  const tl  = []; // Timeline array — records each CPU segment
  const res = []; // Result array — per-process computed metrics
  let t = 0;      // Current simulation time (clock)

  // Process each job in arrival order
  for (const p of sorted) {
    // If CPU is idle between last finish and this process's arrival, add IDLE block
    if (t < p.arrival) {
      tl.push(makeIdle(t, p.arrival)); // CPU was idle during this gap
      t = p.arrival;                   // Jump clock to when this process arrives
    }

    const start = t;      // Record when this process starts running
    t += p.burst;         // Advance clock by the full burst time (non-preemptive)

    // Add this process's execution block to the Gantt timeline
    tl.push({ pid: p.name, start, end: t, color: p.color });

    // Compute and store per-process scheduling metrics
    res.push({
      ...p,                          // Spread all original process fields
      st:  start,                    // Start time
      ft:  t,                        // Finish time
      tat: t - p.arrival,            // Turnaround = finish - arrival
      wt:  start - p.arrival,        // Waiting = start - arrival (no preemption)
      rt:  start - p.arrival,        // Response = start - arrival (same as wt for FCFS)
    });
  }

  return { tl, res }; // Return both timeline and per-process results
}

// ─────────────────────────────────────────────────────────────
//  ALGORITHM 2: SJF — Shortest Job First (Non-Preemptive)
//  Among all processes that have arrived, pick the one with
//  the shortest burst time. Once started, runs to completion.
// ─────────────────────────────────────────────────────────────
function sjf(procs) {
  const done = new Set(); // Set of process IDs that have finished
  const tl   = [];        // Gantt timeline segments
  const res  = [];        // Per-process result records
  let t = 0;              // Current simulation clock

  // Continue until every process has been scheduled
  while (done.size < procs.length) {

    // Find all processes that have arrived AND have not yet finished
    const available = procs.filter(p => !done.has(p.id) && p.arrival <= t);

    // If no process is ready, CPU is idle — jump to the next arrival
    if (!available.length) {
      // Find the process with the earliest arrival among remaining ones
      const next = procs
        .filter(p => !done.has(p.id))
        .sort((a, b) => a.arrival - b.arrival)[0];
      tl.push(makeIdle(t, next.arrival)); // Record IDLE gap in timeline
      t = next.arrival;                   // Fast-forward clock to next arrival
      continue;                           // Re-evaluate available processes
    }

    // From available processes, select the one with the shortest burst
    // Ties are broken by arrival time (earlier arrival wins)
    const p = available.sort((a, b) => a.burst - b.burst || a.arrival - b.arrival)[0];

    const start = t;     // Record start time for this process
    t += p.burst;        // Run the entire burst — non-preemptive

    // Add execution block to Gantt chart data
    tl.push({ pid: p.name, start, end: t, color: p.color });

    // Mark this process as done so it won't be selected again
    done.add(p.id);

    // Store computed metrics for this process
    res.push({
      ...p,
      st:  start,
      ft:  t,
      tat: t - p.arrival,
      wt:  start - p.arrival,
      rt:  start - p.arrival, // Response = start time in non-preemptive scheduling
    });
  }

  return { tl, res };
}

// ─────────────────────────────────────────────────────────────
//  ALGORITHM 3: SRTF — Shortest Remaining Time First
//  Preemptive version of SJF. At every clock tick, the process
//  with the least remaining burst time gets the CPU. A running
//  process can be preempted if a shorter one arrives.
// ─────────────────────────────────────────────────────────────
function srtf(procs) {
  // Add tracking fields to each process:
  //   rem = remaining burst time (decremented each tick)
  //   fr  = first run time (when process first touched the CPU, for response time)
  const ps = procs.map(p => ({ ...p, rem: p.burst, fr: -1 }));

  const tl  = [];      // Gantt timeline segments
  const res = [];      // Per-process results

  // Variables for merging consecutive ticks of the same process into one block
  let t   = 0;         // Current clock tick
  let lp  = null;      // Last process name (for segment merging)
  let ls  = 0;         // Start of current merged segment
  let lc  = null;      // Colour of current segment

  // Run tick-by-tick until every process has rem === 0
  while (ps.some(p => p.rem > 0)) {

    // Collect processes that have arrived and still have remaining burst
    const available = ps.filter(p => p.rem > 0 && p.arrival <= t);

    // If no process is ready, mark CPU idle and advance one tick
    if (!available.length) {
      // If we were running something, flush that segment to the timeline
      if (lp !== "IDLE") {
        if (lp !== null) tl.push({ pid: lp, start: ls, end: t, color: lc });
        ls = t; lp = "IDLE"; lc = null; // Begin a new IDLE segment
      }
      t++;      // Advance clock one tick
      continue; // Check again next tick
    }

    // Select the process with the least remaining time (preemptive choice)
    // Break ties by earlier arrival, then by process ID
    const p = available.sort((a, b) => a.rem - b.rem || a.arrival - b.arrival)[0];

    // Record first time this process ever gets the CPU (used for response time)
    if (p.fr < 0) p.fr = t;

    // If a different process is now running, flush the previous segment
    if (lp !== p.name) {
      if (lp !== null) tl.push({ pid: lp, start: ls, end: t, color: lc });
      ls = t;       // New segment starts at current time
      lp = p.name;  // Update last-process tracker
      lc = p.color; // Update colour tracker
    }

    // Execute one tick of this process
    p.rem--; // Decrement remaining burst by one tick
    t++;     // Advance simulation clock by one tick

    // If this process has just finished (rem === 0), close its timeline block
    if (p.rem === 0) {
      tl.push({ pid: p.name, start: ls, end: t, color: p.color }); // Flush segment
      lp = null; ls = t; // Reset segment tracker — no process running now

      // Compute and store metrics for this completed process
      res.push({
        ...p,
        st:  p.fr,                    // Start = first time it ever ran
        ft:  t,                        // Finish = current clock
        tat: t - p.arrival,            // Turnaround = finish - arrival
        wt:  t - p.arrival - p.burst,  // Waiting = turnaround - burst
        rt:  p.fr - p.arrival,         // Response = first-run - arrival
      });
    }
  }

  return { tl, res };
}

// ─────────────────────────────────────────────────────────────
//  ALGORITHM 4: Round Robin (RR)
//  Each process gets a fixed time slice called the "quantum".
//  After the quantum expires, the process is put back in the
//  ready queue. This continues until all processes finish.
// ─────────────────────────────────────────────────────────────
function rr(procs, quantum) {
  // Add tracking fields to each process
  const ps = procs.map(p => ({ ...p, rem: p.burst, fr: -1 }));

  const done = new Set(); // Set of process IDs that have fully completed
  const queue = [];       // FIFO ready queue — holds references to process objects
  const inQ   = new Set();// Tracks which process IDs are currently in the queue

  const tl  = []; // Gantt timeline
  const res = []; // Per-process results
  let t = 0;      // Simulation clock

  // Sort processes by arrival time so we enqueue in correct order
  ps.sort((a, b) => a.arrival - b.arrival);

  // Enqueue all processes that arrive at time 0
  ps.forEach(p => {
    if (p.arrival === 0) {
      queue.push(p);    // Add to the back of the ready queue
      inQ.add(p.id);    // Mark as currently in queue
    }
  });

  // Continue scheduling until every process is done
  while (done.size < ps.length) {

    // Enqueue newly arrived processes that aren't in the queue or done
    ps.forEach(p => {
      if (p.arrival <= t && !inQ.has(p.id) && !done.has(p.id)) {
        queue.push(p);   // Add to ready queue
        inQ.add(p.id);   // Mark as queued
      }
    });

    // If queue is empty, the CPU is idle — advance to next arrival
    if (!queue.length) {
      const next = ps
        .filter(p => !done.has(p.id))
        .sort((a, b) => a.arrival - b.arrival)[0]; // Earliest un-done process
      tl.push(makeIdle(t, next.arrival)); // Log idle gap
      t = next.arrival;                   // Jump clock

      // Immediately enqueue processes that have arrived by the new time
      ps.forEach(p => {
        if (p.arrival <= t && !inQ.has(p.id) && !done.has(p.id)) {
          queue.push(p); inQ.add(p.id);
        }
      });
      continue; // Go back to start of loop
    }

    // Dequeue the front process (FIFO order)
    const p = queue.shift(); // Remove from front of queue
    inQ.delete(p.id);        // It's no longer "waiting in queue"

    // Record first CPU access for response-time calculation
    if (p.fr < 0) p.fr = t;

    // Execute for min(quantum, remaining) — the process may not need a full quantum
    const exec = Math.min(quantum, p.rem);

    // Log this execution slice to the Gantt timeline
    tl.push({ pid: p.name, start: t, end: t + exec, color: p.color });

    t     += exec; // Advance clock by the execution duration
    p.rem -= exec; // Reduce remaining burst by the executed amount

    // After this quantum, enqueue any processes that arrived during execution
    ps.forEach(np => {
      if (np.arrival <= t && !inQ.has(np.id) && !done.has(np.id) && np.id !== p.id) {
        queue.push(np); inQ.add(np.id);
      }
    });

    // If process still has remaining work, re-add it to the back of the queue
    if (p.rem > 0) {
      queue.push(p);  // Goes to the back (circular behaviour)
      inQ.add(p.id);
    } else {
      // Process is fully done — record results
      done.add(p.id);
      res.push({
        ...p,
        st:  p.fr,
        ft:  t,
        tat: t - p.arrival,
        wt:  t - p.arrival - p.burst, // wt = tat - burst
        rt:  p.fr - p.arrival,
      });
    }
  }

  return { tl, res };
}

// ─────────────────────────────────────────────────────────────
//  ALGORITHM 5: Priority Scheduling (Non-Preemptive)
//  Among all arrived processes, run the one with the highest
//  priority (lowest priority number = highest priority).
//  Once started, the process runs to completion.
// ─────────────────────────────────────────────────────────────
function priNP(procs) {
  const done = new Set(); // Tracks completed process IDs
  const tl   = [];        // Gantt chart timeline
  const res  = [];        // Per-process scheduling results
  let t = 0;              // Simulation clock

  while (done.size < procs.length) {

    // Find all processes that have arrived and are not yet completed
    const available = procs.filter(p => !done.has(p.id) && p.arrival <= t);

    // No available processes → CPU idle, jump to next arrival
    if (!available.length) {
      const next = procs
        .filter(p => !done.has(p.id))
        .sort((a, b) => a.arrival - b.arrival)[0];
      tl.push(makeIdle(t, next.arrival));
      t = next.arrival;
      continue;
    }

    // Choose the highest-priority process (lowest number = highest priority)
    // Ties broken by arrival time (earlier is preferred)
    const p = available.sort((a, b) => a.priority - b.priority || a.arrival - b.arrival)[0];

    const start = t;  // Record when this process starts
    t += p.burst;     // Run entire burst — non-preemptive

    // Add to Gantt timeline
    tl.push({ pid: p.name, start, end: t, color: p.color });

    // Mark as done and record its metrics
    done.add(p.id);
    res.push({
      ...p,
      st:  start,
      ft:  t,
      tat: t - p.arrival,
      wt:  start - p.arrival,
      rt:  start - p.arrival,
    });
  }

  return { tl, res };
}

// ─────────────────────────────────────────────────────────────
//  ALGORITHM 6: Priority Scheduling (Preemptive)
//  Like non-preemptive priority, but a running process can be
//  preempted if a higher-priority process arrives. Runs tick
//  by tick like SRTF, choosing the highest-priority each tick.
// ─────────────────────────────────────────────────────────────
function priP(procs) {
  // Add remaining burst and first-run tracking fields
  const ps = procs.map(p => ({ ...p, rem: p.burst, fr: -1 }));

  const tl  = [];    // Gantt timeline
  const res = [];    // Per-process results

  // Segment merging variables (same technique as SRTF)
  let t  = 0;        // Current clock tick
  let lp = null;     // Last segment's process name
  let ls = 0;        // Last segment's start time
  let lc = null;     // Last segment's colour

  while (ps.some(p => p.rem > 0)) {

    // Get all processes that have arrived and still need CPU time
    const available = ps.filter(p => p.rem > 0 && p.arrival <= t);

    // CPU idle case — advance clock and record idle segment
    if (!available.length) {
      if (lp !== "IDLE") {
        if (lp !== null) tl.push({ pid: lp, start: ls, end: t, color: lc });
        ls = t; lp = "IDLE"; lc = null;
      }
      t++;
      continue;
    }

    // Select the process with the highest priority (smallest priority number)
    // Ties broken by arrival time
    const p = available.sort((a, b) => a.priority - b.priority || a.arrival - b.arrival)[0];

    // Record first-run time for response time calculation
    if (p.fr < 0) p.fr = t;

    // If a different process now has priority, flush the old segment
    if (lp !== p.name) {
      if (lp !== null) tl.push({ pid: lp, start: ls, end: t, color: lc });
      ls = t; lp = p.name; lc = p.color; // Start tracking the new segment
    }

    // Execute one tick
    p.rem--;
    t++;

    // Process has just completed — close segment and record results
    if (p.rem === 0) {
      tl.push({ pid: p.name, start: ls, end: t, color: p.color });
      lp = null; ls = t; // Reset segment tracker

      res.push({
        ...p,
        st:  p.fr,
        ft:  t,
        tat: t - p.arrival,
        wt:  t - p.arrival - p.burst,
        rt:  p.fr - p.arrival,
      });
    }
  }

  return { tl, res };
}

// ─────────────────────────────────────────────────────────────
//  METRICS CALCULATOR
//  Takes the per-process results and timeline, computes four
//  aggregate performance indicators for the metrics dashboard.
// ─────────────────────────────────────────────────────────────
export function calcMetrics(res, tl) {
  // Guard against empty results — return zeroes rather than NaN
  if (!res.length) return { avgTAT: 0, avgWT: 0, cpuUtil: 0, throughput: 0 };

  const n = res.length; // Total number of processes scheduled

  // Average Turnaround Time — mean of (finish - arrival) across all processes
  const avgTAT = res.reduce((sum, p) => sum + p.tat, 0) / n;

  // Average Waiting Time — mean of (turnaround - burst) across all processes
  const avgWT  = res.reduce((sum, p) => sum + p.wt,  0) / n;

  // Total simulation time span (from time 0 to last timeline segment end)
  const totalTime = tl.at(-1)?.end ?? 1; // Use 1 as fallback to avoid div-by-zero

  // Total time the CPU was actually running a real process (not idle)
  const busyTime = tl
    .filter(seg => seg.pid !== "IDLE")               // Exclude idle segments
    .reduce((sum, seg) => sum + (seg.end - seg.start), 0); // Sum durations

  // CPU Utilisation = busy / total * 100 — expressed as a percentage
  const cpuUtil = (busyTime / totalTime) * 100;

  // Throughput = processes completed per unit of time
  const throughput = n / totalTime;

  // Return all metrics rounded to sensible decimal places
  return {
    avgTAT:    +avgTAT.toFixed(2),    // 2 decimal places
    avgWT:     +avgWT.toFixed(2),     // 2 decimal places
    cpuUtil:   +cpuUtil.toFixed(1),   // 1 decimal place (percentage)
    throughput:+throughput.toFixed(3),// 3 decimal places (small value)
  };
}
