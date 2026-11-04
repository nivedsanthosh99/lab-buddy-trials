import { LocationPath, Logo } from "@labfetch/ui";
import { useMutation, useQuery } from "@tanstack/react-query";
import { LogIn, LogOut, PackageX, Search } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router";

import { itemsApi, type ItemAction } from "@/api/items";
import { scanningApi } from "@/api/scanning";
import type { ItemDetail } from "@/api/types";
import { LazyCameraScanner } from "@/components/scanner/lazy-camera-scanner";
import { Alert, ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useActionToast } from "@/features/items/action-toast";
import { StatusBadge } from "@/features/items/status-badge";

/**
 * At the freezer, on a phone, with gloves on: scan, then one big tap.
 * Every action is at most three taps from opening this page.
 */
/** Bench mode is always dark and glove-sized, whatever the person's display setting. */
function useBenchAppearance() {
  useEffect(() => {
    const root = document.documentElement;
    const previousTheme = root.getAttribute("data-theme");
    root.setAttribute("data-theme", "dark");
    root.setAttribute("data-bench", "");
    return () => {
      root.removeAttribute("data-bench");
      if (previousTheme) root.setAttribute("data-theme", previousTheme);
      else root.removeAttribute("data-theme");
    };
  }, []);
}

export function BenchPage() {
  useBenchAppearance();
  const codeInput = useRef<HTMLInputElement>(null);
  const [typedCode, setTypedCode] = useState("");
  const [cameraIsOn, setCameraIsOn] = useState(false);
  const [itemId, setItemId] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const item = useQuery({ queryKey: ["item", itemId], queryFn: () => itemsApi.get(itemId!), enabled: itemId !== null });

  const lookUp = useMutation({
    mutationFn: (code: string) => scanningApi.resolve(code),
    onSuccess: (result) => {
      setTypedCode("");
      if (result.kind === "item") { setItemId(result.id); setMessage(null); }
      else if (result.kind === "no_access") setMessage(`You don't have access to this.${result.owning_group_name ? ` Ask ${result.owning_group_name}.` : ""}`);
      else if (result.kind === "storage_node") setMessage("That's a box. Scan a tube instead, or open the box on the Storage page.");
      else setMessage("Unknown code. Save it on the Scan page to describe it later.");
      codeInput.current?.focus();
    },
  });
  const submit = (event: FormEvent) => { event.preventDefault(); if (typedCode.trim()) lookUp.mutate(typedCode.trim()); };

  return (
    <div className="mx-auto flex min-h-screen max-w-lg flex-col gap-4 p-4">
      <header className="flex items-center justify-between">
        <span className="flex items-center gap-2"><Logo variant="icon" size={28} /><span className="text-h3">Bench mode</span></span>
        <Link to="/"><Button>Exit</Button></Link>
      </header>
      <form onSubmit={submit} className="flex gap-2">
        <label className="relative flex-1">
          <span className="sr-only">Scan or type a code</span>
          <Search aria-hidden className="absolute left-3 top-4 h-5 w-5 text-muted-foreground" />
          <Input ref={codeInput} autoFocus className="h-14 pl-10 text-lead" placeholder="Scan or type a code" value={typedCode} onChange={(event) => setTypedCode(event.target.value)} />
        </label>
        <Button type="submit" size="large">Go</Button>
      </form>
      {cameraIsOn ? <LazyCameraScanner onScan={(text) => lookUp.mutate(text)} /> : <Button variant="secondary" size="large" onClick={() => setCameraIsOn(true)}>Use the camera</Button>}
      {message && <Alert tone="info">{message}</Alert>}
      <ErrorMessage error={lookUp.error} />
      {item.data && <BenchItemCard item={item.data} onChanged={() => item.refetch()} />}
    </div>
  );
}

function BenchItemCard({ item, onChanged }: { item: ItemDetail; onChanged: () => void }) {
  const showActionToast = useActionToast();
  const action = useMutation({
    mutationFn: (name: ItemAction) => itemsApi.act(item.id, name),
    onSuccess: (_updatedItem, name) => {
      onChanged();
      showActionToast(name, item.name, () => action.mutate("undo"));
    },
  });
  return (
    <Card className="flex flex-col gap-4">
      <div>
        <Link to={`/items/${item.id}`} className="text-h3 font-bold underline">{item.name}</Link>
        <div className="mt-1 flex items-center gap-2"><StatusBadge status={item.status} /></div>
        <p className="mt-2 text-lead">
          {item.location ? <LocationPath segments={item.location.slot_name ? [...item.location.breadcrumb, item.location.slot_name] : item.location.breadcrumb} /> : "No location"}
        </p>
      </div>
      <div className="grid grid-cols-1 gap-3">
        {item.status === "in_storage" && <Button variant="primary" size="large" onClick={() => action.mutate("take-out")}><LogOut aria-hidden className="h-5 w-5" /> Take out</Button>}
        {item.status === "taken_out" && <Button variant="primary" size="large" onClick={() => action.mutate("put-back")}><LogIn aria-hidden className="h-5 w-5" /> Put back</Button>}
        {(item.status === "in_storage" || item.status === "taken_out") && (
          <Button size="large" variant="secondary" onClick={() => action.mutate("used-up")}><PackageX aria-hidden className="h-5 w-5" /> Used up</Button>
        )}
      </div>
      <ErrorMessage error={action.error} />
    </Card>
  );
}
