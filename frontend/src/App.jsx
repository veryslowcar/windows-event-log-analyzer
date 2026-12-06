import React, { useEffect, useMemo, useRef, useState } from "react";
import DashboardOverview from "./DashboardOverview.jsx";
import EventDetailsPanel from "./EventDetailsPanel.jsx";

const EVENTS_PER_PAGE = 100;
const LONG_MESSAGE_THRESHOLD = 240;
const FILTERABLE_SEVERITIES = ["Error", "Warning", "Information"];

function formatEventTimestamp(timestamp) {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) {
    return timestamp;
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function NavigationIcon({ name }) {
  if (name === "overview") {
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
        <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
        <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
        <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
      </svg>
    );
  }

  if (name === "events") {
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M8 6h12M8 12h12M8 18h12M3.5 6h.01M3.5 12h.01M3.5 18h.01" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 15V4m0 0L8 8m4-4 4 4M5 14v5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-5" />
    </svg>
  );
}

function App() {
  const fileInput = useRef(null);
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState(null);
  const [summary, setSummary] = useState(null);
  const [uploadedLogs, setUploadedLogs] = useState([]);
  const [currentPage, setCurrentPage] = useState("upload");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [eventPage, setEventPage] = useState(0);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [activeNav, setActiveNav] = useState("import");
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [searchFilter, setSearchFilter] = useState("");
  const [eventIdFilter, setEventIdFilter] = useState("");
  const [sourceFilter, setSourceFilter] = useState("");
  const [startDateFilter, setStartDateFilter] = useState("");
  const [endDateFilter, setEndDateFilter] = useState("");
  const [selectedSeverityFilters, setSelectedSeverityFilters] = useState([]);

  useEffect(() => {
    function syncPage() {
      const isDashboard = window.location.pathname === "/dashboard";
      if (isDashboard && !summary) {
        window.history.replaceState(null, "", "/");
        setCurrentPage("upload");
        return;
      }

      setCurrentPage(isDashboard ? "dashboard" : "upload");
      if (!isDashboard) {
        setMessage(null);
      }
    }

    window.addEventListener("popstate", syncPage);
    syncPage();
    return () => window.removeEventListener("popstate", syncPage);
  }, [summary]);

  const sourceOptions = useMemo(() => {
    if (!summary) {
      return [];
    }

    return [...new Set(summary.events.map((event) => event.source).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b));
  }, [summary]);

  const filteredEvents = useMemo(() => {
    if (!summary) {
      return [];
    }

    const eventIdFilterValue = eventIdFilter.trim();
    const searchTerms = searchFilter.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);

    return summary.events.filter((event) => {
      if (eventIdFilterValue && String(event.event_id ?? "") !== eventIdFilterValue) {
        return false;
      }
      if (searchTerms.length) {
        const searchableValues = [
          event.event_id,
          event.source,
          event.severity,
          event.channel,
          event.task_category,
          event.description,
          event.message,
        ].map((value) => String(value ?? "").toLocaleLowerCase());
        if (!searchTerms.every((term) => searchableValues.some((value) => value.includes(term)))) {
          return false;
        }
      }
      if (sourceFilter && event.source !== sourceFilter) {
        return false;
      }
      if (selectedSeverityFilters.length && !selectedSeverityFilters.includes(event.severity)) {
        return false;
      }

      const timestamp = event.timestamp;
      if ((startDateFilter || endDateFilter) && !timestamp) {
        return false;
      }
      if (timestamp) {
        const dateMatch = timestamp.match(/^(\d{4}-\d{2}-\d{2})/);
        const eventDate = dateMatch ? dateMatch[1] : null;
        if (eventDate) {
          if (startDateFilter && eventDate < startDateFilter) {
            return false;
          }
          if (endDateFilter && eventDate > endDateFilter) {
            return false;
          }
        } else if (startDateFilter || endDateFilter) {
          return false;
        }
      }

      return true;
    });
  }, [summary, searchFilter, eventIdFilter, sourceFilter, startDateFilter, endDateFilter, selectedSeverityFilters]);

  const pageCount = Math.ceil(filteredEvents.length / EVENTS_PER_PAGE);
  const pageStart = eventPage * EVENTS_PER_PAGE;
  const visibleEvents = filteredEvents.slice(pageStart, pageStart + EVENTS_PER_PAGE);
  const eventLogType = useMemo(() => {
    if (!summary) {
      return null;
    }

    const channels = [...new Set(
      summary.events.map((event) => event.channel?.toLowerCase()).filter(Boolean),
    )];
    return channels.length === 1 ? channels[0] : null;
  }, [summary]);
  const isKnownEventLog = ["application", "security", "setup", "system"].includes(eventLogType);
  const isSecurityLog = eventLogType === "security";
  const pageTitle = currentPage === "dashboard"
    ? activeNav === "events" ? "Event Logs" : activeNav === "import" ? "Import Logs" : "Overview"
    : "Import Logs";

  function resetFilters() {
    setSelectedEvent(null);
    setSearchFilter("");
    setEventIdFilter("");
    setSourceFilter("");
    setStartDateFilter("");
    setEndDateFilter("");
    setSelectedSeverityFilters([]);
    setEventPage(0);
  }

  function toggleSeverityFilter(severity) {
    setSelectedEvent(null);
    setSelectedSeverityFilters((selected) => (
      selected.includes(severity)
        ? selected.filter((item) => item !== severity)
        : [...selected, severity]
    ));
    setEventPage(0);
  }

  function changeFilter(setFilter) {
    return (event) => {
      setSelectedEvent(null);
      setFilter(event.target.value);
      setEventPage(0);
    };
  }

  function chooseFile(event) {
    setFile(event.target.files?.[0] ?? null);
    setMessage(null);
    setEventPage(0);
  }

  function handleFileDrop(event) {
    event.preventDefault();
    setIsDraggingFile(false);
    setFile(event.dataTransfer.files?.[0] ?? null);
    setMessage(null);
    setEventPage(0);
  }

  function scrollToImport() {
    setActiveNav("import");
    document.getElementById("import-log-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function selectUploadedLog(event) {
    const selectedLog = uploadedLogs.find((log) => log.upload_id === event.target.value);
    if (selectedLog) {
      setSummary(selectedLog);
      resetFilters();
      setMessage(null);
    }
  }

  async function uploadFile(event) {
    event.preventDefault();
    setMessage(null);

    if (!file) {
      setMessage({ type: "error", text: "Choose an .evtx file to continue." });
      return;
    }

    if (!file.name.toLowerCase().endsWith(".evtx")) {
      setMessage({ type: "error", text: "Unsupported file format. Please choose an .evtx file." });
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    setUploadProgress(0);
    setProcessing(false);
    setUploading(true);

    try {
      const result = await new Promise((resolve, reject) => {
        const request = new XMLHttpRequest();
        request.open("POST", "/api/upload");
        request.upload.addEventListener("progress", (progressEvent) => {
          if (progressEvent.lengthComputable) {
            setUploadProgress(Math.round((progressEvent.loaded / progressEvent.total) * 100));
          }
        });
        request.upload.addEventListener("load", () => setProcessing(true));
        request.addEventListener("load", () => {
          let response;
          try {
            response = JSON.parse(request.responseText);
          } catch {
            reject(new Error("The server returned an invalid upload response."));
            return;
          }

          if (request.status < 200 || request.status >= 300) {
            reject(new Error(response.error || "The file could not be processed."));
            return;
          }

          resolve(response);
        });
        request.addEventListener("error", () => {
          reject(new Error("The upload connection was interrupted. Check that the application is running and try again."));
        });
        request.addEventListener("abort", () => reject(new Error("The upload was cancelled.")));
        request.send(formData);
      });

      setUploadedLogs((logs) => [...logs, result]);
      setSummary(result);
      resetFilters();
      setMessage({
        type: "success",
        text: `${result.filename} processed. ${result.event_count} event${result.event_count === 1 ? "" : "s"} found.`,
      });
      if (window.location.pathname !== "/dashboard") {
        window.history.pushState(null, "", "/dashboard");
      }
      setCurrentPage("dashboard");
      setActiveNav("overview");
      setFile(null);
      if (fileInput.current) {
        fileInput.current.value = "";
      }
    } catch (error) {
      setMessage({
        type: "error",
        text: error instanceof Error ? error.message : "The file could not be uploaded.",
      });
    } finally {
      setUploading(false);
      setProcessing(false);
    }
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="/" aria-label="LogSentinel home">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M12 2.8 19 5.7v5.1c0 4.9-2.8 8.4-7 10.4-4.2-2-7-5.5-7-10.4V5.7l7-2.9Z" />
              <path d="m7.8 12.2 2.4-2.1 2.1 3.2 2-2.1h2" />
            </svg>
          </span>
          <span className="brand-wordmark"><span>Log</span><span>Sentinel</span></span>
        </a>
        <span className="brand-caption">SECURITY MONITORING</span>

        <div className="sidebar-divider" />
        <span className="sidebar-label">WORKSPACE</span>
        <nav className="side-nav" aria-label="Primary navigation">
          {summary && (
            <>
              <a
                className={`side-nav-link ${activeNav === "overview" ? "active" : ""}`}
                href="#overview"
                aria-current={activeNav === "overview" ? "page" : undefined}
                onClick={() => setActiveNav("overview")}
              >
                <NavigationIcon name="overview" />
                <span>Overview</span>
              </a>
              <a
                className={`side-nav-link ${activeNav === "events" ? "active" : ""}`}
                href="#event-logs"
                aria-current={activeNav === "events" ? "page" : undefined}
                onClick={() => setActiveNav("events")}
              >
                <NavigationIcon name="events" />
                <span>Event Logs</span>
              </a>
            </>
          )}
          <a
            className={`side-nav-link ${activeNav === "import" ? "active" : ""}`}
            href="#import-log-panel"
            aria-current={activeNav === "import" ? "page" : undefined}
            onClick={() => setActiveNav("import")}
          >
            <NavigationIcon name="import" />
            <span>Import Logs</span>
          </a>
        </nav>
        <div className="sidebar-footer">
          <span className="sidebar-footer-mark">LS</span>
          <span>Local log analysis</span>
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <div className="topbar-title">
            <span>LogSentinel</span>
            <span className="topbar-separator">/</span>
            <span className="topbar-page-title">{pageTitle}</span>
          </div>
          {currentPage === "dashboard" && (
            <button className="header-action" type="button" onClick={scrollToImport}>
              <NavigationIcon name="import" />
              <span>Import another log</span>
            </button>
          )}
        </header>

        <section className="content">
          {currentPage === "upload" && (
            <>
              <div className="intro">
                <span className="eyebrow">LOG WORKSPACE</span>
                <h1>Know what&apos;s happening in your logs.</h1>
                <p>Upload a Windows event log to explore its activity, severity, and key details in one place.</p>
              </div>

              <form className="upload-card" id="import-log-panel" onSubmit={uploadFile} noValidate>
                <div className="card-heading">
                  <div className="upload-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none">
                      <path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M5 14.5v4A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-4" />
                    </svg>
                  </div>
                  <div>
                    <h2>Upload an event log</h2>
                    <p>Select an .evtx file from your computer to get started.</p>
                  </div>
                </div>

                <label
                  className={`file-picker ${isDraggingFile ? "is-dragging" : ""}`}
                  htmlFor="event-log"
                  onDragOver={(event) => {
                    event.preventDefault();
                    setIsDraggingFile(true);
                  }}
                  onDragLeave={() => setIsDraggingFile(false)}
                  onDrop={handleFileDrop}
                >
                  <span className="upload-drop-icon" aria-hidden="true">
                    <NavigationIcon name="import" />
                  </span>
                  <span className="file-picker-copy">
                    <span className="file-name">{file ? file.name : "Drop an event log here"}</span>
                    <span className="file-picker-hint">{file ? "Ready to analyze" : "or browse files on your computer"}</span>
                  </span>
                  <span className="browse-button">Browse files</span>
                  <input
                    ref={fileInput}
                    id="event-log"
                    type="file"
                    accept=".evtx"
                    onChange={chooseFile}
                    disabled={uploading}
                    aria-describedby="file-guidance"
                  />
                </label>

                <div className="file-guidance" id="file-guidance">
                  <span>Supported format: .evtx</span>
                  <span>Maximum size: 100 MB</span>
                </div>

                {uploading && (
                  <div className="upload-progress" role="status" aria-live="polite">
                    <div className={`upload-progress-track ${processing ? "processing" : ""}`} aria-hidden="true">
                      <div
                        className="upload-progress-bar"
                        style={processing ? undefined : { width: `${uploadProgress}%` }}
                      />
                    </div>
                    <span>
                      {processing ? "Upload complete. Processing event records…" : `Uploading file… ${uploadProgress}%`}
                    </span>
                  </div>
                )}

                {message && (
                  <div className={`feedback ${message.type}`} role={message.type === "error" ? "alert" : "status"}>
                    {message.text}
                  </div>
                )}

                <button className="submit-button" type="submit" disabled={uploading}>
                  {uploading ? (
                    <>
                      <span className="spinner" aria-hidden="true" />
                      {processing ? "Processing log…" : `Uploading ${uploadProgress}%…`}
                    </>
                  ) : (
                    "Upload event log"
                  )}
                </button>
              </form>

              <p className="privacy-note">Files are kept in your application&apos;s local upload storage.</p>
            </>
          )}

          {currentPage === "dashboard" && summary && (
            <>
              <div className="dashboard-page-heading">
                <div>
                  <span className="eyebrow">ANALYSIS DASHBOARD</span>
                  <h1>Your log, at a glance.</h1>
                  <p>Explore the event mix, narrow the results, and inspect individual records.</p>
                </div>
              </div>

              <div className="dashboard-log-actions" id="import-log-panel">
                <div className="log-switcher">
                  <label htmlFor="uploaded-log-select">Uploaded logs ({uploadedLogs.length})</label>
                  <select
                    id="uploaded-log-select"
                    value={summary.upload_id}
                    onChange={selectUploadedLog}
                    aria-label="Select an uploaded log"
                  >
                    {uploadedLogs.map((log, index) => (
                      <option key={log.upload_id} value={log.upload_id}>
                        {index + 1}. {log.filename} — {log.event_count} events
                      </option>
                    ))}
                  </select>
                </div>
                <form className="dashboard-upload" onSubmit={uploadFile} noValidate>
                  <label className="dashboard-file-picker" htmlFor="event-log">
                    <span className="file-name">{file ? file.name : "Choose another .evtx file"}</span>
                    <span className="dashboard-browse-button">Browse</span>
                    <input
                      ref={fileInput}
                      id="event-log"
                      type="file"
                      accept=".evtx"
                      onChange={chooseFile}
                      disabled={uploading}
                      aria-label="Choose another EVTX file"
                    />
                  </label>
                  <button className="dashboard-upload-button" type="submit" disabled={uploading || !file}>
                    {uploading ? (
                      <>
                        <span className="spinner" aria-hidden="true" />
                        {processing ? "Processing log…" : `Uploading ${uploadProgress}%…`}
                      </>
                    ) : (
                      "Upload another log"
                    )}
                  </button>
                  {uploading && (
                    <div className="upload-progress" role="status" aria-live="polite">
                      <div className={`upload-progress-track ${processing ? "processing" : ""}`} aria-hidden="true">
                        <div
                          className="upload-progress-bar"
                          style={processing ? undefined : { width: `${uploadProgress}%` }}
                        />
                      </div>
                      <span>
                        {processing ? "Upload complete. Processing event records…" : `Uploading file… ${uploadProgress}%`}
                      </span>
                    </div>
                  )}
                  {message && (
                    <div className={`feedback ${message.type}`} role={message.type === "error" ? "alert" : "status"}>
                      {message.text}
                    </div>
                  )}
                </form>
              </div>

              <section className="event-filter-panel" aria-labelledby="event-filter-heading">
                <div className="event-filter-heading">
                  <div>
                    <span className="eyebrow">FILTER EVENTS</span>
                    <h2 id="event-filter-heading">Narrow down event records</h2>
                  </div>
                  <button
                    type="button"
                    className="clear-filters-button"
                    id="clear-filters"
                    onClick={resetFilters}
                    disabled={
                      !searchFilter
                      && !eventIdFilter
                      && !sourceFilter
                      && !startDateFilter
                      && !endDateFilter
                      && selectedSeverityFilters.length === 0
                    }
                  >
                    Clear filters
                  </button>
                </div>
                <div className="event-filter-grid">
                  <div className="event-filter-field search-filter-field">
                    <label htmlFor="event-search-filter">Search events</label>
                    <input
                      id="event-search-filter"
                      type="search"
                      value={searchFilter}
                      onChange={changeFilter(setSearchFilter)}
                      placeholder="Search descriptions and messages"
                    />
                  </div>
                  <div className="event-filter-field">
                    <label htmlFor="event-id-filter">Event ID</label>
                    <input
                      id="event-id-filter"
                      type="text"
                      inputMode="numeric"
                      value={eventIdFilter}
                      onChange={changeFilter(setEventIdFilter)}
                      placeholder="Example: 4624"
                    />
                  </div>
                  <div className="event-filter-field">
                    <label htmlFor="source-filter">Event source</label>
                    <select
                      id="source-filter"
                      value={sourceFilter}
                      onChange={changeFilter(setSourceFilter)}
                    >
                      <option value="">All sources</option>
                      {sourceOptions.map((source) => (
                        <option key={source} value={source}>{source}</option>
                      ))}
                    </select>
                  </div>
                  <div className="event-filter-field">
                    <label htmlFor="start-date-filter">Start date</label>
                    <input
                      id="start-date-filter"
                      type="date"
                      value={startDateFilter}
                      max={endDateFilter || undefined}
                      onChange={changeFilter(setStartDateFilter)}
                    />
                  </div>
                  <div className="event-filter-field">
                    <label htmlFor="end-date-filter">End date</label>
                    <input
                      id="end-date-filter"
                      type="date"
                      value={endDateFilter}
                      min={startDateFilter || undefined}
                      onChange={changeFilter(setEndDateFilter)}
                    />
                  </div>
                  <fieldset className="severity-filter-field">
                    <legend>Severity</legend>
                    <div className="severity-filter-options">
                      {FILTERABLE_SEVERITIES.map((severity) => {
                        const isSelected = selectedSeverityFilters.includes(severity);
                        return (
                          <label
                            className={`severity-filter-option ${isSelected ? "selected" : ""}`}
                            key={severity}
                          >
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSeverityFilter(severity)}
                            />
                            <span className={`severity-filter-dot severity-${severity.toLowerCase()}`} aria-hidden="true" />
                            <span>{severity}</span>
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                </div>
                <p className="event-filter-result" role="status" aria-live="polite">
                  Showing {filteredEvents.length.toLocaleString()} of {summary.events.length.toLocaleString()} events
                </p>
              </section>

              <DashboardOverview
                events={filteredEvents}
                totalEvents={summary.events.length}
                formatTimestamp={formatEventTimestamp}
                onViewAll={() => setActiveNav("events")}
              />

              <section className="event-log-panel" id="event-logs" aria-labelledby="event-log-heading">
                <div className="event-list-heading">
                  <div>
                    <span className="section-kicker">EVENT LOGS</span>
                    <h2 id="event-log-heading">{selectedEvent ? "Selected event" : "Event records"}</h2>
                  </div>
                  <span className="event-count">{filteredEvents.length.toLocaleString()} in view</span>
                </div>
                {selectedEvent ? (
                  <EventDetailsPanel
                    event={selectedEvent}
                    formatTimestamp={formatEventTimestamp}
                    onBack={() => {
                      setSelectedEvent(null);
                      setActiveNav("events");
                    }}
                  />
                ) : filteredEvents.length > 0 ? (
                  <>
                    <h3 className="event-table-heading" id="event-table-heading">Event records</h3>
                    <div
                      className="event-table-scroll"
                      role="region"
                      aria-labelledby="event-table-heading"
                      tabIndex={0}
                    >
                      <table className={`event-table ${isKnownEventLog ? "event-viewer-table" : ""}`}>
                        <thead>
                          <tr>
                            {isKnownEventLog ? (
                              <th scope="col">{isSecurityLog ? "Keywords" : "Level"}</th>
                            ) : (
                              <th scope="col">Event ID</th>
                            )}
                            <th scope="col">Date and Time</th>
                            <th scope="col">Source</th>
                            {isKnownEventLog ? (
                              <>
                                <th scope="col">Event ID</th>
                                <th scope="col">Task Category</th>
                              </>
                            ) : (
                              <th scope="col">Severity</th>
                            )}
                            <th scope="col">Message</th>
                          </tr>
                        </thead>
                        <tbody>
                          {visibleEvents.map((event, index) => {
                            const leadingColumnLabel = isKnownEventLog
                              ? isSecurityLog ? "Keywords" : "Level"
                              : "Event ID";
                            const fourthColumnLabel = isKnownEventLog ? "Event ID" : "Severity";
                            const messageContent = isKnownEventLog ? (
                              event.message ? (
                                <details className="message-details">
                                  <summary>
                                    {event.message.length > LONG_MESSAGE_THRESHOLD ? "View full message" : "View message"}
                                  </summary>
                                  <pre>{event.message}</pre>
                                </details>
                              ) : (
                                "No message available"
                              )
                            ) : event.message && event.message.length > LONG_MESSAGE_THRESHOLD ? (
                              <details className="message-details">
                                <summary>View full message</summary>
                                <pre>{event.message}</pre>
                              </details>
                            ) : (
                              event.message ?? "No message available"
                            );

                            return (
                              <tr key={`${event.timestamp ?? "unknown"}-${event.event_id ?? "unknown"}-${pageStart + index}`}>
                                <td data-label={leadingColumnLabel}>
                                  {isKnownEventLog ? (
                                    isSecurityLog ? event.keywords || "—" : (
                                      <span className={`severity-badge ${event.severity.toLowerCase()}`}>
                                        {event.severity}
                                      </span>
                                    )
                                  ) : (
                                    event.event_id ?? "—"
                                  )}
                                </td>
                                <td data-label="Date and Time">
                                  {event.timestamp ? formatEventTimestamp(event.timestamp) : "—"}
                                </td>
                                <td data-label="Source">{event.source ?? "—"}</td>
                                <td data-label={fourthColumnLabel}>
                                  {isKnownEventLog ? (
                                    event.event_id ?? "—"
                                  ) : (
                                    <span className={`severity-badge ${event.severity.toLowerCase()}`}>
                                      {event.severity}
                                    </span>
                                  )}
                                </td>
                                {isKnownEventLog && (
                                  <td data-label="Task Category">{event.task_category || "—"}</td>
                                )}
                                <td className="message-cell" data-label="Message">
                                  <button
                                    className="event-details-link"
                                    type="button"
                                    aria-label={`View details for event ${event.event_id ?? "unknown"}`}
                                    onClick={() => {
                                      setSelectedEvent(event);
                                      setActiveNav("events");
                                    }}
                                  >
                                    View details
                                  </button>
                                  {messageContent}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                      <div className="event-pagination">
                        <span>
                          Showing {pageStart + 1}–{Math.min(pageStart + EVENTS_PER_PAGE, filteredEvents.length)} of{" "}
                          {filteredEvents.length} events
                        </span>
                        {pageCount > 1 && (
                          <div className="pagination-controls">
                            <button
                              type="button"
                              onClick={() => setEventPage((page) => page - 1)}
                              disabled={eventPage === 0}
                            >
                              Previous
                            </button>
                            <span>
                              Page {eventPage + 1} of {pageCount}
                            </span>
                            <button
                              type="button"
                              onClick={() => setEventPage((page) => page + 1)}
                              disabled={eventPage === pageCount - 1}
                            >
                              Next
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="empty-events">
                    {summary.events.length === 0
                      ? "No events were found in this log."
                      : "No events match the selected filters."}
                  </p>
                )}
              </section>
            </>
          )}
        </section>
      </div>
    </main>
  );
}

export default App;
