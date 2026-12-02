import React from "react";
import * as L from "lucide-react";
const pascal = (n) => n.split("-").map((p) => p[0].toUpperCase() + p.slice(1)).join("");
export default function Icon({ name, className }) {
  const C = L[pascal(name)];
  return C ? <C className={className} /> : null;
}
