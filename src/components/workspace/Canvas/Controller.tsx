import { useReactFlow } from "@xyflow/react";
import { Plus, Minus, Move, Maximize } from "lucide-react";

const CustomControls = () => {
  const { zoomIn, zoomOut, fitView } = useReactFlow();

  return (
    <div
      className="absolute bottom-16 left-1/2 flex gap-2 py-1 px-2 rounded bg-[var(--secondaryBackground)] z-10"
      style={{
        // backgroundColor: "var(--primaryBackground)",
        border: "1px solid var(--primaryBorder)",
      }}
    >
      <button title="Zoom In" onClick={() => zoomIn()} className="p-2 rounded-md text-[var(--primaryText)] hover:bg-[var(--primaryBackground)]">
        <Plus className="h-4 w-4 text-[var(--primaryText)]" />
      </button>
      <button title="Zoom Out" onClick={() => zoomOut()} className="p-2 rounded-md text-[var(--primaryText)] hover:bg-[var(--primaryBackground)]">
        <Minus className="h-4 w-4 text-[var(--primaryText)]" />
      </button>
      <button title="Zoom Fit" onClick={() => fitView()} className="p-2 rounded-md text-[var(--primaryText)] hover:bg-[var(--primaryBackground)]">
        <Maximize className="h-4 w-4 text-[var(--primaryText)]" />
      </button>
    </div>
  );
};

export default CustomControls;