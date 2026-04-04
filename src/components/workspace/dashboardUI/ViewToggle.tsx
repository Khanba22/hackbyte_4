"use client";
import React from "react";
import { Database, Server } from "lucide-react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";

const ViewToggle = () => {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const isBackendView = searchParams.get("backend") === "true";

  const toggleView = (view: "database" | "backend") => {
    const params = new URLSearchParams(searchParams.toString());
    if (view === "backend") {
      params.set("backend", "true");
    } else {
      params.delete("backend");
    }
    router.push(`${pathname}?${params.toString()}`);
  };

  return (
    <div className="absolute top-[20px] left-1/2 transform -translate-x-1/2 z-20 flex items-center gap-2 bg-[var(--hoverBackground)] border border-[var(--primaryBorder)] rounded-lg p-1 shadow-lg">
      <button
        onClick={() => toggleView("database")}
        className={`flex items-center gap-2 px-4 py-2 rounded-md transition-all ${
          !isBackendView
            ? "bg-[var(--primaryBackground)] text-[var(--primaryText)] shadow-sm"
            : "text-[var(--primaryText)] opacity-70 hover:opacity-100"
        }`}
        title="Database View"
      >
        <Database size={18} />
        <span className="text-sm font-medium">Database</span>
      </button>
      <button
        onClick={() => toggleView("backend")}
        className={`flex items-center gap-2 px-4 py-2 rounded-md transition-all ${
          isBackendView
            ? "bg-[var(--primaryBackground)] text-[var(--primaryText)] shadow-sm"
            : "text-[var(--primaryText)] opacity-70 hover:opacity-100"
        }`}
        title="Backend View"
      >
        <Server size={18} />
        <span className="text-sm font-medium">Backend</span>
      </button>
    </div>
  );
};

export default ViewToggle;

