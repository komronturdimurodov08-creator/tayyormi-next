"use client";

import { useState, useTransition } from "react";
import { KeyRound, Loader2, Lock, LockOpen, MoreHorizontal, Pencil } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useT } from "@/i18n/client";
import { TempPasswordDialog } from "@/components/shell/temp-password-dialog";
import { resetPasswordAction, toggleBlockAction } from "../actions";
import { UserFormDialog, type EditableUser } from "./user-form-dialog";

/** Jadval qatoridagi amallar: tahrirlash (login ham), parolni tiklash, bloklash. */
export function UserRowActions({
  user,
  groups,
}: {
  user: EditableUser & { isBlocked: boolean };
  groups: { id: string; name: string }[];
}) {
  const t = useT();
  const [editOpen, setEditOpen] = useState(false);
  const [temp, setTemp] = useState<{ login: string; password: string } | null>(null);
  const [pending, startTransition] = useTransition();

  function resetPassword() {
    if (!confirm(t("{name} uchun yangi vaqtinchalik parol yaratilsinmi? Eski parol ishlamay qoladi.", { name: user.fullName }))) return;
    startTransition(async () => {
      const res = await resetPasswordAction(user.id);
      if (res.ok && res.tempPassword && res.login) setTemp({ login: res.login, password: res.tempPassword });
      else toast.error(res.error ?? t("Xatolik"));
    });
  }

  function toggleBlock() {
    const msg = user.isBlocked
      ? t("{name} blokdan chiqarilsinmi?", { name: user.fullName })
      : t("{name} bloklansinmi? U tizimga kira olmaydi", { name: user.fullName });
    if (!confirm(msg)) return;
    startTransition(async () => {
      const res = await toggleBlockAction(user.id);
      if (res.ok) toast.success(user.isBlocked ? t("Blokdan chiqarildi") : t("Bloklandi"));
      else toast.error(res.error ?? t("Xatolik"));
    });
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label={t("Amallar")} disabled={pending}>
            {pending ? <Loader2 className="animate-spin" /> : <MoreHorizontal />}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuItem onSelect={() => setEditOpen(true)}>
            <Pencil /> {t("Tahrirlash")}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={resetPassword}>
            <KeyRound /> {t("Parolni tiklash")}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={toggleBlock} variant={user.isBlocked ? "default" : "destructive"}>
            {user.isBlocked ? <LockOpen /> : <Lock />}
            {user.isBlocked ? t("Blokdan chiqarish") : t("Bloklash")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <UserFormDialog groups={groups} user={user} open={editOpen} onOpenChange={setEditOpen} />
      <TempPasswordDialog data={temp} onClose={() => setTemp(null)} />
    </>
  );
}
