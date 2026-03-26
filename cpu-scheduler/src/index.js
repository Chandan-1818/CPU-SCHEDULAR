// ─── React Entry Point ────────────────────────────────────────────────────────
// This file is the very first JavaScript file that runs in the browser.
// Its only job is to mount the React application onto the HTML page.

// Import the core React library — required for JSX to work
import React from "react";

// Import ReactDOM which handles rendering React components into the real DOM
import ReactDOM from "react-dom/client";

// Import the global CSS file that sets CSS variables, fonts, and base styles
import "./index.css";

// Import the root App component which contains the entire application tree
import App from "./App";

// Create a React root attached to the <div id="root"> element in index.html
// createRoot is the modern React 18 API (replaces the old ReactDOM.render)
const root = ReactDOM.createRoot(document.getElementById("root"));

// Render the <App /> component tree into the root DOM node
root.render(<App />);
