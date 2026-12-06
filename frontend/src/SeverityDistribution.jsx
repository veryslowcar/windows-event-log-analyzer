import React, { useMemo } from "react";

const SEVERITY_CATEGORIES = [
  { key: "critical", label: "Critical", color: "#a43838" },
  { key: "error", label: "Error", color: "#c45b42" },
  { key: "warning", label: "Warning", color: "#8a5a10" },
  { key: "information", label: "Information", color: "#276047" },
  { key: "success", label: "Success", color: "#3d805c" },
  { key: "other", label: "Other / unknown", color: "#4268d8" },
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
    <div className="dashboard-overview" role="group" aria-label="Event totals and severity distribution">
      <div
        className="dashboard-donut"
        role="img"
        aria-label={`Severity distribution across ${total.toLocaleString()} events: ${distributionLabel}`}
        style={{
          background: total
            ? `conic-gradient(${gradientStops.join(", ")})`
            : "conic-gradient(#e8ebf2 0% 100%)",
        }}
      >
        <div className="dashboard-donut-center">
          <span>Total events</span>
          <strong>{total.toLocaleString()}</strong>
        </div>
      </div>
      <div className="dashboard-stat-list">
        {segments
          .filter(({ key, count }) => count > 0 || ALWAYS_VISIBLE_SEVERITIES.includes(key))
          .map(({ key, label, count, percentage }) => (
            <div className={`dashboard-stat-row ${key}-stat`} key={key}>
              <span className="dashboard-stat-swatch" aria-hidden="true" />
              <span>{label}</span>
              <span className="dashboard-stat-percentage">{percentage}%</span>
              <strong>{count.toLocaleString()}</strong>
            </div>
          ))}
        {!total && <p className="dashboard-stat-empty">No events match the current filters.</p>}
      </div>
    </div>
  );
}
