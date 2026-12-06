import React, { useMemo } from "react";
import SeverityDistribution from "./SeverityDistribution.jsx";

function getSeverityKey(severity) {
  const normalized = severity?.toLowerCase();
  return ["critical", "error", "warning", "information", "success"].includes(normalized)
    ? normalized
    : "other";
}

function formatActivityDate(day) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${day}T00:00:00Z`));
}

function ActivityChart({ events }) {
  const activity = useMemo(() => {
    const dailyCounts = new Map();
    events.forEach((event) => {
      const day = event.timestamp?.slice(0, 10);
      if (day && /^\d{4}-\d{2}-\d{2}$/.test(day)) {
        dailyCounts.set(day, (dailyCounts.get(day) ?? 0) + 1);
      }
    });

    return [...dailyCounts.entries()]
      .sort(([firstDay], [secondDay]) => firstDay.localeCompare(secondDay))
      .slice(-7);
  }, [events]);

  if (!activity.length) {
    return (
      <div className="chart-empty-state">
        <span className="chart-empty-mark" aria-hidden="true">—</span>
        <p>No timestamped events to chart.</p>
        <span>Events without a readable timestamp are still available in Event Logs.</span>
      </div>
    );
  }

  const maxCount = Math.max(...activity.map(([, count]) => count));
  const chartLeft = 42;
  const chartRight = 718;
  const chartTop = 18;
  const chartBottom = 148;
  const points = activity.map(([day, count], index) => {
    const x = activity.length === 1
      ? (chartLeft + chartRight) / 2
      : chartLeft + index * ((chartRight - chartLeft) / (activity.length - 1));
    const y = chartBottom - (count / maxCount) * (chartBottom - chartTop);
    return { day, count, x, y };
  });
  const linePath = points.map(({ x, y }, index) => `${index ? "L" : "M"} ${x} ${y}`).join(" ");
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${chartBottom} L ${points[0].x} ${chartBottom} Z`;

  return (
    <div className="activity-chart">
      <svg
        className="activity-chart-svg"
        viewBox="0 0 760 190"
        role="img"
        aria-label={`Event activity across ${activity.length} day${activity.length === 1 ? "" : "s"}`}
      >
        {[0, 1, 2].map((line) => {
          const y = chartTop + line * ((chartBottom - chartTop) / 2);
          return <line className="activity-grid-line" key={line} x1="30" x2="730" y1={y} y2={y} />;
        })}
        <path className="activity-area" d={areaPath} />
        <path className="activity-line" d={linePath} />
        {points.map(({ day, count, x, y }) => (
          <circle
            className="activity-point"
            key={day}
            cx={x}
            cy={y}
            r="4"
            aria-label={`${count} events on ${formatActivityDate(day)}`}
          >
            <title>{`${formatActivityDate(day)}: ${count} event${count === 1 ? "" : "s"}`}</title>
          </circle>
        ))}
      </svg>
      <div className="activity-chart-labels" style={{ "--activity-points": activity.length }}>
        {points.map(({ day, count }) => (
          <div className="activity-chart-label" key={day}>
            <span>{formatActivityDate(day)}</span>
            <strong>{count.toLocaleString()}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}

function RecentEvents({ events, formatTimestamp }) {
  const recentEvents = useMemo(
    () => events
      .map((event, index) => ({ event, index, time: Date.parse(event.timestamp ?? "") }))
      .sort((first, second) => {
        if (Number.isNaN(first.time)) return Number.isNaN(second.time) ? first.index - second.index : 1;
        if (Number.isNaN(second.time)) return -1;
        return second.time - first.time;
      })
      .slice(0, 5)
      .map(({ event }) => event),
    [events],
  );

  if (!recentEvents.length) {
    return <p className="recent-events-empty">No events match the current filters.</p>;
  }

  return (
    <div className="recent-events-list">
      {recentEvents.map((event, index) => {
        const severityKey = getSeverityKey(event.severity);
        return (
          <article className="recent-event" key={`${event.timestamp ?? "unknown"}-${event.event_id ?? index}-${index}`}>
            <span className={`severity-indicator severity-${severityKey}`} aria-hidden="true" />
            <div className="recent-event-main">
              <div className="recent-event-title">
                <span className="technical-value">Event {event.event_id ?? "—"}</span>
                <span className={`severity-pill severity-${severityKey}`}>{event.severity || "Unknown"}</span>
              </div>
              <p>{event.source || "Unknown source"}</p>
              {event.message && <span className="recent-event-message">{event.message}</span>}
            </div>
            <time className="recent-event-time">
              {event.timestamp ? formatTimestamp(event.timestamp) : "Time unavailable"}
            </time>
          </article>
        );
      })}
    </div>
  );
}

export default function DashboardOverview({ events, totalEvents, formatTimestamp, onViewAll }) {
  const counts = useMemo(() => {
    const result = { critical: 0, error: 0, warning: 0, information: 0 };
    events.forEach((event) => {
      const severity = event.severity?.toLowerCase();
      if (Object.prototype.hasOwnProperty.call(result, severity)) {
        result[severity] += 1;
      }
    });
    return result;
  }, [events]);

  const cards = [
    { label: "Total Events", value: totalEvents, key: "total", detail: `${events.length.toLocaleString()} in current view` },
    { label: "Critical", value: counts.critical, key: "critical", detail: "Immediate attention" },
    { label: "Errors", value: counts.error, key: "error", detail: "Failed operations" },
    { label: "Warnings", value: counts.warning, key: "warning", detail: "Potential issues" },
    { label: "Information", value: counts.information, key: "information", detail: "Routine activity" },
  ];

  return (
    <section className="overview-section" id="overview" aria-labelledby="overview-heading">
      <div className="section-title-row">
        <div>
          <span className="section-kicker">OVERVIEW</span>
          <h2 id="overview-heading">Log activity</h2>
          <p>Total includes the full log; severity and activity use the current filters.</p>
        </div>
      </div>

      <div className="overview-metrics">
        {cards.map((card) => (
          <article className={`metric-card metric-${card.key}`} key={card.key}>
            <span className="metric-label">{card.label}</span>
            <strong className="metric-value">{card.value.toLocaleString()}</strong>
            <span className="metric-detail">{card.detail}</span>
          </article>
        ))}
      </div>

      <div className="overview-panels">
        <section className="panel activity-panel" aria-labelledby="activity-heading">
          <div className="panel-heading">
            <div>
              <h3 id="activity-heading">Event activity</h3>
              <p>Daily volume, grouped by the event timestamp&apos;s UTC date</p>
            </div>
            <span className="panel-context">{events.length.toLocaleString()} events</span>
          </div>
          <ActivityChart events={events} />
        </section>

        <section className="panel severity-panel" aria-labelledby="severity-heading">
          <div className="panel-heading">
            <div>
              <h3 id="severity-heading">Severity distribution</h3>
              <p>Breakdown of events by level</p>
            </div>
          </div>
          <SeverityDistribution events={events} />
        </section>
      </div>

      <section className="panel recent-events-panel" aria-labelledby="recent-events-heading">
        <div className="panel-heading">
          <div>
            <h3 id="recent-events-heading">Recent events</h3>
            <p>Latest records in the current view</p>
          </div>
          <a className="panel-link" href="#event-logs" onClick={onViewAll}>
            View all events
          </a>
        </div>
        <RecentEvents events={events} formatTimestamp={formatTimestamp} />
      </section>
    </section>
  );
}
