import { createBrowserRouter } from "react-router";

import { AppShell } from "@/components/layout/app-shell";
import { RequireSignIn } from "@/components/layout/require-sign-in";
import { AuditLogPage } from "@/features/admin/audit-log-page";
import { GroupsPage } from "@/features/admin/groups-page";
import { LabSettingsPage } from "@/features/admin/lab-settings-page";
import { PeoplePage } from "@/features/admin/people-page";
import { RolesPage } from "@/features/admin/roles-page";
import { AccountPage } from "@/features/auth/account-page";
import { InvitationPage } from "@/features/auth/invitation-page";
import { SetupPage } from "@/features/auth/setup-page";
import { SignInPage } from "@/features/auth/sign-in-page";
import { BenchPage } from "@/features/bench/bench-page";
import { DashboardPage } from "@/features/dashboard/dashboard-page";
import { ItemPage } from "@/features/items/item-page";
import { LabelDesignerPage } from "@/features/labels/designer/designer-page";
import { PrintLabelsPage } from "@/features/labels/print-labels-page";
import { PublicItemPage } from "@/features/public/public-item-page";
import { PendingScansPage } from "@/features/scan/pending-scans-page";
import { LiveScanPage } from "@/features/scan/live/live-scan-page";
import { AddItemsSheetPage } from "@/features/items/sheet/add-items-sheet-page";
import { ItemTypesPage } from "@/features/items/item-types-page";
import { QrLinkPage } from "@/features/scan/qr-link-page";
import { ScanPage } from "@/features/scan/scan-page";
import { SearchPage } from "@/features/search/search-page";
import { NodePage } from "@/features/storage/node-page";
import { StoragePage } from "@/features/storage/storage-page";
import { ImportPage } from "@/features/transfer/import-page";
import { TrashPage } from "@/features/trash/trash-page";

export const router = createBrowserRouter([
  // Pages anyone can open.
  { path: "/setup", element: <SetupPage /> },
  { path: "/sign-in", element: <SignInPage /> },
  { path: "/invitation/:token", element: <InvitationPage /> },
  { path: "/public/:token", element: <PublicItemPage /> },

  // Everything else needs a signed-in person.
  {
    element: <RequireSignIn />,
    children: [
      // Bench mode takes over the whole screen, without the sidebar.
      { path: "/bench", element: <BenchPage /> },
      {
        element: <AppShell />,
        children: [
          { path: "/", element: <DashboardPage /> },
          { path: "/search", element: <SearchPage /> },
          { path: "/storage", element: <StoragePage /> },
          { path: "/storage/:nodeId", element: <NodePage /> },
          { path: "/items/sheet", element: <AddItemsSheetPage /> },
          { path: "/item-types", element: <ItemTypesPage /> },
          { path: "/items/:itemId", element: <ItemPage /> },
          { path: "/q/:code", element: <QrLinkPage /> },
          { path: "/scan", element: <ScanPage /> },
          { path: "/scan/live", element: <LiveScanPage /> },
          { path: "/pending", element: <PendingScansPage /> },
          { path: "/labels", element: <PrintLabelsPage /> },
          { path: "/labels/designer", element: <LabelDesignerPage /> },
          { path: "/labels/designer/:templateId", element: <LabelDesignerPage /> },
          { path: "/import", element: <ImportPage /> },
          { path: "/trash", element: <TrashPage /> },
          { path: "/account", element: <AccountPage /> },
          { path: "/admin/people", element: <PeoplePage /> },
          { path: "/admin/groups", element: <GroupsPage /> },
          { path: "/admin/roles", element: <RolesPage /> },
          { path: "/admin/settings", element: <LabSettingsPage /> },
          { path: "/admin/audit-log", element: <AuditLogPage /> },
          { path: "*", element: <p className="p-6">This page doesn't exist.</p> },
        ],
      },
    ],
  },
]);
