import { LogOut, Monitor, Moon, Sun, UserRound } from "lucide-react";
import { useNavigate } from "react-router";

import { authApi } from "@/api/auth";
import { Menu, MenuItem, MenuLabel, MenuSeparator } from "@/components/ui/menu";
import { useRefreshSession, useSession } from "@/features/auth/session";
import { readAppearance, saveAppearance, type ThemeChoice } from "@/lib/appearance";

/** Initials on a colour that always comes out the same for the same name. */
function avatarHue(name: string) {
  let hash = 0;
  for (const character of name) hash = (hash * 31 + character.charCodeAt(0)) % 360;
  return hash;
}

export function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");
}

export function UserMenu() {
  const { data: session } = useSession();
  const refreshSession = useRefreshSession();
  const navigate = useNavigate();
  const name = session?.user?.display_name ?? "";
  const hue = avatarHue(name);
  const chooseTheme = (theme: ThemeChoice) => saveAppearance({ ...readAppearance(), theme });
  const signOut = async () => {
    await authApi.signOut();
    await refreshSession();
    navigate("/sign-in");
  };

  return (
    <Menu
      trigger={
        <button type="button" aria-label="Your account" className="flex h-9 items-center gap-1 rounded-md border border-border bg-card pl-1 pr-2 hover:bg-muted">
          <span className="grid h-7 w-7 place-items-center rounded-full text-caption font-bold" style={{ background: `oklch(90% .06 ${hue})`, color: `oklch(40% .1 ${hue})` }}>
            {initials(name)}
          </span>
        </button>
      }
    >
      <MenuLabel>{name}</MenuLabel>
      <p className="px-3 pb-2 text-caption text-muted-foreground">{session?.user?.email}</p>
      <MenuSeparator />
      <MenuItem onSelect={() => navigate("/account")}><UserRound aria-hidden className="h-4 w-4" /> Account and display</MenuItem>
      <MenuSeparator />
      <MenuLabel>Theme</MenuLabel>
      <MenuItem onSelect={() => chooseTheme("light")}><Sun aria-hidden className="h-4 w-4" /> Light</MenuItem>
      <MenuItem onSelect={() => chooseTheme("dark")}><Moon aria-hidden className="h-4 w-4" /> Dark</MenuItem>
      <MenuItem onSelect={() => chooseTheme("auto")}><Monitor aria-hidden className="h-4 w-4" /> Follow this device</MenuItem>
      <MenuSeparator />
      <MenuItem onSelect={signOut}><LogOut aria-hidden className="h-4 w-4" /> Sign out</MenuItem>
    </Menu>
  );
}
