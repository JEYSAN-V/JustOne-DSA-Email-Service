import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Login from "../Login";
import Signup from "../Signup";

vi.mock("@react-oauth/google", () => ({
  GoogleLogin: () => null,
}));

const renderAuthPage = (initialPath) =>
  render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/home" element={<p>Home page</p>} />
      </Routes>
    </MemoryRouter>,
  );

beforeEach(() => {
  window.localStorage.clear();
  vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("authentication pages", () => {
  it("does not submit signup when passwords do not match", () => {
    renderAuthPage("/signup");
    fireEvent.change(screen.getByPlaceholderText("you@example.com"), {
      target: { value: "learner@example.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("At least 6 characters"), {
      target: { value: "password1" },
    });
    fireEvent.change(screen.getByPlaceholderText("Re-enter your password"), {
      target: { value: "password2" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));

    expect(screen.getAllByText("Passwords do not match").length).toBeGreaterThanOrEqual(1);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("stores the signup session and navigates after success", async () => {
    fetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        token: "test-token",
        user: { id: "user-1", email: "learner@example.com" },
      }),
    });
    renderAuthPage("/signup");
    fireEvent.change(screen.getByPlaceholderText("you@example.com"), {
      target: { value: "learner@example.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("At least 6 characters"), {
      target: { value: "password1" },
    });
    fireEvent.change(screen.getByPlaceholderText("Re-enter your password"), {
      target: { value: "password1" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));

    expect(await screen.findByText("Home page")).toBeInTheDocument();
    expect(window.localStorage.getItem("token")).toBe("test-token");
    expect(JSON.parse(window.localStorage.getItem("user"))).toEqual({
      id: "user-1",
      email: "learner@example.com",
    });
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining("/api/auth/signup"),
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          email: "learner@example.com",
          password: "password1",
        }),
      }),
    );
  });

  it("shows the API error when login is rejected", async () => {
    fetch.mockResolvedValue({
      ok: false,
      json: async () => ({ message: "Invalid credentials" }),
    });
    renderAuthPage("/login");
    fireEvent.change(screen.getByPlaceholderText("you@example.com"), {
      target: { value: "learner@example.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("Enter your password"), {
      target: { value: "wrong-password" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Log In" }));

    expect(await screen.findByText("Invalid credentials")).toBeInTheDocument();
    expect(window.localStorage.getItem("token")).toBeNull();
  });
});
