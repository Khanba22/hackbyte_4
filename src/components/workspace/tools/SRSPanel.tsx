"use client";
import React, { useState, useRef, useEffect } from 'react';
import { X, FileText, Clock, Sparkles, Upload, File as FileIcon, CheckCircle, AlertCircle } from "lucide-react";
import { Button } from '@/UI/Button';

// Define colors locally as requested if Global.ts is missing, 
// matching the indigo/purple theme from the image.
const COLORS = {
  primary: "#4f46e5", // Indigo 600
  primaryHover: "#4338ca", // Indigo 700
  secondary: "#ffffff",
  text: "#111827", // Gray 900
  textSecondary: "#6b7280", // Gray 500
  border: "#e5e7eb", // Gray 200
  background: "#ffffff",
  success: "#10b981", // Emerald 500
  error: "#ef4444", // Red 500
};

interface SRSPanelProps {
  onExtractTasks: (srs: string) => Promise<void>;
  isLoading?: boolean;
  error?: string;
  toggleSRSOverlay: () => void;
}

const SRSPanel: React.FC<SRSPanelProps> = ({ onExtractTasks, isLoading: externalLoading = false, error: externalError, toggleSRSOverlay }) => {
  const [srsText, setSrsText] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<'idle' | 'analyzing' | 'generating' | 'completed'>('idle');
  const [localError, setLocalError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync external loading state
  useEffect(() => {
    if (externalLoading && status === 'idle') {
      setStatus('analyzing');
    }
  }, [externalLoading, status]);

  // Simulate dynamic progress when analyzing/generating
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (status === 'analyzing' || status === 'generating') {
      setProgress(0);
      interval = setInterval(() => {
        setProgress((prev) => {
          // Slow down as it gets higher, cap at 90% until actual completion
          if (prev >= 90) return prev;
          const increment = Math.max(1, (90 - prev) / 10); 
          return prev + increment;
        });
      }, 500);
    } else if (status === 'completed') {
      setProgress(100);
    }
    return () => clearInterval(interval);
  }, [status]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length > 0) {
      setFiles((prev) => [...prev, ...selectedFiles]);
      setLocalError(null);
      
      // Read the first text file if it exists and text area is empty (optional convenience)
      const textFile = selectedFiles.find(f => f.type === "text/plain" || f.name.endsWith(".md"));
      if (textFile && !srsText) {
        const reader = new FileReader();
        reader.onload = (e) => {
          setSrsText(e.target?.result as string);
        };
        reader.readAsText(textFile);
      }
    }
    // Reset input so same file can be selected again if needed
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const triggerFileUpload = () => {
    fileInputRef.current?.click();
  };

  const handleSubmit = async () => {
    if (!srsText.trim() && files.length === 0) {
      setLocalError("Please enter text or upload a file.");
      return;
    }

    setLocalError(null);
    setStatus('analyzing');

    try {
      // Simulate "Analyzing content..." phase
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      setStatus('generating');
      
      // Prepare payload
      const fileNames = files.map(f => f.name).join(", ");
      const payload = srsText.trim() || `[Files Uploaded: ${fileNames}] Please analyze these files.`;
      
      await onExtractTasks(payload);
      
      setStatus('completed');
      
      // Close after a brief success message
      setTimeout(() => {
        toggleSRSOverlay();
        // Reset state
        setStatus('idle');
        setProgress(0);
        setSrsText('');
        setFiles([]);
      }, 1500);
      
    } catch (err) {
      console.error('Error extracting tasks:', err);
      setLocalError("Failed to generate document. Please try again.");
      setStatus('idle');
    }
  };

  return (
    <div className="h-full w-full flex flex-col overflow-hidden">

      {/* Styles to hide scrollbar cross-browser */}
      <style>{`
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;  /* IE and Edge */
          scrollbar-width: none;  /* Firefox */
        }
      `}</style>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6 no-scrollbar overflow-hidden">
        
        {/* Main Input Area */}
        <div className="flex-1 min-h-[300px] flex flex-col gap-4">
          <div className="flex-1 border border-gray-200 rounded-xl flex flex-col focus-within:ring-2 focus-within:ring-indigo-500/20 transition-all bg-white overflow-hidden min-h-[300px]">
              <textarea
                value={srsText}
                onChange={(e) => setSrsText(e.target.value)}
                className="w-full flex-1 p-4 resize-none outline-none text-gray-700 placeholder-gray-400 text-sm bg-transparent"
                placeholder="Describe the project scope, user stories, functional and non-functional requirements..."
                disabled={status !== 'idle'}
              />
              
              {/* Toolbar */}
              <div className="flex justify-between items-center p-3 border-t border-gray-100 bg-gray-50/50 overflow-hidden">
                 <span className="text-xs text-gray-400 font-medium ml-1">Markdown supported</span>
                 <div>
                   <input 
                     type="file" 
                     ref={fileInputRef}
                     onChange={handleFileUpload}
                     className="hidden"
                     multiple
                     accept=".pdf,.docx,.txt,.md"
                   />
                   <button 
                     onClick={triggerFileUpload}
                     className="px-3 py-1.5 bg-white hover:bg-gray-50 text-gray-600 rounded-md border border-gray-200 shadow-sm transition-all flex items-center gap-2 text-xs font-medium"
                     title="Upload Document"
                     disabled={status !== 'idle'}
                   >
                     <Upload size={14} />
                     {files.length > 0 ? "Add More Files" : "Upload Files"}
                   </button>
                 </div>
              </div>
          </div>
          
          {/* File List */}
          {files.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {files.map((f, index) => (
                <div key={index} className="flex items-center gap-2 p-2 bg-indigo-50 border border-indigo-100 rounded-lg text-indigo-700 max-w-[200px]">
                  <FileIcon size={14} className="shrink-0" />
                  <span className="text-xs font-medium truncate">{f.name}</span>
                  <button 
                    onClick={() => removeFile(index)}
                    className="ml-auto text-indigo-400 hover:text-indigo-700 shrink-0"
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {(localError || externalError) && (
             <div className="flex items-center gap-2 text-red-600 text-xs bg-red-50 p-2 rounded-lg border border-red-100">
               <AlertCircle size={14} />
               <span>{localError || externalError}</span>
             </div>
          )}
        </div>

        {/* Disclaimers & Info Section (Moved to bottom of scrollable area) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-gray-100">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-gray-50 rounded-lg text-gray-500 shrink-0">
                  <FileText size={16} />
              </div>
              <div>
                  <h4 className="font-semibold text-gray-700 text-xs">Supported Formats</h4>
                  <p className="text-gray-500 text-[10px] mt-0.5">PDF, DOCX, TXT, MD (Multiple files allowed)</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="p-2 bg-gray-50 rounded-lg text-gray-500 shrink-0">
                  <Clock size={16} />
              </div>
              <div>
                  <h4 className="font-semibold text-gray-700 text-xs">Estimated Time</h4>
                  <p className="text-gray-500 text-[10px] mt-0.5">~2-3 mins per document</p>
              </div>
            </div>
        </div>
        
        {/* Progress Section (Visible only when active) */}
        {(status !== 'idle' || progress > 0) && (
            <div className="mt-2 animate-in fade-in slide-in-from-bottom-4 duration-500 bg-white p-4 rounded-xl border border-indigo-100 shadow-sm">
               <div className="flex justify-between text-xs font-semibold text-gray-900 mb-2">
                  <span>
                    {status === 'analyzing' && "Analyzing content..."}
                    {status === 'generating' && "Generating Document..."}
                    {status === 'completed' && "Completed!"}
                  </span>
                  <span className="text-indigo-600">{Math.round(progress)}%</span>
               </div>
               <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-indigo-600 rounded-full transition-all duration-300 ease-out" 
                    style={{ width: `${progress}%` }}
                  />
               </div>
               <p className="text-gray-400 text-xs mt-2 font-medium">
                 {status === 'analyzing' ? "Reading file structure..." : status === 'generating' ? "Creating specifications..." : "Done"}
               </p>
            </div>
        )}

      </div>

      {/* Fixed Footer */}
      <div className="px-6 py-4 border-t border-gray-100 flex justify-end gap-3 bg-white shrink-0 overflow-hidden">
        <button
          onClick={toggleSRSOverlay}
          className="px-4 py-2 rounded-lg border border-gray-200 text-gray-700 font-semibold hover:bg-gray-50 transition-colors bg-white text-sm"
          disabled={status !== 'idle' && status !== 'completed'}
        >
          Cancel
        </button>
        <button 
          onClick={handleSubmit}
          disabled={status !== 'idle' || (!srsText.trim() && files.length === 0)}
          className={`px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-2 shadow-lg text-sm
            ${status === 'completed' 
              ? 'bg-green-600 hover:bg-green-700 text-white shadow-green-200' 
              : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-200'
            }
            ${(status !== 'idle' && status !== 'completed') || (!srsText.trim() && files.length === 0) ? 'opacity-50 cursor-not-allowed' : ''}
          `}
        >
          {status === 'completed' ? (
            <>
              <CheckCircle size={16} />
              Generated
            </>
          ) : (
            <>
              <Sparkles size={16} />
              {status === 'idle' ? 'Generate' : 'Processing...'}
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default SRSPanel;
