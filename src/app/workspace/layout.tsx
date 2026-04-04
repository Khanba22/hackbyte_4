import { DashboardContextProvider } from "@/context/DashboardContext";
import { ExternalControlContextProvider } from "@/context/ExternalControlContext";

const layout = ({ children }: { children: React.ReactNode }) => {
  return (
    <DashboardContextProvider>
      <ExternalControlContextProvider>
        {children}
      </ExternalControlContextProvider>
    </DashboardContextProvider>
  );
};

export default layout;
