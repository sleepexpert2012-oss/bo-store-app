import { AppShell } from "@/components/app-shell";
import { requireProfile } from "@/features/auth/session";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireProfile();
  return <AppShell profile={profile}>{children}</AppShell>;
}
