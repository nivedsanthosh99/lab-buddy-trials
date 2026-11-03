import { api } from "./http";
import type { Dashboard } from "./types";

export const dashboardApi = { summary: () => api.get<Dashboard>("dashboard/") };
