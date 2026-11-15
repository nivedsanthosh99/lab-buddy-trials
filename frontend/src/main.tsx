import "./styles/index.css";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router";

import { ApiError } from "./api/http";
import { ToastHost } from "./components/feedback/toasts";
import { applyAppearance, readAppearance } from "./lib/appearance";
import { router } from "./routes";

applyAppearance(readAppearance());

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Don't retry "not allowed" or "not found"; only flaky network errors.
      retry: (failureCount, error) => !(error instanceof ApiError && error.status < 500) && failureCount < 2,
      refetchOnWindowFocus: true,
    },
  },
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ToastHost>
        <RouterProvider router={router} />
      </ToastHost>
    </QueryClientProvider>
  </StrictMode>,
);
