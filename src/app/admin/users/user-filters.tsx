"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Loader2, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/utils";

const ROLES = [
  { value: "ALL", label: "Hammasi" },
  { value: "TEACHER", label: "O'qituvchilar" },
  { value: "CADET", label: "Kursantlar" },
  { value: "ADMIN", label: "Admin" },
];

/** Qidiruv va rol filtri. Qiymatlar URL'da saqlanadi — sahifa server tomonda filtrlaydi. */
export function UserFilters({ q, role }: { q: string; role: string }) {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [text, setText] = useState(q);
  const [pending, startTransition] = useTransition();

  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value && value !== "ALL") next.set(key, value);
    else next.delete(key);
    next.delete("new");
    startTransition(() => router.replace(`${pathname}?${next.toString()}`, { scroll: false }));
  }

  // Yozish to'xtagach 300 ms o'tib qidiradi
  useEffect(() => {
    if (text === q) return;
    const id = setTimeout(() => update("q", text.trim()), 300);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="relative w-full sm:max-w-xs">
        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t("F.I.Sh. yoki login bo'yicha qidirish")}
          className="pl-9"
          aria-label={t("Qidirish")}
        />
        {pending && <Loader2 className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />}
      </div>
      <div className="flex gap-1 overflow-x-auto rounded-lg bg-muted p-1" role="tablist" aria-label={t("Rol bo'yicha filtr")}>
        {ROLES.map((r) => (
          <button
            key={r.value}
            type="button"
            role="tab"
            aria-selected={role === r.value}
            onClick={() => update("role", r.value)}
            className={cn(
              "shrink-0 rounded-md px-3 py-1.5 text-sm font-medium transition",
              role === r.value ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t(r.label)}
          </button>
        ))}
      </div>
    </div>
  );
}
