import { AppShell } from "@/components/shell/app-shell";
import { requireRole } from "@/lib/auth/session";

/** Server tomonida rol tekshiruvi: faqat CADET kiradi. */
export default async function Layout({ children }: { children: React.ReactNode }) {
  const user = await requireRole("CADET");
  return <AppShell user={user}>{children}</AppShell>;
}
