import React, { useMemo } from "react";

const SEVERITY_CATEGORIES = [
  { key: "critical", label: "Critical", color: "var(--severity-critical)" },
  { key: "error", label: "Error", color: "var(--severity-error)" },
  { key: "warning", label: "Warning", color: "var(--severity-warning)" },
  { key: "information", label: "Information", color: "var(--severity-information)" },
  { key: "success", label: "Success", color: "var(--severity-success)" },
  { key: "other", label: "Other / unknown", color: "var(--severity-other)" },
];
const ALWAYS_VISIBLE_SEVERITIES = ["error", "warning", "information"];

function getSeverityKey(severity) {
  const normalized = severity?.toLowerCase();
  return SEVERITY_CATEGORIES.some(({ key }) => key === normalized) ? normalized : "other";
}

export default function SeverityDistribution({ events }) {
  const counts = useMemo(() => {
    const result = Object.fromEntries(SEVERITY_CATEGORIES.map(({ key }) => [key, 0]));
    events.forEach((event) => {
      result[getSeverityKey(event.severity)] += 1;
    });
    return result;
  }, [events]);

  const total = events.length;
  const segments = SEVERITY_CATEGORIES.map(({ key, label, color }) => ({
    key,
    label,
    color,
    count: counts[key],
    percentage: total ? Math.round((counts[key] / total) * 100) : 0,
  }));
  let position = 0;
  const gradientStops = segments.map(({ count, color }) => {
    const start = position;
    position += total ? (count / total) * 100 : 0;
    return `${color} ${start}% ${position}%`;
  });
  const distributionLabel = segments
    .map(({ label, count }) => `${count.toLocaleString()} ${label}`)
    .join(", ");

  return (
    <div className="severity-visual">
      <div
        className={`severity-donut ${total ? "" : "is-empty"}`}
        role="img"
        aria-label={`Severity distribution across ${total.toLocaleString()} events: ${distributionLabel}`}
        style={total ? { background: `conic-gradient(${gradientStops.join(", ")})` } : undefined}
      >
        <div className="severity-donut-center">
          <strong>{total.toLocaleString()}</strong>
          <span>events</span>
        </div>
      </div>
      <ul className="severity-legend">
        {segments
          .filter(({ key, count }) => count > 0 || ALWAYS_VISIBLE_SEVERITIES.includes(key))
          .map(({ key, label, count, percentage }) => (
            <li key={key}>
              <span className={`severity-legend-swatch severity-${key}`} aria-hidden="true" />
              <span className="severity-legend-label">{label}</span>
              <strong>{count.toLocaleString()}</strong>
              <span className="severity-legend-percent">{percentage}%</span>
            </li>
          ))}
        {!total && <li className="severity-legend-empty">No events match the current filters.</li>}
      </ul>
    </div>
  );
}
