import { AppShell } from "@/components/layout/app-shell";
import { requireOrgSession } from "@/lib/session";

// Las rutas autenticadas leen la sesión en cada request, por lo que el shell
// no puede prerenderizarse como shell estático (Cache Components).
export const instant = false;

const roleLabels: Record<string, string> = {
  admin: "Administrador",
  staff: "Personal",
};

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireOrgSession();

  return (
    <AppShell
      scope="dashboard"
      role={session.user.role}
      userName={session.user.name ?? null}
      orgLabel={session.user.organizationName}
      roleLabel={roleLabels[session.user.role] ?? session.user.role}
    >
      {children}
    </AppShell>
  );
}
