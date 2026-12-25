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

const Signup = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const navigate = useNavigate();

  const isBusy = loading || googleLoading;
  const passwordsMismatch =
    confirmPassword.length > 0 && password !== confirmPassword;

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
      setError(err.message || "Google signup failed. Please try again.");
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);

    try {
      const data = await apiFetch("/api/auth/signup", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });

      saveSession(data);
      navigate("/home");
    } catch (err) {
      setError(err.message || "Signup failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Create an account"
      subtitle="Start receiving your daily coding problems every morning."
      panelTitle="Build a daily coding habit."
      panelSubtitle="Sign up once and receive LeetCode and GeeksforGeeks problems straight to your inbox at 6:30 AM IST."
      footerText="Already have an account?"
      footerLinkText="Log in"
      footerLinkTo="/login"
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
                setError("Google signup failed. Please try again.")
              }
              text="signup_with"
              disabled={isBusy}
            />
            {googleLoading && (
              <p className="mt-2.5 flex items-center justify-center gap-2 text-sm text-ink-secondary">
                <SpinnerIcon className="h-3.5 w-3.5" />
                Creating your account with Google...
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
          autoComplete="new-password"
          placeholder="At least 6 characters"
          hint="Must be at least 6 characters long."
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          disabled={isBusy}
          required
          minLength={6}
        />
        <Input
          label="Confirm password"
          type="password"
          name="confirmPassword"
          autoComplete="new-password"
          placeholder="Re-enter your password"
          error={passwordsMismatch ? "Passwords do not match" : undefined}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          disabled={isBusy}
          required
          minLength={6}
        />
        <Button
          type="submit"
          variant="primary"
          size="lg"
          loading={loading}
          disabled={isBusy}
          className="w-full mt-2"
        >
          {loading ? "Creating account..." : "Create Account"}
        </Button>
      </form>
    </AuthLayout>
  );
};

export default Signup;
