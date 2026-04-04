import { useTheme } from "@/context/ThemeContext";
import { Menu, X } from "lucide-react";

interface FullscreenModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    children: React.ReactNode;
    footer?: React.ReactNode;
}

export const StyledFullscreenModal: React.FC<FullscreenModalProps> = ({ isOpen, onClose, title, children, footer }) => {
    const { colors } = useTheme();

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-gray-900/70 backdrop-blur-sm transition-opacity duration-300">
            <div className="flex h-[90vh] w-[95vw] max-w-6xl flex-col rounded-xl shadow-2xl transition-transform duration-500 ease-out bg-white">
                
                {/* Header */}
                <div className="flex items-center justify-between border-b p-4 sm:p-6" style={{ borderColor: colors.border }}>
                    <div className="flex items-center space-x-3">
                        {/* <Menu size={24} className="text-blue-600" /> */}
                        <h2 className="text-xl sm:text-2xl font-extrabold" style={{ color: colors.text.primary }}>
                            {title}
                        </h2>
                    </div>
                    <button
                        onClick={onClose}
                        className="rounded-lg p-2 hover:bg-red-50 transition-colors text-gray-500 hover:text-red-600"
                        title="Close Modal"
                    >
                        <X size={24} />
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-auto">
                    {children}
                </div>

                {/* Footer */}
                {footer && (
                    <div className="flex justify-end space-x-3 border-t p-4 sm:p-5" style={{ borderColor: colors.border }}>
                        {footer}
                    </div>
                )}
            </div>
        </div>
    );
};