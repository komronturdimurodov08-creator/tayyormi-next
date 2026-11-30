"use client";

import { useActionState, useState } from "react";
import { AlertCircle, Eye, EyeOff, Loader2, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useT } from "@/i18n/client";
import { loginAction, type LoginState } from "./actions";

/** Shisha (shaffof) kartochka ustida: oq yozuv, yarim shaffof maydonlar, oltin tugma. */
const FIELD =
  "h-12 rounded-xl border-white/25 bg-white/10 text-white shadow-none backdrop-blur-sm placeholder:text-white/40 focus-visible:border-gold/70 focus-visible:ring-gold/30 dark:bg-white/10";

export function LoginForm({ structure, next, notice }: { structure: string; next?: string; notice?: string }) {
  const t = useT();
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, {});
  const [show, setShow] = useState(false);
  const message = state.error ?? notice;

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="structure" value={structure} />
      {next && <input type="hidden" name="next" value={next} />}

      {message && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-300/40 bg-red-500/20 p-3 text-sm text-red-50 backdrop-blur-sm"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          {message}
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="login" className="text-white/90">
          {t("auth.login")}
        </Label>
        <Input
          id="login"
          name="login"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          defaultValue={state.login}
          className={FIELD}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="password" className="text-white/90">
          {t("auth.password")}
        </Label>
        <div className="relative">
          <Input
            id="password"
            name="password"
            type={show ? "text" : "password"}
            autoComplete="current-password"
            required
            className={`${FIELD} pr-12`}
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            aria-label={show ? t("Parolni yashirish") : t("Parolni ko'rsatish")}
            className="absolute inset-y-0 right-0 grid w-12 place-items-center text-white/60 hover:text-white"
          >
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </div>

      <Button
        type="submit"
        disabled={pending}
        className="h-12 w-full rounded-xl bg-gold text-base font-semibold text-gold-foreground shadow-lg shadow-black/20 hover:bg-gold/90"
      >
        {pending ? <Loader2 className="animate-spin" /> : <LogIn />}
        {pending ? t("auth.submitting") : t("auth.submit")}
      </Button>
    </form>
  );
}
