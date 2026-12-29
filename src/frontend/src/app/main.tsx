import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TrialPage } from "../features/settings/TrialPage";
import { InventoryPage } from "../features/asset/InventoryPage";
import "../shared/theme.css";
const accessRoute = ["/envanter", "/oturum-ac"].includes(location.pathname);
createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={new QueryClient()}>
    {accessRoute ? <InventoryPage /> : <TrialPage />}
  </QueryClientProvider>,
);
