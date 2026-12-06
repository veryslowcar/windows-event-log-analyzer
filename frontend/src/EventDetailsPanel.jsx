import React from "react";

export default function EventDetailsPanel({ event, formatTimestamp, onBack }) {
  const severity = event.severity || "Unknown";

  return (
    <section className="event-detail-view" aria-labelledby="event-detail-heading">
      <button className="event-detail-back" type="button" onClick={onBack}>
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="m14.5 5-7 7 7 7M8 12h12" />
        </svg>
        <span>Back to event table</span>
      </button>

      <div className="event-detail-card">
        <header className="event-detail-header">
          <div>
            <span className="eyebrow">EVENT DETAILS</span>
            <h3 id="event-detail-heading">
              Event <span className="technical-value">{event.event_id ?? "—"}</span>
            </h3>
          </div>
        </header>

        <dl className="event-detail-fields">
          <div className="event-detail-field">
            <dt>Event ID</dt>
            <dd className="technical-value">{event.event_id ?? "—"}</dd>
          </div>
          <div className="event-detail-field">
            <dt>Timestamp</dt>
            <dd>
              {event.timestamp ? (
                <time className="technical-value" dateTime={event.timestamp}>
                  {formatTimestamp ? formatTimestamp(event.timestamp) : event.timestamp}
                </time>
              ) : (
                "—"
              )}
            </dd>
          </div>
          <div className="event-detail-field">
            <dt>Source</dt>
            <dd>{event.source || "—"}</dd>
          </div>
          <div className="event-detail-field">
            <dt>Severity</dt>
            <dd><span className={`severity-badge ${severity.toLowerCase()}`}>{severity}</span></dd>
          </div>
          {event.channel && (
            <div className="event-detail-field">
              <dt>Channel</dt>
              <dd>{event.channel}</dd>
            </div>
          )}
          {event.task_category && (
            <div className="event-detail-field">
              <dt>Task category</dt>
              <dd>{event.task_category}</dd>
            </div>
          )}
        </dl>

        <section className="event-message-panel" aria-labelledby="event-message-heading">
          <h4 id="event-message-heading">Event message</h4>
          <p>{event.message || "No message is available for this event."}</p>
        </section>
      </div>
    </section>
  );
}
