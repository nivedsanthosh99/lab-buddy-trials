import { useQueryClient } from "@tanstack/react-query";
import { ChevronDown, Plus } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";

import { Menu, MenuItem, MenuSeparator } from "@/components/ui/menu";
import { usePermissions } from "@/features/auth/session";
import { NewItemDialog } from "@/features/items/new-item-dialog";

/** "+ Add" split button: the main part adds an item, the caret lists every way to add. */
export function AddMenu() {
  const permissions = usePermissions();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isAddingItem, setIsAddingItem] = useState(false);
  if (!permissions.hasAnywhere("items.add")) return null;

  return (
    <div className="flex" data-tour="add">
      <button
        type="button"
        onClick={() => setIsAddingItem(true)}
        aria-label="Add an item"
        className="lf-button lf-button--primary !rounded-r-none !px-3 sm:!px-4"
      >
        {/* Just "+" on phones, so the top bar fits. */}
        <Plus aria-hidden className="h-4 w-4" /> <span className="hidden sm:inline">Add</span>
      </button>
      <Menu
        trigger={
          <button type="button" aria-label="More ways to add" className="lf-button lf-button--primary !rounded-l-none !px-2 shadow-[inset_1px_0_0_rgb(255_255_255/0.35)]">
            <ChevronDown aria-hidden className="h-4 w-4" />
          </button>
        }
      >
        <MenuItem onSelect={() => setIsAddingItem(true)}>New item</MenuItem>
        <MenuItem onSelect={() => navigate("/items/sheet")}>Many items (sheet)</MenuItem>
        <MenuItem onSelect={() => navigate("/scan")}>Scan in</MenuItem>
        <MenuItem onSelect={() => navigate("/storage")}>Fill a box (paste a column)</MenuItem>
        {permissions.hasLabWide("data.import") && <MenuItem onSelect={() => navigate("/import")}>Import a spreadsheet</MenuItem>}
        {permissions.hasLabWide("storage.edit_units") && (
          <>
            <MenuSeparator />
            <MenuItem onSelect={() => navigate("/storage?add=storage")}>New freezer or shelf</MenuItem>
          </>
        )}
      </Menu>
      {isAddingItem && (
        <NewItemDialog
          open
          onOpenChange={setIsAddingItem}
          onCreated={(item) => {
            void queryClient.invalidateQueries();
            navigate(`/items/${item.id}`);
          }}
        />
      )}
    </div>
  );
}
