"use client";
import React, { useState, useEffect, useRef } from "react";
import {
    CopyPlus,
    Ellipsis,
    FileCog,
    FileText,
    LayoutTemplate,
    MessageSquareMore,
    Plus,
    Redo,
    Settings,
    Sparkles,
    Undo,
    Box,
    Eye,
    Rows3,
    Save,
    Trash2,
    View,
    WandSparkles,
    AlignLeft,
} from "lucide-react";

// --- Utils (Inlined to avoid import issues) ---

const useOutsideClick = <T extends HTMLElement>(callback: () => void): React.RefObject<T> => {
    const ref = useRef<T>(null) as React.RefObject<T>;

    useEffect(() => {
        const handleClick = (event: MouseEvent) => {
            if (ref.current && !ref.current.contains(event.target as Node)) {
                callback();
            }
        };

        document.addEventListener('mousedown', handleClick);

        return () => {
            document.removeEventListener('mousedown', handleClick);
        };
    }, [callback]);

    return ref;
};

// --- Types ---

export interface DropdownItem {
    title: string;
    onClick: () => void;
    image?: React.ReactNode;
}

export interface ToolbarItem {
    id: string;
    label: string;
    icon: React.ReactNode | string;
    onClick?: () => void;
    dropdownItems?: DropdownItem[];
    isActive?: boolean;
    className?: string;
    show?: boolean; // Optional flag to control visibility
}

export interface ToolbarSection {
    id: string;
    items: ToolbarItem[];
    className?: string;
}

export interface UnifiedToolBarProps {
    sections: ToolbarSection[];
    className?: string;
    orientation?: "vertical" | "horizontal"; // To support both sidebar (vertical) and toolbar (could be horizontal or vertical, currently vertical in design)
}

// --- Icon Helper ---

const IconMap: Record<string, React.ComponentType<any>> = {
    Sparkles,
    MessageSquareMore,
    LayoutTemplate,
    FileText,
    FileCog,
    Settings,
    Plus,
    CopyPlus,
    Redo,
    Undo,
    Box,
    Eye,
    Rows3,
    Save,
    Trash2,
    View,
    WandSparkles,
    Ellipsis,
    AlignLeft,
};

const IconComponent: React.FC<{ icon: React.ReactNode | string; className?: string }> = ({
    icon,
    className,
}) => {
    if (React.isValidElement(icon)) {
        return React.cloneElement(icon as React.ReactElement<{ className?: string }>, { className });
    }

    if (typeof icon === "string") {
        const Icon = IconMap[icon];
        if (Icon) {
            return <Icon className={className} strokeWidth={1.5} />;
        }
    }

    return null;
};

// --- Dropdown Component ---

const DropdownButton: React.FC<{
    title: string;
    items: DropdownItem[];
    children: React.ReactNode;
}> = ({ title, items, children }) => {
    const [isOpen, setIsOpen] = useState(false);
    const closeDropdown = () => setIsOpen(false);
    const dropdownRef = useOutsideClick<HTMLDivElement>(closeDropdown);

    const FileTextIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="lucide lucide-file-text w-4 h-4"
            {...props}
        >
            <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
            <path d="M14 2v4a2 2 0 0 0 2 2h4" />
            <path d="M10 9H8" />
            <path d="M16 13H8" />
            <path d="M16 17H8" />
        </svg>
    );

    return (
        <div className="relative inline-block text-left w-full h-full" ref={dropdownRef}>
            <div
                onClick={() => setIsOpen((prev) => !prev)}
                className="aspect-square flex items-center justify-center w-full text-[var(--primaryText)] hover:bg-[var(--primaryBackground)] rounded cursor-pointer"
                title={title}
            >
                {children}
            </div>

            {isOpen && (
                <div className="absolute right-0 mt-2 w-56 left-16 z-[999] rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5">
                    <div className="py-1" role="menu" aria-orientation="vertical">
                        {items.map((item, index) => (
                            <a
                                key={index}
                                href="#"
                                className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-gray-900"
                                role="menuitem"
                                onClick={(e) => {
                                    e.preventDefault();
                                    if (typeof item.onClick === 'function') {
                                        item.onClick();
                                    }
                                    setIsOpen(false);
                                }}
                            >
                                {item.image || <FileTextIcon className="w-4 h-4" />}
                                <span className="ml-2">{item.title}</span>
                            </a>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

// --- Main Component ---

const UnifiedToolBar: React.FC<UnifiedToolBarProps> = ({
    sections,
    className = "",
    orientation = "vertical",
}) => {
    return (
        <div
            className={`w-full h-fit flex flex-col space-y-4 items-center ${className}`}
        >
            <div className="space-y-4 w-[44px] py-1 flex flex-col">
                {sections.map((section) => {
                    // Filter out hidden items
                    const visibleItems = section.items.filter((item) => item.show !== false);

                    if (visibleItems.length === 0) return null;

                    return (
                        <div
                            key={section.id}
                            className={`bg-[var(--hoverBackground)] flex flex-col items-center justify-between p-[2px] rounded-[.2rem] ${section.className || "shadow-black/50 shadow"
                                }`}
                        >
                            {visibleItems.map((item) => {
                                if (item.dropdownItems && item.dropdownItems.length > 0) {
                                    return (
                                        <div
                                            key={item.id}
                                            className="w-full h-full text-[var(--primaryText)]"
                                            title={item.label}
                                        >
                                            <DropdownButton title={item.label} items={item.dropdownItems}>
                                                <IconComponent
                                                    icon={item.icon}
                                                    className="w-6 h-6 rotate-y-180"
                                                />
                                            </DropdownButton>
                                        </div>
                                    );
                                }

                                return (
                                    <div
                                        key={item.id}
                                        onClick={item.onClick}
                                        title={item.label}
                                        className={`aspect-square flex items-center justify-center w-full text-[var(--primaryText)] hover:bg-[var(--primaryBackground)] rounded cursor-pointer ${item.className || ""}`}
                                    >
                                        <IconComponent
                                            icon={item.icon}
                                            className="w-6 h-6 rotate-y-180" // Keeping the rotation from sidebar, check if needed for toolbar
                                        />
                                    </div>
                                );
                            })}

                            {/* Ellipsis Separator - Only if there are items */}
                            {visibleItems.length > 0 && (
                                <span className="w-full flex items-center h-2 justify-center rounded-[2px]">
                                    <Ellipsis
                                        className="w-8 h-5 text-[var(--primaryText)]"
                                        strokeWidth={1.5}
                                    />
                                </span>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default UnifiedToolBar;
