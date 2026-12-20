import { createContext, useEffect } from "react";

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  // Light theme only
  const theme = "light";

  useEffect(() => {
    // Apply light theme to document
    document.documentElement.classList.remove("light", "dark");
    document.documentElement.classList.add("light");
  }, []);

  const toggleTheme = () => {
    // Theme toggle disabled - light theme only
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};
