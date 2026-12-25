import { useState } from "react";
import { useNavigate } from "react-router-dom";
import AuthLayout from "../components/layout/AuthLayout";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import GoogleAuthButton from "../components/ui/GoogleAuthButton";
import { SpinnerIcon } from "../components/ui/Icons";
import Input from "../components/ui/Input";
import { apiFetch, saveSession } from "../config/api";

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const navigate = useNavigate();

  const isBusy = loading || googleLoading;

  const handleGoogleSuccess = async (credentialResponse) => {
    setError("");
    setGoogleLoading(true);

    try {
      const data = await apiFetch("/api/auth/google", {
        method: "POST",
        body: JSON.stringify({ token: credentialResponse.credential }),
      });

      saveSession(data);
      navigate("/home");
    } catch (err) {
      setError(err.message || "Google login failed. Please try again.");
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await apiFetch("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });

      saveSession(data);
      navigate("/home");
    } catch (err) {
      setError(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Log in to manage your daily coding emails."
      panelTitle="Pick up right where you left off."
      panelSubtitle="Check your morning LeetCode and GeeksforGeeks delivery status or pause reminders anytime."
      footerText="Don't have an account?"
      footerLinkText="Sign up"
      footerLinkTo="/signup"
    >
      {error && (
        <Alert variant="error" className="mb-5">
          {error}
        </Alert>
      )}

      {GOOGLE_CLIENT_ID && (
        <>
          <div className="mb-5">
            <GoogleAuthButton
              onSuccess={handleGoogleSuccess}
              onError={() =>
                setError("Google login failed. Please try again.")
              }
              text="continue_with"
              disabled={isBusy}
            />
            {googleLoading && (
              <p className="mt-2.5 flex items-center justify-center gap-2 text-sm text-ink-secondary">
                <SpinnerIcon className="h-3.5 w-3.5" />
                Signing in with Google...
              </p>
            )}
          </div>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-line" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="bg-surface px-3 text-ink-muted">
                Or continue with email
              </span>
            </div>
          </div>
        </>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Email"
          type="email"
          name="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={isBusy}
          required
        />
        <Input
          label="Password"
          type="password"
          name="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          disabled={isBusy}
          required
        />
        <Button
          type="submit"
          variant="primary"
          size="lg"
          loading={loading}
          disabled={isBusy}
          className="w-full mt-2"
        >
          {loading ? "Logging in..." : "Log In"}
        </Button>
      </form>
    </AuthLayout>
  );
};

export default Login;
