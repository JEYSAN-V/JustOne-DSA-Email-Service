import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import ThemeToggle from '../components/ui/ThemeToggle';
import { apiFetch } from '../config/api';

const Home = () => {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [emailRemindersPaused, setEmailRemindersPaused] = useState(false);
  const [loading, setLoading] = useState(true);
  const [savingPause, setSavingPause] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }

    let cancelled = false;
    const loadProfile = async () => {
      try {
        setLoading(true);
        setError('');
        const data = await apiFetch('/api/user/me');
        if (cancelled) return;
        setProfile(data.user);
        setEmailRemindersPaused(Boolean(data.user?.paused));
      } catch (err) {
        if (cancelled) return;
        if (err.status === 401) {
          navigate('/login');
          return;
        }
        setError(err.message || 'Unable to load your profile');
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadProfile();
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const handleTogglePause = async (nextPaused) => {
    const previous = emailRemindersPaused;
    setEmailRemindersPaused(nextPaused);
    setSavingPause(true);
    setError('');

    try {
      const data = await apiFetch('/api/user/me', {
        method: 'PATCH',
        body: JSON.stringify({ paused: nextPaused }),
      });
      setProfile(data.user);
      setEmailRemindersPaused(Boolean(data.user?.paused));
    } catch (err) {
      setEmailRemindersPaused(previous);
      if (err.status === 401) {
        navigate('/login');
        return;
      }
      setError(err.message || 'Failed to update reminder status');
    } finally {
      setSavingPause(false);
    }
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-blue-50 via-white to-purple-50 transition-colors duration-300">
      <header className="bg-white border-b border-gray-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-2">
            <div className="h-10 w-10 rounded-xl bg-linear-to-br from-blue-400 to-purple-400 shadow-md" />
            <span className="text-xl font-bold text-gray-800">
              Just<span className="text-blue-500">One</span>
            </span>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Button variant="secondary" onClick={handleLogout}>
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-12">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">Hi 👋</h1>
          <p className="text-gray-600">
            {profile?.email
              ? `Signed in as ${profile.email}. Here's your daily update.`
              : "Welcome back! Here's your daily update."}
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm">
            {error}
          </div>
        )}

        <Card className="mb-6">
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-semibold text-gray-800 mb-2">
                Daily Delivery Platforms
              </h2>
              <div className="flex flex-wrap gap-2">
                <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium border border-blue-200">
                  LeetCode
                </span>
                <span className="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-sm font-medium border border-emerald-200">
                  GeeksforGeeks
                </span>
              </div>
            </div>

            <div className="pt-4 border-t border-gray-100">
              <p className="text-gray-600">
                {emailRemindersPaused
                  ? 'Daily email reminders are currently paused.'
                  : 'Your daily LeetCode and GeeksforGeeks problems arrive automatically every morning.'}
              </p>
              <p className="text-sm text-gray-500 mt-2">
                Delivery schedule:{' '}
                <span className="font-medium text-gray-700">
                  Daily at 6:30 AM IST
                </span>
              </p>
            </div>
          </div>
        </Card>

        <Card>
          <div className="space-y-6">
            <h2 className="text-xl font-semibold text-gray-800">Settings</h2>

            <div className="flex items-center justify-between py-3">
              <div>
                <p className="font-medium text-gray-800">
                  Pause Email Reminders
                </p>
                <p className="text-sm text-gray-500">
                  Temporarily stop receiving daily problems
                </p>
              </div>

              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  aria-label="Pause Email Reminders"
                  checked={emailRemindersPaused}
                  disabled={loading || savingPause}
                  onChange={(e) => handleTogglePause(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:bg-blue-500 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:h-5 after:w-5 after:bg-white after:rounded-full after:transition-all peer-checked:after:translate-x-full peer-disabled:opacity-50" />
              </label>
            </div>
          </div>
        </Card>
      </main>
    </div>
  );
};

export default Home;
