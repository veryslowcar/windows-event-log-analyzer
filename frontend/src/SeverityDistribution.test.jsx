import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import SeverityDistribution from "./SeverityDistribution.jsx";

const sampleEvents = [
  { severity: "Error" },
  { severity: "Error" },
  { severity: "Warning" },
  { severity: "Information" },
];

describe("SeverityDistribution", () => {
  it("shows counts and percentages and updates when the event set changes", () => {
    const { rerender } = render(<SeverityDistribution events={sampleEvents} />);

    expect(screen.getByRole("img")).toHaveAttribute(
      "aria-label",
      expect.stringContaining("2 Error, 1 Warning, 1 Information"),
    );
    expect(screen.getByText("50%")).toBeInTheDocument();
    expect(screen.getAllByText("25%")).toHaveLength(2);

    rerender(<SeverityDistribution events={[sampleEvents[0]]} />);

    expect(screen.getByRole("img")).toHaveAttribute(
      "aria-label",
      expect.stringContaining("Severity distribution across 1 events: 0 Critical, 1 Error"),
    );
    expect(screen.getByText("100%")).toBeInTheDocument();
    expect(screen.getByText("1", { selector: ".severity-donut-center strong" })).toBeInTheDocument();
  });
});
