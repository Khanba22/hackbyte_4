"use client"

import type React from "react"
import { motion, AnimatePresence } from "framer-motion"
import { X, Minimize2 } from "lucide-react"
import { useTheme } from "@/context/ThemeContext"


interface FullscreenModalProps {
  isOpen: boolean
  onClose: () => void
  title: string
  children: React.ReactNode
  footer?: React.ReactNode
}

export function FullscreenModal({ isOpen, onClose, title, children, footer }: FullscreenModalProps) {
  const { colors } = useTheme()

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50"
          style={{ backgroundColor: colors.background.main }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 1.1 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.1 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="flex h-full flex-col"
          >
            <div className="flex items-center justify-between border-b p-6" style={{ borderColor: colors.border }}>
              <h2 className="text-2xl font-bold" style={{ color: colors.text.primary }}>
                {title}
              </h2>
              <div className="flex items-center space-x-2">
                <button
                  onClick={onClose}
                  className="rounded-lg p-2 hover:bg-gray-100 transition-colors"
                  style={{ color: colors.text.secondary }}
                >
                  <Minimize2 size={20} />
                </button>
                <button
                  onClick={onClose}
                  className="rounded-lg p-2 hover:bg-gray-100 transition-colors"
                  style={{ color: colors.text.secondary }}
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-6" style={{ color: colors.text.secondary }}>
              {children}
            </div>

            {footer && (
              <div className="flex justify-end space-x-3 border-t p-6" style={{ borderColor: colors.border }}>
                {footer}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export default FullscreenModal
