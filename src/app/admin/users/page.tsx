import { Prisma, type Role } from "@prisma/client";
import { SearchX } from "lucide-react";
import { PageHeader } from "@/components/shell/app-shell";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { getT } from "@/i18n/server";
import { UserFilters } from "./user-filters";
import { OwnLoginDialog } from "./own-login-dialog";
import { UserFormDialog } from "./user-form-dialog";
import { UserRowActions } from "./user-row-actions";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Foydalanuvchilar") };
}

const ROLE_TONE: Record<Role, string> = {
  ADMIN: "bg-primary text-primary-foreground",
  TEACHER: "bg-gold/20 text-gold-foreground",
  CADET: "bg-secondary text-secondary-foreground",
};

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; role?: string; new?: string }>;
}) {
  const admin = await requireRole("ADMIN");
  const t = await getT();
  const sp = await searchParams;
  const q = sp.q?.trim() ?? "";
  const role = (["ADMIN", "TEACHER", "CADET"] as const).find((r) => r === sp.role);

  const where: Prisma.UserWhereInput = {
    structureId: admin.structureId,
    ...(role && { role }),
    ...(q && {
      OR: [
        { fullName: { contains: q, mode: "insensitive" } },
        { login: { contains: q, mode: "insensitive" } },
      ],
    }),
  };

  const [users, groups, total] = await Promise.all([
    db.user.findMany({
      where,
      orderBy: [{ role: "asc" }, { fullName: "asc" }],
      select: {
        id: true,
        login: true,
        fullName: true,
        role: true,
        isBlocked: true,
        mustChangePassword: true,
        groupId: true,
        group: { select: { name: true } },
      },
    }),
    db.group.findMany({ where: { structureId: admin.structureId }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    db.user.count({ where: { structureId: admin.structureId } }),
  ]);

  return (
    <>
      <PageHeader
        title={t("Foydalanuvchilar")}
        description={t("Jami {n} ta akkaunt. Foydalanuvchilarni faqat administrator yaratadi.", { n: total })}
        actions={<UserFormDialog groups={groups} defaultOpen={sp.new === "1"} />}
      />

      <div className="rounded-xl border bg-card shadow-xs">
        <div className="border-b p-4">
          <UserFilters q={q} role={role ?? "ALL"} />
        </div>

        {users.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <SearchX className="size-10 text-muted-foreground" />
            <p className="mt-3 font-medium">{t("Hech kim topilmadi")}</p>
            <p className="text-sm text-muted-foreground">{t("Qidiruv yoki filtrni o'zgartirib ko'ring")}</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-4">{t("F.I.Sh.")}</TableHead>
                <TableHead>{t("Login")}</TableHead>
                <TableHead>{t("Rol")}</TableHead>
                <TableHead className="hidden md:table-cell">{t("Guruh")}</TableHead>
                <TableHead>{t("Holat")}</TableHead>
                <TableHead className="w-12 pr-4" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => (
                <TableRow key={u.id} className={u.isBlocked ? "opacity-60" : undefined}>
                  <TableCell className="pl-4 font-medium">{u.fullName}</TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">{u.login}</TableCell>
                  <TableCell>
                    <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${ROLE_TONE[u.role]}`}>
                      {t(`roles.${u.role}`)}
                    </span>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">{u.group?.name ?? <span className="text-muted-foreground">—</span>}</TableCell>
                  <TableCell>
                    {u.isBlocked ? (
                      <Badge variant="destructive">{t("Bloklangan")}</Badge>
                    ) : u.mustChangePassword ? (
                      <Badge variant="outline">{t("Vaqtinchalik parol")}</Badge>
                    ) : (
                      <Badge variant="secondary" className="bg-ready-green/15 text-ready-green">
                        {t("Faol")}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="pr-4 text-right">
                    {u.role !== "ADMIN" && <UserRowActions user={u} groups={groups} />}
                    {u.id === admin.id && <OwnLoginDialog login={u.login} />}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </>
  );
}
