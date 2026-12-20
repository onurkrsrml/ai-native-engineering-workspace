import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TrialPage } from "../features/settings/TrialPage";
import "../shared/theme.css";
createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={new QueryClient()}>
    <TrialPage />
  </QueryClientProvider>,
);
