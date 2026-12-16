const SVG_NS = "http://www.w3.org/2000/svg";

export function createHistoryIcon() {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add("btn-icon");

  const arc = document.createElementNS(SVG_NS, "path");
  arc.setAttribute("d", "M3.5 12a8.5 8.5 0 1 0 2.5-6");
  const arrow = document.createElementNS(SVG_NS, "polyline");
  arrow.setAttribute("points", "3.5 3 3.5 7 7.5 7");
  const hands = document.createElementNS(SVG_NS, "polyline");
  hands.setAttribute("points", "12 7.5 12 12 15 14");

  svg.append(arc, arrow, hands);
  return svg;
}
