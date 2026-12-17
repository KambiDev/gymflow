import { AppShell } from "@/components/layout/app-shell";
import { requirePlatformOwner } from "@/lib/session";

// La sesión del dueño se lee en cada request (Cache Components).
export const instant = false;

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requirePlatformOwner();

  return (
    <AppShell
      scope="owner"
      role="platform_owner"
      userName={session.user.name ?? null}
      orgLabel={null}
      roleLabel="Dueño de plataforma"
    >
      {children}
    </AppShell>
  );
}
