import { Link } from "react-router-dom";
import ThemeToggle from "../ui/ThemeToggle";

const AuthLayout = ({
  title,
  subtitle,
  children,
  footerText,
  footerLinkText,
  footerLinkTo,
}) => {
  return (
    <div className="min-h-screen h-screen bg-linear-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center p-4 transition-colors duration-300">
      <div className="w-full max-w-5xl grid md:grid-cols-2 gap-0 rounded-2xl overflow-hidden shadow-2xl h-full">
        {/* Left Side - Image / Branding */}
        <div className="hidden md:flex relative overflow-hidden bg-linear-to-br from-blue-500 via-purple-500 to-pink-500 min-h-screen">
          <img
            src="/authIMG.jpg"
            alt="Coding workspace"
            className="object-cover w-full h-full opacity-90"
          />
          <div className="absolute inset-0 bg-linear-to-t from-black/70 via-black/40 to-transparent" />
          <div className="absolute bottom-10 left-10 right-10 text-white z-10">
            <div className="flex items-center gap-2 mb-4">
              <div className="h-12 w-12 rounded-xl bg-white/20 backdrop-blur-sm shadow-lg" />
              <span className="text-3xl font-bold">
                Just<span className="text-blue-300">One</span>
              </span>
            </div>
            <h2 className="text-4xl font-bold mb-3">Welcome Back!</h2>
            <p className="text-lg opacity-90 leading-relaxed">
              One problem a day. No pressure. Build your coding habit with
              consistency.
            </p>
          </div>
        </div>

        {/* Right Side - Form */}
        <div className="w-full flex justify-center items-center p-8 bg-white transition-colors duration-300 min-h-screen">
          <div className="w-full max-w-md">
            <div className="mb-8 text-center md:text-left">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="h-10 w-10 rounded-xl bg-linear-to-br from-blue-400 to-purple-400 shadow-md" />
                  <span className="text-2xl font-bold text-gray-800">
                    Just<span className="text-blue-500">One</span>
                  </span>
                </div>
                <ThemeToggle />
              </div>
              <h2 className="text-3xl font-bold text-gray-900 mb-2">{title}</h2>
              {subtitle && <p className="text-gray-600 text-sm">{subtitle}</p>}
            </div>

            {children}

            {footerText && (
              <div className="text-center mt-6 text-sm">
                <span className="text-gray-600">{footerText} </span>
                {footerLinkTo && (
                  <Link
                    to={footerLinkTo}
                    className="text-blue-600 hover:text-blue-700 font-semibold transition-colors"
                  >
                    {footerLinkText}
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;
