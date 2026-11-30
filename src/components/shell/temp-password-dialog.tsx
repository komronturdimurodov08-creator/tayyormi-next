"use client";

import { useState } from "react";
import { Check, Copy, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n/client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/**
 * Vaqtinchalik parolni bir marta ko'rsatadi. Parol bazada faqat xesh sifatida saqlanadi,
 * shuning uchun oyna yopilgach uni qayta ko'rib bo'lmaydi.
 */
export function TempPasswordDialog({
  data,
  onClose,
}: {
  data: { login: string; password: string } | null;
  onClose: () => void;
}) {
  const t = useT();
  const [copied, setCopied] = useState(false);

  async function copy() {
    if (!data) return;
    try {
      await navigator.clipboard.writeText(t("Login: {login}\nParol: {password}", { login: data.login, password: data.password }));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard ruxsat berilmasa — foydalanuvchi qo'lda ko'chiradi */
    }
  }

  return (
    <Dialog open={!!data} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <span className="mb-2 grid size-11 place-items-center rounded-xl bg-gold/20 text-gold-foreground">
            <KeyRound className="size-5" />
          </span>
          <DialogTitle>{t("Vaqtinchalik parol")}</DialogTitle>
          <DialogDescription>
            {t("Uni foydalanuvchiga bering. Birinchi kirishda parolni almashtirish so'raladi. Bu oyna yopilgach parol qayta ko'rsatilmaydi.")}
          </DialogDescription>
        </DialogHeader>
        {data && (
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-lg border bg-muted/50 p-4 font-mono text-sm">
            <dt className="text-muted-foreground">{t("Login")}</dt>
            <dd className="font-semibold">{data.login}</dd>
            <dt className="text-muted-foreground">{t("Parol")}</dt>
            <dd className="font-semibold tracking-wide">{data.password}</dd>
          </dl>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={copy}>
            {copied ? <Check /> : <Copy />}
            {copied ? t("Nusxalandi") : t("Nusxalash")}
          </Button>
          <Button onClick={onClose}>{t("Tayyor")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
