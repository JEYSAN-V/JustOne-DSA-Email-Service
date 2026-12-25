import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Alert from "../components/ui/Alert";
import StatusPill from "../components/ui/Badge";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import {
  CheckCircleIcon,
  ClockIcon,
  LogOutIcon,
  MailIcon,
} from "../components/ui/Icons";
import Logo from "../components/ui/Logo";
import { apiFetch, clearSession, getStoredToken } from "../config/api";

const formatLastSent = (isoDate) => {
  if (!isoDate) return "Scheduled for the next 6:30 AM IST run";
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return "Scheduled for the next 6:30 AM IST run";
  }

  try {
    const formatted = new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Kolkata",
    }).format(parsed);
    return `Last sent ${formatted} IST`;
  } catch {
    return `Last sent ${parsed.toLocaleString()}`;
  }
};

const formatAuthMethod = (profile) => {
  const providers = Array.isArray(profile?.providers)
    ? profile.providers
    : [profile?.authProvider || "local"];
  if (providers.includes("google") && providers.includes("local")) {
    return "Google and email";
  }
  if (providers.includes("google")) {
    return "Google";
  }
  return "Email";
};

const Home = () => {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [emailRemindersPaused, setEmailRemindersPaused] = useState(false);
  const [loading, setLoading] = useState(true);
  const [savingPause, setSavingPause] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState("");
  const savedTimerRef = useRef(null);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      navigate("/login");
      return;
    }

    let cancelled = false;
    const loadProfile = async () => {
      try {
        setLoading(true);
        setError("");
        const data = await apiFetch("/api/user/me");
        if (cancelled) return;
        setProfile(data.user);
        setEmailRemindersPaused(Boolean(data.user?.paused));
      } catch (err) {
        if (cancelled) return;
        if (err.status === 401) {
          navigate("/login");
          return;
        }
        setError(err.message || "Unable to load your profile");
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadProfile();
    return () => {
      cancelled = true;
      if (savedTimerRef.current) {
        clearTimeout(savedTimerRef.current);
      }
    };
  }, [navigate]);

  const handleLogout = () => {
    clearSession();
    navigate("/login");
  };

  const handleTogglePause = async (nextPaused) => {
    const previous = emailRemindersPaused;
    setEmailRemindersPaused(nextPaused);
    setSavingPause(true);
    setSavedNotice(false);
    setError("");

    try {
      const data = await apiFetch("/api/user/me", {
        method: "PATCH",
        body: JSON.stringify({ paused: nextPaused }),
      });
      setProfile(data.user);
      setEmailRemindersPaused(Boolean(data.user?.paused));
      setSavedNotice(true);
      if (savedTimerRef.current) {
        clearTimeout(savedTimerRef.current);
      }
      savedTimerRef.current = setTimeout(() => setSavedNotice(false), 2500);
    } catch (err) {
      setEmailRemindersPaused(previous);
      if (err.status === 401) {
        navigate("/login");
        return;
      }
      setError(err.message || "Failed to update reminder status");
    } finally {
      setSavingPause(false);
    }
  };

  const platforms = [
    {
      key: "leetcode",
      name: "LeetCode",
      description: "Daily problem statement, examples, and direct link.",
      lastSent: profile?.lastSent?.leetcode,
    },
    {
      key: "gfg",
      name: "GeeksforGeeks",
      description: "Problem of the day with constraints and complexities.",
      lastSent: profile?.lastSent?.gfg,
    },
  ];

  return (
    <div className="min-h-dvh flex flex-col bg-canvas text-ink">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-surface/90 backdrop-blur-md border-b border-line">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <Logo to="/home" size="md" />
          <div className="flex items-center gap-3">
            {profile?.email && (
              <span className="hidden sm:inline text-sm text-ink-secondary truncate max-w-[240px]">
                {profile.email}
              </span>
            )}
            <Button variant="secondary" size="sm" onClick={handleLogout}>
              <LogOutIcon className="h-4 w-4" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-6 py-10 sm:py-12">
        {/* Heading Row */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-8 border-b border-line">
          <div className="space-y-1.5">
            <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-ink">
              Your daily digest
            </h1>
            {loading ? (
              <div
                className="h-5 w-72 max-w-full rounded bg-slate-200/80 animate-pulse"
                aria-hidden="true"
              />
            ) : (
              <p className="text-base text-ink-secondary">
                {profile?.email
                  ? `Signed in as ${profile.email}. Here is your delivery status.`
                  : "Manage your morning coding email delivery."}
              </p>
            )}
          </div>

          {!loading && profile && (
            <div className="flex items-center gap-2.5 flex-wrap">
              <StatusPill
                tone={emailRemindersPaused ? "paused" : "active"}
                showDot
              >
                {emailRemindersPaused ? "Paused" : "Active"}
              </StatusPill>
              <StatusPill tone="neutral">
                {formatAuthMethod(profile)}
              </StatusPill>
            </div>
          )}
        </div>

        {error && (
          <Alert variant="error" className="mt-6">
            {error}
          </Alert>
        )}

        {/* Delivery Summary & Platforms */}
        <section className="mt-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {platforms.map((platform) => (
              <Card key={platform.key} className="flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="text-lg font-semibold text-ink">
                      {platform.name}
                    </h2>
                    <MailIcon className="h-4 w-4 text-ink-muted shrink-0" />
                  </div>
                  <p className="text-sm text-ink-secondary leading-relaxed">
                    {platform.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-line">
                  {loading ? (
                    <div
                      className="h-4 w-48 rounded bg-slate-200/80 animate-pulse"
                      aria-hidden="true"
                    />
                  ) : (
                    <p className="text-sm text-ink-secondary tabular-nums">
                      {emailRemindersPaused
                        ? "Delivery paused"
                        : formatLastSent(platform.lastSent)}
                    </p>
                  )}
                </div>
              </Card>
            ))}
          </div>

          {/* Schedule Card */}
          <Card className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <ClockIcon className="h-5 w-5 text-accent mt-0.5 shrink-0" />
              <div className="space-y-1">
                <p className="text-base font-medium text-ink">
                  {emailRemindersPaused
                    ? "Daily email reminders are currently paused."
                    : "Your daily LeetCode and GeeksforGeeks problems arrive automatically every morning."}
                </p>
                <p className="text-sm text-ink-secondary tabular-nums">
                  Delivery schedule:{" "}
                  <span className="font-medium text-ink">
                    Daily at 6:30 AM IST
                  </span>
                </p>
              </div>
            </div>
          </Card>

          {/* Settings Card */}
          <Card padded={false} className="overflow-hidden">
            <div className="px-6 py-4 border-b border-line flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-ink">Settings</h2>
              {savedNotice && (
                <span
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700"
                  role="status"
                >
                  <CheckCircleIcon className="h-4 w-4" />
                  Saved
                </span>
              )}
            </div>

            <div className="px-6 py-5 flex items-center justify-between gap-6">
              <div className="space-y-1">
                <p className="text-base font-medium text-ink">
                  Pause Email Reminders
                </p>
                <p className="text-sm text-ink-secondary">
                  Temporarily stop receiving daily problems. Your account stays
                  ready whenever you want to resume.
                </p>
              </div>

              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  aria-label="Pause Email Reminders"
                  checked={emailRemindersPaused}
                  disabled={loading || savingPause}
                  onChange={(e) => handleTogglePause(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-300 rounded-full transition-colors duration-150 peer-checked:bg-accent peer-focus-visible:ring-2 peer-focus-visible:ring-accent peer-focus-visible:ring-offset-2 peer-disabled:opacity-50 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:h-5 after:w-5 after:bg-white after:rounded-full after:shadow-xs after:transition-transform after:duration-150 peer-checked:after:translate-x-5" />
              </label>
            </div>
          </Card>
        </section>
      </main>
    </div>
  );
};

export default Home;
