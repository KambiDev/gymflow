import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LogIn, Search } from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requireOrgSession } from "@/lib/session";
import {
  listAttendanceToday,
  searchActiveMembersForCheckIn,
} from "@/server/attendance/repository";

import { CheckInButton } from "./check-in-button";

export const instant = false;
export const metadata: Metadata = { title: "Entradas" };

const timeFormat = new Intl.DateTimeFormat("es-NI", {
  hour: "numeric",
  minute: "2-digit",
  timeZone: "America/Managua",
});

function searchHref(query: string, page: number) {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (page > 1) params.set("page", String(page));
  const search = params.toString();
  return search ? `/dashboard/attendance?${search}` : "/dashboard/attendance";
}

export default async function AttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[]; page?: string | string[] }>;
}) {
  const session = await requireOrgSession();
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 80) : "";
  const rawPage = typeof params.page === "string" ? params.page : "1";
  const page = /^\d{1,6}$/.test(rawPage) ? Math.max(1, Number(rawPage)) : 1;

  const organizationId = session.user.organizationId;
  const { entries, total } = await listAttendanceToday(organizationId);
  const checkedInIds = new Set(entries.map((entry) => entry.memberId));

  const results = query
    ? await searchActiveMembersForCheckIn(organizationId, query, page)
    : null;
  const pageCount = results
    ? Math.max(1, Math.ceil(results.total / results.pageSize))
    : 1;
  if (results && page > pageCount) redirect(searchHref(query, pageCount));

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 p-6 lg:p-10">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">Entradas</h1>
        <p className="text-sm text-muted-foreground">
          Registro de llegadas de {session.user.organizationName}. Cada socio
          puede registrar una entrada por día.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <LogIn data-icon="inline-start" aria-hidden />
            Entradas de hoy
          </CardTitle>
          <CardDescription>
            {total} {total === 1 ? "socio ha llegado" : "socios han llegado"}{" "}
            hoy en Nicaragua.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {entries.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <LogIn aria-hidden />
                </EmptyMedia>
                <EmptyTitle>Sin entradas hoy</EmptyTitle>
                <EmptyDescription>
                  Busca un socio abajo para registrar su llegada.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Hora</TableHead>
                    <TableHead>Socio</TableHead>
                    <TableHead>Plan</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {entries.map((entry) => (
                    <TableRow key={entry.id}>
                      <TableCell className="font-mono">
                        {timeFormat.format(entry.checkedInAt)}
                      </TableCell>
                      <TableCell className="font-medium">
                        {entry.member.firstName} {entry.member.lastName}
                      </TableCell>
                      <TableCell>{entry.member.plan?.name ?? "Sin plan"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Registrar entrada</CardTitle>
          <CardDescription>
            Busca por nombre o teléfono entre los socios activos.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <form action="/dashboard/attendance" className="flex flex-wrap gap-2">
            <Input
              type="search"
              name="q"
              placeholder="Ej. Ana, 8888…"
              defaultValue={query}
              maxLength={80}
              className="max-w-sm flex-1"
              aria-label="Buscar socio para registrar entrada"
            />
            <Button type="submit" variant="outline">
              <Search data-icon="inline-start" aria-hidden />
              Buscar
            </Button>
          </form>

          {!results ? (
            <p className="text-sm text-muted-foreground">
              Escribe un nombre o teléfono y pulsa Buscar.
            </p>
          ) : results.members.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No hay socios activos que coincidan con “{query}”.
            </p>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Socio</TableHead>
                      <TableHead>Teléfono</TableHead>
                      <TableHead>Plan</TableHead>
                      <TableHead>
                        <span className="sr-only">Acciones</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {results.members.map((member) => (
                      <TableRow key={member.id}>
                        <TableCell className="font-medium">
                          {member.firstName} {member.lastName}
                        </TableCell>
                        <TableCell>{member.phone ?? "—"}</TableCell>
                        <TableCell>
                          {member.plan?.name ?? "Sin plan"}
                        </TableCell>
                        <TableCell>
                          <CheckInButton
                            memberId={member.id}
                            alreadyCheckedIn={checkedInIds.has(member.id)}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              {pageCount > 1 ? (
                <nav
                  aria-label="Páginas de resultados"
                  className="flex items-center justify-between gap-2 text-sm text-muted-foreground"
                >
                  <span>
                    Página {page} de {pageCount}
                  </span>
                  <div className="flex gap-2">
                    {page > 1 ? (
                      <Link
                        href={searchHref(query, page - 1)}
                        className={buttonVariants({
                          variant: "outline",
                          size: "sm",
                        })}
                      >
                        Anterior
                      </Link>
                    ) : null}
                    {page < pageCount ? (
                      <Link
                        href={searchHref(query, page + 1)}
                        className={buttonVariants({
                          variant: "outline",
                          size: "sm",
                        })}
                      >
                        Siguiente
                      </Link>
                    ) : null}
                  </div>
                </nav>
              ) : null}
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
