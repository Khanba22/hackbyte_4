import { DashboardContextProvider } from "@/context/DashboardContext";

const layout = ({ children }: { children: React.ReactNode }) => {
  return <DashboardContextProvider>{children}</DashboardContextProvider>;
};

export default layout;
