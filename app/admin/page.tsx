import Link from "next/link";
import { headers } from "next/headers";
import { createClient } from "@supabase/supabase-js";
import { buildEmergencySnapshotUrl } from "@/lib/store";

export const dynamic = "force-dynamic";

function getSupabaseServer() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  return createClient(url, key, { auth: { persistSession: false } });
}

async function resolveOrigin(): Promise<string> {
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/+$/, "");
  }
  const hdrs = await headers();
  const host = hdrs.get("x-forwarded-host") || hdrs.get("host");
  if (host) {
    const proto =
      hdrs.get("x-forwarded-proto") ||
      (host.includes("localhost") ? "http" : "https");
    return `${proto}://${host}`;
  }
  return "https://lyfevault-bay.vercel.app";
}

function normalizeDisplayCardId(raw: string | null | undefined): string {
  const trimmed = (raw || "").trim().toUpperCase();
  if (!trimmed) return "";
  if (/^(1[0-9]{3}|2000)$/.test(trimmed)) {
    return `LV-${trimmed}`;
  }
  const compact = trimmed.replace(/[^A-Z0-9]/g, "");
  if (compact.startsWith("LV") && compact.length > 2) {
    return `LV-${compact.slice(2)}`;
  }
  return trimmed;
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ passcode?: string }>;
}) {
  const resolvedParams = await searchParams;
  const providedPasscode = resolvedParams.passcode;
  const requiredPasscode = process.env.ADMIN_PASSCODE || "lyfevault2026";

  if (providedPasscode !== requiredPasscode) {
    return (
      <main className="mx-auto max-w-md px-4 py-16">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">
            Admin Access Required
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Enter the secure admin passcode to access the registered profiles and
            generated QR links.
          </p>
          <form method="GET" className="mt-6 flex gap-2">
            <input
              type="password"
              name="passcode"
              placeholder="Enter passcode"
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              required
            />
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              Access
            </button>
          </form>
        </div>
      </main>
    );
  }

  const supabase = getSupabaseServer();
  const [{ data: profiles, error }, { data: dependents }] = await Promise.all([
    supabase
      .from("profiles")
      .select("auth_user_id, name, email, card_id, main_profile_id")
      .order("card_id", { ascending: true }),
    supabase
      .from("dependents")
      .select("id, name, assigned_email, relationship, card_id")
      .order("card_id", { ascending: true }),
  ]);

  const baseUrl = await resolveOrigin();

  const rows = [
    ...(profiles ?? []).map((p, index) => ({
      key: p.auth_user_id || p.email || `profile-${index}`,
      name: p.name || "Unnamed Member",
      subLabel: p.email || "No email",
      roleBadge: "Primary",
      cardId: normalizeDisplayCardId(p.card_id),
    })),
    ...(dependents ?? []).map((d, index) => ({
      key: d.id || d.assigned_email || `dependent-${index}`,
      name: d.name || "Unnamed Dependent",
      subLabel: d.assigned_email || d.relationship || "Dependent",
      roleBadge: d.relationship || "Dependent",
      cardId: normalizeDisplayCardId(d.card_id),
    })),
  ];

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="text-2xl font-bold text-slate-900">
          Admin Control Dashboard
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Viewing registered profiles and dependents with their direct public
          emergency snapshot links.
        </p>
      </div>

      {error ? (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Error loading profiles: {error.message}
        </div>
      ) : rows.length === 0 ? (
        <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-8 text-center text-slate-500">
          No registered profiles found in the database.
        </div>
      ) : (
        <div className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
                <tr>
                  <th className="px-6 py-4">Member Name</th>
                  <th className="px-6 py-4">Account / Type</th>
                  <th className="px-6 py-4">Card ID</th>
                  <th className="px-6 py-4">Public Snapshot Link</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {rows.map((item) => {
                  const identifier = item.cardId || "UNASSIGNED";
                  const snapshotUrl = item.cardId
                    ? buildEmergencySnapshotUrl(item.cardId, baseUrl)
                    : null;

                  return (
                    <tr key={item.key} className="hover:bg-slate-50/50">
                      <td className="px-6 py-4 font-semibold text-slate-900">
                        {item.name}
                      </td>
                      <td className="px-6 py-4 font-mono text-xs text-slate-500">
                        {item.subLabel}{" "}
                        <span className="ml-1 rounded bg-slate-100 px-1.5 py-0.5 font-sans text-[11px] font-medium text-slate-600">
                          {item.roleBadge}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-1 font-mono text-xs font-medium text-slate-800">
                          {identifier}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {snapshotUrl ? (
                          <Link
                            href={snapshotUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block max-w-xs break-all font-mono text-xs text-blue-600 hover:underline"
                          >
                            {snapshotUrl}
                          </Link>
                        ) : (
                          <span className="font-mono text-xs text-slate-400">
                            No Card ID assigned
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </main>
  );
}
