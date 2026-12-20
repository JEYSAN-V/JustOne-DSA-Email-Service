import { useNavigate } from "react-router-dom";
import Button from "../components/ui/Button";
import ThemeToggle from "../components/ui/ThemeToggle";

const Welcome = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-linear-to-br from-blue-50 via-white to-purple-50 transition-colors duration-300">
      {/* Header */}
      <header className="px-6 py-6 md:px-12 lg:px-16">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          <div className="flex items-center gap-2">
            <div className="h-10 w-10 rounded-xl bg-linear-to-br from-blue-400 to-purple-400 shadow-md" />
            <span className="text-xl font-bold text-gray-800">
              Just<span className="text-blue-500 dark:text-blue-400">One</span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Button variant="ghost" onClick={() => navigate("/login")}>
              Login
            </Button>
            <Button variant="primary" onClick={() => navigate("/signup")}>
              Get Started
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="px-6 py-12 md:px-12 lg:px-16">
        <div className="max-w-4xl mx-auto text-center space-y-8">
          {/* Hero Section */}
          <div className="space-y-6 animate-fade-in-up">
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold text-gray-900 leading-tight">
              JustOne
            </h1>
            <p className="text-2xl md:text-3xl text-gray-600 font-light">
              One problem a day. No pressure.
            </p>
            <p className="text-lg text-gray-500 max-w-2xl mx-auto">
              Build a sustainable daily DSA habit by receiving one carefully
              selected coding problem per day via email.
            </p>
          </div>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Button
              variant="primary"
              onClick={() => navigate("/signup")}
              className="w-full sm:w-auto min-w-40"
            >
              Get Started
            </Button>
            <Button
              variant="secondary"
              onClick={() => navigate("/login")}
              className="w-full sm:w-auto min-w-40"
            >
              Login
            </Button>
          </div>

          {/* Features */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-16">
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 transition-colors duration-300">
              <div className="text-3xl mb-3">📧</div>
              <h3 className="font-semibold text-gray-800 mb-2">
                Daily Delivery
              </h3>
              <p className="text-sm text-gray-600">
                One carefully selected problem arrives in your inbox each day
              </p>
            </div>
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 transition-colors duration-300">
              <div className="text-3xl mb-3">😌</div>
              <h3 className="font-semibold text-gray-800 mb-2">No Pressure</h3>
              <p className="text-sm text-gray-600">
                Build a sustainable habit without the stress of competition
              </p>
            </div>
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 transition-colors duration-300">
              <div className="text-3xl mb-3">🎯</div>
              <h3 className="font-semibold text-gray-800 mb-2">
                Focused Learning
              </h3>
              <p className="text-sm text-gray-600">
                Quality over quantity - one problem is all you need
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="px-6 py-8 md:px-12 lg:px-16 mt-16">
        <div className="max-w-7xl mx-auto text-center text-sm text-gray-500">
          <p>
            Built for learners who prefer steady progress over overwhelming
            challenges.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Welcome;
