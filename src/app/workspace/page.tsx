// Main page component
import WorkSpaceCanvas from "@/components/workspace/WorkSpaceCanvas";
import WorkSpaceHeaderBar from "@/components/workspace/WorkSpaceHeaderBar";
import WorkSpaceSideBar from "@/components/workspace/WorkSpaceSideBar";
import WorkSpaceToolBar from "@/components/workspace/WorkSpaceToolBar";

const page = () => {
  return (
    <div className="h-full w-full flex flex-col bg-white text-gray-800">
      {/* Header bar with fixed height */}
      <div className="h-16 w-full border-b border-gray-200">
        <WorkSpaceHeaderBar />
      </div>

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

      {/* Footer */}
      <div className="h-16 w-full border-t border-gray-200">
        <WorkSpaceToolBar />
      </div>
    </div>
  );
};

export default page;