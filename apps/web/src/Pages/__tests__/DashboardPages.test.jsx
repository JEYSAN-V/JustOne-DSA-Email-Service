import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Home from "../Home";

beforeEach(() => {
  window.localStorage.clear();
  vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("home page", () => {
  it("redirects to login when there is no token", async () => {
    render(
      <MemoryRouter initialEntries={["/home"]}>
        <Routes>
          <Route path="/home" element={<Home />} />
          <Route path="/login" element={<p>Login destination</p>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByText("Login destination")).toBeInTheDocument();
  });

  it("loads user profile and toggles pause reminders via API", async () => {
    window.localStorage.setItem("token", "test-token");
    fetch
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          user: {
            id: "user-1",
            email: "learner@example.com",
            paused: false,
            schedule: "06:30 IST",
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          user: {
            id: "user-1",
            email: "learner@example.com",
            paused: true,
            schedule: "06:30 IST",
          },
        }),
      });

    render(
      <MemoryRouter initialEntries={["/home"]}>
        <Routes>
          <Route path="/home" element={<Home />} />
          <Route path="/login" element={<p>Login destination</p>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(
      await screen.findByText(/Signed in as learner@example\.com/),
    ).toBeInTheDocument();
    expect(screen.getByText("Daily at 6:30 AM IST")).toBeInTheDocument();

    const pauseToggle = screen.getByRole("checkbox", {
      name: "Pause Email Reminders",
    });
    await waitFor(() => expect(pauseToggle).not.toBeDisabled());
    fireEvent.click(pauseToggle);

    await waitFor(() => expect(pauseToggle).toBeChecked());
    expect(await screen.findByText("Saved")).toBeInTheDocument();
    expect(screen.getByText("Paused")).toBeInTheDocument();
    expect(fetch).toHaveBeenLastCalledWith(
      expect.stringContaining("/api/user/me"),
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({ paused: true }),
      }),
    );
  });

  it("renders lastSent delivery timestamps when present", async () => {
    window.localStorage.setItem("token", "test-token");
    fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        user: {
          id: "user-1",
          email: "learner@example.com",
          paused: false,
          authProvider: "google",
          providers: ["google"],
          schedule: "06:30 IST",
          lastSent: {
            leetcode: "2026-12-24T01:00:00.000Z",
            gfg: null,
          },
        },
      }),
    });

    render(
      <MemoryRouter initialEntries={["/home"]}>
        <Routes>
          <Route path="/home" element={<Home />} />
          <Route path="/login" element={<p>Login destination</p>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByText(/Last sent/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Scheduled for the next 6:30 AM IST run/i),
    ).toBeInTheDocument();
    expect(screen.getByText("Google")).toBeInTheDocument();
    expect(screen.getByText("Active")).toBeInTheDocument();
  });

  it("clears the stored session and redirects on 401", async () => {
    window.localStorage.setItem("token", "expired-token");
    window.localStorage.setItem(
      "user",
      JSON.stringify({ id: "user-1", email: "learner@example.com" }),
    );
    fetch.mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: async () => ({ message: "Invalid or expired token" }),
    });

    render(
      <MemoryRouter initialEntries={["/home"]}>
        <Routes>
          <Route path="/home" element={<Home />} />
          <Route path="/login" element={<p>Login destination</p>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByText("Login destination")).toBeInTheDocument();
    expect(window.localStorage.getItem("token")).toBeNull();
    expect(window.localStorage.getItem("user")).toBeNull();
  });

  it("clears the stored session on logout", async () => {
    window.localStorage.setItem("token", "test-token");
    window.localStorage.setItem(
      "user",
      JSON.stringify({ id: "user-1", email: "learner@example.com" }),
    );
    fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        user: {
          id: "user-1",
          email: "learner@example.com",
          paused: false,
        },
      }),
    });

    render(
      <MemoryRouter initialEntries={["/home"]}>
        <Routes>
          <Route path="/home" element={<Home />} />
          <Route path="/login" element={<p>Login destination</p>} />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Logout" }));

    expect(await screen.findByText("Login destination")).toBeInTheDocument();
    expect(window.localStorage.getItem("token")).toBeNull();
    expect(window.localStorage.getItem("user")).toBeNull();
  });
});
