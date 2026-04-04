"use client";
// Main page component
import WorkSpaceCanvas from "@/components/workspace/WorkSpaceCanvas";
import WorkSpaceHeaderBar from "@/components/workspace/WorkSpaceHeaderBar";
import WorkSpaceSideBar from "@/components/workspace/WorkSpaceSideBar";
import WorkSpaceToolBar from "@/components/workspace/WorkSpaceToolBar";
import useDashboard from "@/context/DashboardContext";
import FullscreenModal from "@/UI/FullScreenModal";

const Page = () => {
  const { isSideBarOpen, setIsSideBarOpen } = useDashboard();

  return (
    <div className="h-full w-full flex flex-col bg-white text-gray-800">
      {/* Header bar with fixed height */}
      <div className="h-16 w-full border-b border-gray-200">
        <WorkSpaceHeaderBar />
      </div>

      <FullscreenModal
        isOpen={isSideBarOpen}
        onClose={() => setIsSideBarOpen(false)}
        title="Side Bar"
      >
        <div>
          <h1>Side Bar</h1>
        </div>
      </FullscreenModal>

      {/* Fill remaining vertical space */}
      <div className="flex flex-1 w-full overflow-hidden">
        {/* Sidebar */}
        <div className="w-64 bg-gray-50 border-r border-gray-200">
          <WorkSpaceSideBar />
        </div>

        {/* Canvas */}
        <div className="flex-1 bg-white">
          <WorkSpaceCanvas />
        </div>
      </div>
      <div className="h-16 w-full border-t border-gray-200">
        <WorkSpaceToolBar />
      </div>

      {/* Footer */}

      {/* 
      <div className="fixed bottom-0 right-0 p-4">
        <button onClick={() => setIsSideBarOpen(true)}>Open Side Bar</button>
      </div> */}
    </div>
  );
};

export default Page;
