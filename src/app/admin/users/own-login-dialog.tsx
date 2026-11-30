"use client";

import { useState, useTransition } from "react";
import { Loader2, UserPen } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useT } from "@/i18n/client";
import { changeOwnLoginAction } from "../actions";

/** Administrator o'z loginini o'zgartiradi (jadvaldagi o'z qatori uchun). */
export function OwnLoginDialog({ login: current }: { login: string }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [login, setLogin] = useState(current);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await changeOwnLoginAction(login);
      if (res.ok) {
        setOpen(false);
        toast.success(t("Login o'zgartirildi: {login}", { login: res.login ?? "" }));
      } else setError(res.error ?? t("Xatolik"));
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) {
          setLogin(current);
          setError(null);
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={t("Loginni o'zgartirish")} title={t("Loginni o'zgartirish")}>
          <UserPen />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("Loginni o'zgartirish")}</DialogTitle>
          <DialogDescription>
            {t("Keyingi kirishda yangi loginni ishlatasiz. Parol o'zgarmaydi, siz tizimdan chiqib ketmaysiz.")}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="own-login">{t("Yangi login")}</Label>
            <Input
              id="own-login"
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              required
              autoCapitalize="none"
              spellCheck={false}
            />
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              {t("Bekor qilish")}
            </Button>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="animate-spin" />}
              {t("Saqlash")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
