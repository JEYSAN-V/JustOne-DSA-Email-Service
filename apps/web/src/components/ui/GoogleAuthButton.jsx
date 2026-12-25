import { GoogleLogin } from "@react-oauth/google";
import { useEffect, useRef, useState } from "react";

const GoogleAuthButton = ({
  onSuccess,
  onError,
  text = "continue_with",
  disabled = false,
}) => {
  const containerRef = useRef(null);
  const [buttonWidth, setButtonWidth] = useState(320);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateWidth = () => {
      const measured = Math.floor(el.getBoundingClientRect().width);
      if (measured > 0) {
        setButtonWidth(Math.min(384, Math.max(200, measured)));
      }
    };

    updateWidth();

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(updateWidth);
      observer.observe(el);
      return () => observer.disconnect();
    }

    window.addEventListener("resize", updateWidth);
    return () => window.removeEventListener("resize", updateWidth);
  }, []);

  return (
    <div
      ref={containerRef}
      className={`w-full max-w-full flex justify-center overflow-hidden transition-opacity duration-150 ${
        disabled ? "opacity-60 pointer-events-none" : ""
      }`}
    >
      <GoogleLogin
        onSuccess={onSuccess}
        onError={onError}
        text={text}
        shape="rectangular"
        size="large"
        width={String(buttonWidth)}
      />
    </div>
  );
};

export default GoogleAuthButton;
