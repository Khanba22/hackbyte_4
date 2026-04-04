export interface ThemeInterface {
    colors: {
        primary: string;
        secondary: string;
        accent: string;
        background: {
            main: string;
            light: string;
            dark: string;
        };
        text: {
            primary: string;
            secondary: string;
            muted: string;
        };
        border: string;
        shadow: string;
        dropShadow: string;
        backdropFilter: string;
    };
    mode: "light" | "dark";
    setMode: (mode: "light" | "dark") => void;
    toggleMode: () => void;
}