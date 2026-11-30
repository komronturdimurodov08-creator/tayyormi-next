import { UsersRound } from "lucide-react";
import { PageHeader } from "@/components/shell/app-shell";
import { requireRole } from "@/lib/auth/session";
import { getT } from "@/i18n/server";
import { db } from "@/lib/db";
import { CreateGroupDialog, GroupCard } from "./group-client";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Guruhlar") };
}

export default async function GroupsPage() {
  const admin = await requireRole("ADMIN");
  const t = await getT();
  const [groups, unassigned] = await Promise.all([
    db.group.findMany({
      where: { structureId: admin.structureId },
      orderBy: { name: "asc" },
      include: {
        users: {
          where: { role: "CADET" },
          orderBy: { fullName: "asc" },
          select: { id: true, fullName: true, login: true, isBlocked: true },
        },
      },
    }),
    db.user.findMany({
      where: { structureId: admin.structureId, role: "CADET", groupId: null },
      orderBy: { fullName: "asc" },
      select: { id: true, fullName: true, login: true },
    }),
  ]);

  return (
    <>
      <PageHeader
        title={t("Guruhlar")}
        description={
          unassigned.length
            ? t("{n} ta kursant hali guruhga biriktirilmagan", { n: unassigned.length })
            : t("Barcha kursantlar guruhlarga biriktirilgan")
        }
        actions={<CreateGroupDialog />}
      />

      {groups.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed bg-card px-6 py-16 text-center">
          <UsersRound className="size-10 text-muted-foreground" />
          <p className="mt-3 font-medium">{t("Hali guruh yo'q")}</p>
          <p className="text-sm text-muted-foreground">{t("Birinchi guruhni yarating va kursantlarni biriktiring")}</p>
        </div>
      ) : (
        <div className="grid gap-5 xl:grid-cols-2">
          {groups.map((g) => (
            <GroupCard key={g.id} group={{ id: g.id, name: g.name, members: g.users }} unassigned={unassigned} />
          ))}
        </div>
      )}
    </>
  );
}
