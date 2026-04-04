import { useTheme } from "@/context/ThemeContext";

interface ToggleInterface {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  label: string;
  className?:string
}

// Basic Toggle
export function Toggle({
  checked,
  onChange,
  label,
  disabled,
  className
}: ToggleInterface) {
  const { colors } = useTheme();

  return (
    <div className={`flex w-full items-center justify-between gap-4 text-sm ${className}`}>
      <label
        className={`font-medium`}
        style={{ color: '#000000' }}
      >
        {label}
      </label>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => !disabled && onChange(!checked)}
        className={`relative inline-flex h-7 w-14 items-center rounded-full transition-colors ${
          disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
        }`}
        style={{
          backgroundColor: checked ? colors.primary : colors.background.dark,
        }}
      >
        {label && (
          <span
            className="absolute text-xs font-medium"
            style={{
              left: checked ? "0.5rem" : "auto",
              right: checked ? "auto" : "0.5rem",
              color: checked ? "white" : "black",
            }}
          >
            {checked ? "ON" : "OFF"}
          </span>
        )}
        <span
          className="inline-block h-5 w-5 rounded-full bg-[var(--primaryBackground)] transition-transform"
          style={{
            transform: checked ? "translateX(1.75rem)" : "translateX(0.25rem)",
          }}
        />
      </button>
    </div>
  );
}
