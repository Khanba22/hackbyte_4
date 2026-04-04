"use client"
import React, { createContext,  useContext } from "react";

// Light Theme
const theme = {
  primary: "#8b5cf6",
  secondary: "#a855f7",
  accent: "#d946ef",
  background: {
    main: "#e5e7eb",
    light: "#9ca3af",
    dark: "#d1d5db",
  },
  text: {
    primary: "#4c1d95",
    secondary: "#5b21b6",
    muted: "#c4b5fd",
  },
  border: "#ddd6fe",
  shadow: "0 4px 6px -1px rgba(139, 92, 246, 0.1), 0 2px 4px -1px rgba(139, 92, 246, 0.06)",
  dropShadow: "drop-shadow(0 4px 3px rgb(139 92 246 / 0.07)) drop-shadow(0 2px 2px rgb(139 92 246 / 0.06))",
  backdropFilter: "blur(8px)",
}


const ThemeContext = createContext({
    colors:theme
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    return <ThemeContext.Provider value={{
        colors:theme
    }}>
        {children}
    </ThemeContext.Provider>
}

export const useTheme = ()=>{
    return useContext(ThemeContext)
}