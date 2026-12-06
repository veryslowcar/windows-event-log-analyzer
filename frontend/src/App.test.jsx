import React from "react";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App.jsx";

const sampleEvents = [
  {
    event_id: 1001,
    timestamp: "2026-01-02T10:00:00.000Z",
    source: "System",
    severity: "Error",
    description: "Boot failure",
    message: "Disk controller failed to start",
  },
  {
    event_id: 1002,
    timestamp: "2026-01-03T11:00:00.000Z",
    source: "Application",
    severity: "Warning",
    description: "Low memory",
    message: "Memory pressure detected",
  },
  {
    event_id: 1003,
    timestamp: "2026-01-04T12:00:00.000Z",
    source: "Application",
    severity: "Information",
    description: "Successful login",
    message: "User login completed",
  },
  {
    event_id: 1004,
    timestamp: "2026-01-10T13:00:00.000Z",
    source: "System",
    severity: "Error",
    description: "Storage issue",
    message: "Disk retry succeeded",
  },
];

let uploadResponse;
let lastRequest;

class MockXMLHttpRequest {
  constructor() {
    this.listeners = new Map();
    this.uploadListeners = new Map();
    this.upload = {
      addEventListener: (type, listener) => this.addListener(this.uploadListeners, type, listener),
    };
    lastRequest = this;
  }

  addListener(listeners, type, listener) {
    const callbacks = listeners.get(type) ?? [];
    callbacks.push(listener);
    listeners.set(type, callbacks);
  }

  dispatch(listeners, type, event = {}) {
    for (const listener of listeners.get(type) ?? []) {
      listener(event);
    }
  }

  addEventListener(type, listener) {
    this.addListener(this.listeners, type, listener);
  }

  open(method, url) {
    this.method = method;
    this.url = url;
  }

  send(body) {
    this.body = body;
    queueMicrotask(() => {
      this.dispatch(this.uploadListeners, "progress", {
        lengthComputable: true,
        loaded: 10,
        total: 10,
      });
      this.dispatch(this.uploadListeners, "load");
      this.status = uploadResponse.status;
      this.responseText = JSON.stringify(uploadResponse.body);
      this.dispatch(this.listeners, "load");
    });
  }
}

function makeUploadResponse(overrides = {}) {
  const result = {
    upload_id: "upload-1",
    filename: "sample.evtx",
    event_count: sampleEvents.length,
    events: sampleEvents,
    ...overrides,
  };
  return { status: 201, body: result };
}

async function uploadSampleLog(filename = "sample.evtx") {
  const file = new File(["test EVTX data"], filename, { type: "application/octet-stream" });
  fireEvent.change(document.querySelector("#event-log"), { target: { files: [file] } });
  fireEvent.click(screen.getByRole("button", { name: "Upload event log" }));
  await screen.findByText(`${filename} processed. ${sampleEvents.length} events found.`);
}

function getEventTable() {
  return screen.getByRole("table");
}

beforeEach(() => {
  uploadResponse = makeUploadResponse();
  lastRequest = null;
  vi.stubGlobal("XMLHttpRequest", MockXMLHttpRequest);
  window.history.replaceState({}, "", "/");
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.history.replaceState({}, "", "/");
});

describe("LogSentinel event workflows", () => {
  it("uploads an EVTX file and displays the resulting dashboard", async () => {
    render(<App />);

    await uploadSampleLog();

    expect(lastRequest.method).toBe("POST");
    expect(lastRequest.url).toBe("/api/upload");
    expect(lastRequest.body.get("file").name).toBe("sample.evtx");
    expect(screen.getByRole("heading", { name: "Your log, at a glance." })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /Severity distribution across 4 events/ })).toHaveAttribute(
      "aria-label",
      expect.stringContaining("2 Error, 1 Warning, 1 Information"),
    );
  });

  it("rejects unsupported upload extensions before sending a request", async () => {
    render(<App />);

    const file = new File(["not an event log"], "events.txt", { type: "text/plain" });
    fireEvent.change(document.querySelector("#event-log"), { target: { files: [file] } });
    fireEvent.click(screen.getByRole("button", { name: "Upload event log" }));

    expect(lastRequest).toBeNull();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Unsupported file format. Please choose an .evtx file.",
    );
    expect(screen.queryByRole("heading", { name: "Your log, at a glance." })).not.toBeInTheDocument();
  });

  it("shows a server upload failure to the user", async () => {
    uploadResponse = { status: 422, body: { error: "The EVTX file could not be decoded." } };
    render(<App />);

    const file = new File(["invalid EVTX"], "broken.evtx", { type: "application/octet-stream" });
    fireEvent.change(document.querySelector("#event-log"), { target: { files: [file] } });
    fireEvent.click(screen.getByRole("button", { name: "Upload event log" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("The EVTX file could not be decoded.");
    expect(screen.queryByRole("heading", { name: "Your log, at a glance." })).not.toBeInTheDocument();
  });

  it("combines Event ID, source, and date filters and clears them", async () => {
    render(<App />);
    await uploadSampleLog();

    fireEvent.change(screen.getByLabelText("Event source"), { target: { value: "Application" } });
    fireEvent.change(screen.getByLabelText("Start date"), { target: { value: "2026-01-03" } });
    fireEvent.change(screen.getByLabelText("End date"), { target: { value: "2026-01-04" } });
    fireEvent.change(screen.getByLabelText("Event ID"), { target: { value: "1003" } });

    expect(within(getEventTable()).getAllByRole("row")).toHaveLength(2);
    expect(within(getEventTable()).getByRole("row", { name: /1003/ })).toBeInTheDocument();
    expect(within(getEventTable()).queryByRole("row", { name: /1002/ })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));

    expect(within(getEventTable()).getAllByRole("row")).toHaveLength(sampleEvents.length + 1);
    expect(screen.getByLabelText("Event ID")).toHaveValue("");
    expect(screen.getByLabelText("Event source")).toHaveValue("");
    expect(screen.getByLabelText("Start date")).toHaveValue("");
    expect(screen.getByLabelText("End date")).toHaveValue("");
  });

  it("filters by multiple severities and clears the selected severities", async () => {
    render(<App />);
    await uploadSampleLog();

    fireEvent.click(screen.getByLabelText("Error"));
    fireEvent.click(screen.getByLabelText("Warning"));

    expect(within(getEventTable()).getAllByRole("row")).toHaveLength(4);
    expect(within(getEventTable()).getByRole("row", { name: /1001/ })).toBeInTheDocument();
    expect(within(getEventTable()).getByRole("row", { name: /1002/ })).toBeInTheDocument();
    expect(within(getEventTable()).queryByRole("row", { name: /1003/ })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));

    expect(within(getEventTable()).getAllByRole("row")).toHaveLength(sampleEvents.length + 1);
    expect(screen.getByLabelText("Error")).not.toBeChecked();
    expect(screen.getByLabelText("Warning")).not.toBeChecked();
  });

  it("searches descriptions and messages alongside severity filters", async () => {
    render(<App />);
    await uploadSampleLog();

    fireEvent.click(screen.getByLabelText("Error"));
    fireEvent.change(screen.getByLabelText("Search events"), { target: { value: "BOOT disk" } });

    expect(within(getEventTable()).getAllByRole("row")).toHaveLength(2);
    expect(within(getEventTable()).getByRole("row", { name: /1001/ })).toBeInTheDocument();
    expect(within(getEventTable()).queryByRole("row", { name: /1004/ })).not.toBeInTheDocument();
    expect(within(getEventTable()).queryByRole("row", { name: /1002/ })).not.toBeInTheDocument();
  });

  it("shows selected event details and returns to the event table", async () => {
    render(<App />);
    await uploadSampleLog();

    fireEvent.click(screen.getByRole("button", { name: "View details for event 1001" }));

    const detailsPanel = screen.getByRole("region", { name: "Event 1001" });
    expect(within(detailsPanel).getByText("1001", { selector: "dd" })).toBeInTheDocument();
    expect(within(detailsPanel).getByText("System")).toBeInTheDocument();
    expect(within(detailsPanel).getByText("Error")).toBeInTheDocument();
    expect(within(detailsPanel).getByText("Disk controller failed to start")).toBeInTheDocument();
    expect(document.querySelector('time[datetime="2026-01-02T10:00:00.000Z"]')).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Back to event table" }));

    expect(within(getEventTable()).getByRole("row", { name: /1001/ })).toBeInTheDocument();
    
  });
});


it("intentionally fails to validate CI failure detection", () => {
  expect(1 + 1).toBe(3);
});