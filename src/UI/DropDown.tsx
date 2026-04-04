"use client";
import { useState } from "react";
import { ChevronDown } from "lucide-react";

interface DropDownProps<T> {
  selected: T;
  options: T[];
  onSelect: (option: T) => void;
  className: string;
}

export function Dropdown<T>({
  options,
  selected,
  onSelect,
  className,
}: DropDownProps<T>) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className={`relative inline-block text-left w-full`}>
      <button
      type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center justify-between w-40 px-4 py-2 text-sm font-medium bg-white border rounded-md shadow-sm hover:bg-gray-50 focus:outline-none ${className}`}
      >
        {String(selected)}
        <ChevronDown className="w-4 h-4 ml-2" />
      </button>

      {isOpen && (
        <div
          className="absolute right-0 z-10 w-40 mt-2 origin-top-right bg-white 
                      border rounded-md shadow-lg"
        >
          <div className="py-1">
            {options.map((option) => (
              <button
                key={option as string}
                onClick={() => {
                    onSelect(option)
                    setIsOpen(false)
                }}
                className="block w-full px-4 py-2 text-sm text-left text-gray-700 
                          hover:bg-gray-100 hover:text-gray-900"
              >
                {option as string}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
