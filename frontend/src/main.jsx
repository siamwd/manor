import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";

// Hide any image that fails to load (missing media file) instead of showing
// the browser's broken-image icon and alt text; the cream placeholder behind it remains.
document.addEventListener(
  "error",
  (e) => {
    const el = e.target;
    if (el instanceof HTMLImageElement) el.style.visibility = "hidden";
  },
  true,
);
document.addEventListener(
  "load",
  (e) => {
    const el = e.target;
    if (el instanceof HTMLImageElement && el.style.visibility === "hidden") el.style.visibility = "";
  },
  true,
);

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
