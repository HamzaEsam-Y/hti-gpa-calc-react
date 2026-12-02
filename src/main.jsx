import React, { useEffect } from "react";
import { createRoot } from "react-dom/client";
import markup from "./markup.html?raw";
import { loadLegacy } from "./loadLegacy.js";

function App() {
  useEffect(() => { loadLegacy(); }, []);
  return <div className="contents" dangerouslySetInnerHTML={{ __html: markup }} />;
}
createRoot(document.getElementById("root")).render(<App />);
