"use client";

import { useActionState, useEffect, useState } from "react";
import { AlertCircle, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n/client";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createUserAction, updateUserAction, type ActionResult } from "../actions";
import { TempPasswordDialog } from "@/components/shell/temp-password-dialog";

type Group = { id: string; name: string };
export type EditableUser = { id: string; fullName: string; login: string; role: "ADMIN" | "TEACHER" | "CADET"; groupId: string | null };

/**
 * Foydalanuvchi qo'shish / tahrirlash oynasi.
 * user berilsa — tahrirlash rejimi (login o'zgartiriladi, parol o'zgarmaydi).
 */
export function UserFormDialog({
  groups,
  user,
  defaultOpen = false,
  open: controlledOpen,
  onOpenChange,
}: {
  groups: Group[];
  user?: EditableUser;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const t = useT();
  const isEdit = !!user;
  const [innerOpen, setInnerOpen] = useState(defaultOpen);
  const open = controlledOpen ?? innerOpen;
  const setOpen = onOpenChange ?? setInnerOpen;

  const [role, setRole] = useState<string>(user?.role ?? "CADET");
  const [temp, setTemp] = useState<{ login: string; password: string } | null>(null);
  const [state, action, pending] = useActionState<ActionResult, FormData>(
    isEdit ? updateUserAction : createUserAction,
    { ok: false },
  );

  // Muvaffaqiyatli saqlangach: oynani yopish va (yangi akkaunt bo'lsa) parolni ko'rsatish
  useEffect(() => {
    if (!state.ok) return;
    setOpen(false);
    if (state.tempPassword && state.login) setTemp({ login: state.login, password: state.tempPassword });
    else toast.success(t("Saqlandi"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        {!isEdit && (
          <DialogTrigger asChild>
            <Button>
              <Plus />
              {t("Foydalanuvchi qo'shish")}
            </Button>
          </DialogTrigger>
        )}
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{isEdit ? t("Foydalanuvchini tahrirlash") : t("Yangi foydalanuvchi")}</DialogTitle>
            <DialogDescription>
              {isEdit
                ? t("Loginni o'zgartirsangiz, foydalanuvchi keyingi kirishda yangi loginni ishlatadi. Parol o'zgarmaydi.")
                : t("Akkaunt Bojxona tuzilmasiga biriktiriladi. Parol bo'sh qolsa, tizim o'zi yaratadi.")}
            </DialogDescription>
          </DialogHeader>

          <form action={action} className="space-y-4" key={open ? "open" : "closed"}>
            {isEdit && <input type="hidden" name="id" value={user.id} />}

            {state.error && (
              <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                {state.error}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="fullName">{t("F.I.Sh.")}</Label>
              <Input id="fullName" name="fullName" required defaultValue={user?.fullName} placeholder={t("Familiya Ism Sharif")} />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="login">{t("Login")}</Label>
                <Input
                  id="login"
                  name="login"
                  required
                  autoCapitalize="none"
                  spellCheck={false}
                  defaultValue={user?.login}
                  placeholder={t("masalan: kursant4")}
                />
              </div>
              {!isEdit && (
                <div className="space-y-2">
                  <Label htmlFor="password">{t("Vaqtinchalik parol")}</Label>
                  <Input id="password" name="password" autoComplete="new-password" placeholder={t("Avtomatik")} />
                </div>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>{t("Rol")}</Label>
                <Select name="role" value={role} onValueChange={setRole}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CADET">{t("roles.CADET")}</SelectItem>
                    <SelectItem value="TEACHER">{t("roles.TEACHER")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>{t("Guruh")}</Label>
                <Select name="groupId" defaultValue={user?.groupId ?? "none"} disabled={role !== "CADET"}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">{t("Guruhsiz")}</SelectItem>
                    {groups.map((g) => (
                      <SelectItem key={g.id} value={g.id}>
                        {g.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                {t("Bekor qilish")}
              </Button>
              <Button type="submit" disabled={pending}>
                {pending && <Loader2 className="animate-spin" />}
                {isEdit ? t("Saqlash") : t("Yaratish")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <TempPasswordDialog data={temp} onClose={() => setTemp(null)} />
    </>
  );
}
