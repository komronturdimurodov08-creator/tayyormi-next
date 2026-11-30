"use client";

import { useActionState } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useT } from "@/i18n/client";
import { changePasswordAction, type ChangePasswordState } from "./actions";

export function ChangePasswordForm() {
  const t = useT();
  const [state, action, pending] = useActionState<ChangePasswordState, FormData>(changePasswordAction, {});
  const fields = [
    { name: "current", label: t("auth.change.current"), auto: "current-password" },
    { name: "next", label: t("auth.change.new"), auto: "new-password" },
    { name: "confirm", label: t("auth.change.confirm"), auto: "new-password" },
  ];
  return (
    <form action={action} className="space-y-4">
      {state.error && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          {state.error}
        </div>
      )}
      {fields.map((f) => (
        <div key={f.name} className="space-y-2">
          <Label htmlFor={f.name}>{f.label}</Label>
          <Input id={f.name} name={f.name} type="password" autoComplete={f.auto} required className="h-11" />
        </div>
      ))}
      <p className="text-xs text-muted-foreground">{t("auth.change.rules")}</p>
      <Button type="submit" disabled={pending} className="h-11 w-full">
        {pending && <Loader2 className="animate-spin" />}
        {t("auth.change.submit")}
      </Button>
    </form>
  );
}
