import React, { useState } from "react";
import { ChevronLeft, Share2, Settings, HelpCircle, Check, X } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";

interface WorkSpaceHeaderBarProps {
  projectName: string;
  projectDescription?: string;
  onNameChange: (name: string) => void;
  onDescriptionChange: (description: string) => void;
}

const WorkSpaceHeaderBar = ({
  projectName,
  projectDescription,
  onNameChange,
  onDescriptionChange,
}: WorkSpaceHeaderBarProps) => {
  const [headerHover, setheaderHover] = useState<Boolean>(false);
  const [isCopied, setIsCopied] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  if (typeof window === "undefined") {
    return null;
  }

  const handleShareProject = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <>
      <div className="flex justify-end items-center gap-1 px-2 relative">
        <div className="flex items-center gap-2">
          <button className=" text-[var(--primaryText)]">
            <Image
              src="/next.svg"
              alt="Logo"
              width={32}
              height={24}
              className="text-center mx-1"
              color={`var(--primaryBackground)`}
            />
          </button>
          <input
            onMouseEnter={() => setheaderHover(true)}
            onMouseLeave={() => setheaderHover(false)}
            type="text"
            value={projectName}
            onChange={(e) => onNameChange(e.target.value)}
            style={{
              width: `${projectName.length + 2}ch`,
              minWidth: "5ch",
            }}
            className={`text-lg max-w-fit font-medium text-[var(--primaryText)] px-1 rounded hover:border-[var(--primaryBorder)] ${headerHover ? "border-[var(--primaryBorder)]" : "border-transparent"
              } ring-gray-300 bg-transparent focus:outline-none focus:border-[var(--primaryBorder)]`}
          />
        </div>
        <div className="flex items-center space-x-2 ">
          <div className="relative">
            <button
              title="Share"
              className="rounded-md p-1 text-[var(--primaryText)] hover:bg-[var(--primaryBackground)] transition-colors"
              onClick={handleShareProject}
            >
              {isCopied ? <Check size={20} className="text-green-500" /> : <Share2 size={20} />}
            </button>
            {isCopied && (
              <div className="absolute top-full right-0 mt-2 px-2 py-1 bg-black text-white text-xs rounded shadow-lg whitespace-nowrap z-50">
                Link Copied!
              </div>
            )}
          </div>
          <button
            title="Information"
            className="rounded-md p-1 hover:bg-[var(--primaryBackground)] text-[var(--primaryText)] transition-colors"
          >
            <HelpCircle size={20} />
          </button>
        </div>
      </div>
    </>
  );
};

export default WorkSpaceHeaderBar;
