import Link from "next/link";
import { createClient } from "@supabase/supabase-js";

type Props = {
  params: Promise<{ vault_id: string }>;
};

function getSupabaseServer() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  return createClient(url, key, { auth: { persistSession: false } });
}

function normalizeCardLookup(raw: string) {
  const clean = decodeURIComponent(raw).trim();
  const compact = clean.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const hyphenated =
    compact.startsWith("LV") && compact.length > 2
      ? `LV-${compact.slice(2)}`
      : clean;
  return Array.from(new Set([clean, compact, hyphenated])).filter(Boolean);
}

export default async function EmergencyVaultPage({ params }: Props) {
  const { vault_id } = await params;
  const candidates = normalizeCardLookup(vault_id);
  const supabase = getSupabaseServer();

  let profileMatch: Record<string, any> | null = null;
  for (const token of candidates) {
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .or(`vault_id.eq.${token},card_id.eq.${token}`)
      .maybeSingle();
    if (data) {
      profileMatch = data;
      break;
    }
  }

  let dependentMatch: Record<string, any> | null = null;
  if (!profileMatch) {
    for (const token of candidates) {
      const { data } = await supabase
        .from("dependents")
        .select("*")
        .eq("vault_id", token)
        .maybeSingle();
      if (data) {
        dependentMatch = data;
        break;
      }
    }
  }

  const record = profileMatch || dependentMatch;
  const isDependent = !profileMatch && Boolean(dependentMatch);

  let relatedDependents: Record<string, any>[] = [];
  if (profileMatch) {
    const ownerId = profileMatch.auth_user_id || profileMatch.user_id;
    if (profileMatch.vault_id) {
      const { data } = await supabase
        .from("dependents")
        .select("*")
        .eq("vault_id", profileMatch.vault_id);
      if (data?.length) relatedDependents = data;
    }
    if (!relatedDependents.length && ownerId) {
      const { data } = await supabase
        .from("dependents")
        .select("*")
        .or(`user_id.eq.${ownerId},profile_id.eq.${profileMatch.id}`);
      if (data) relatedDependents = data;
    }
  }

  if (!record) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-xl border border-red-200 bg-red-50 p-6">
          <h1 className="text-xl font-bold text-red-900">
            Emergency Vault Not Found
          </h1>
          <p className="mt-2 text-sm text-red-800">
            No active profile or dependent record matched{" "}
            <span className="font-mono font-semibold">{vault_id}</span>.
          </p>
          <div className="mt-4 flex gap-3">
            <Link
              href="/"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white"
            >
              Return Home
            </Link>
            <Link
              href="/checkout"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-900"
            >
              Activate a Vault
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const displayName =
    record.name || record.full_name || record.profile_name || "LyfeVault Member";
  const bloodGroup = record.blood_group || "Not specified";
  const allergies = record.allergies || "None listed";
  const conditions = record.medical_conditions || "None listed";
  const contactName =
    record.emergency_contact_name || record.emergency_contact || "Emergency Contact";
  const contactPhone = record.emergency_contact_phone || "";
  const expiryDate = record.expiry_date ? new Date(record.expiry_date) : null;
  const isExpired = expiryDate ? expiryDate.getTime() < Date.now() : false;

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-red-600 px-4 py-3 text-white">
        <span className="text-sm font-semibold uppercase tracking-wide">
          Public Emergency Snapshot — No Login Required
        </span>
        <span className="rounded bg-white/15 px-2.5 py-0.5 font-mono text-xs">
          ID: {record.vault_id || record.card_id || vault_id}
        </span>
      </div>

      {isExpired && (
        <div className="mb-6 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-950">
          <p className="font-semibold">Vault Coverage Expired</p>
          <p className="mt-1 text-sm">
            This vault expired on{" "}
            {expiryDate?.toLocaleDateString("en-IN", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })}
            . Medical summary remains visible for emergency responders, while card
            renewal may be pending.
          </p>
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              {isDependent ? `Dependent (${record.relationship || "Family"})` : "Primary Profile"}
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              {displayName}
            </h1>
          </div>
          <div className="rounded-xl bg-red-50 px-4 py-2 text-center border border-red-200">
            <div className="text-xs font-semibold uppercase text-red-700">
              Blood Group
            </div>
            <div className="text-2xl font-extrabold text-red-700">
              {bloodGroup}
            </div>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50 p-4">
            <h2 className="text-xs font-semibold uppercase text-slate-500">
              Allergies
            </h2>
            <p className="mt-1 text-sm font-medium text-slate-900">
              {allergies}
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 p-4">
            <h2 className="text-xs font-semibold uppercase text-slate-500">
              Medical Conditions
            </h2>
            <p className="mt-1 text-sm font-medium text-slate-900">
              {conditions}
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
          <h2 className="text-xs font-semibold uppercase text-emerald-800">
            Emergency Contact
          </h2>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-slate-900">{contactName}</p>
              <p className="text-sm text-slate-700">
                {contactPhone || "Phone number not listed"}
              </p>
            </div>
            {contactPhone && (
              <a
                href={`tel:${contactPhone.replace(/[^+\d]/g, "")}`}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Call Now
              </a>
            )}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
          <Link
            href="/login"
            className="rounded-lg border border-slate-300 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            PIN-Protected Zone 2 Medical Vault
          </Link>
          {expiryDate && (
            <span className="text-xs text-slate-500">
              Valid through{" "}
              {expiryDate.toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })}
            </span>
          )}
        </div>
      </section>

      {relatedDependents.length > 0 && (
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">
            Linked Dependents
          </h2>
          <div className="mt-3 divide-y divide-slate-100">
            {relatedDependents.map((dep, idx) => (
              <div
                key={dep.id || idx}
                className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
              >
                <div>
                  <span className="font-semibold text-slate-900">
                    {dep.name || dep.full_name || "Dependent"}
                  </span>{" "}
                  <span className="text-slate-500">
                    ({dep.relationship || "Member"}) • Blood:{" "}
                    {dep.blood_group || "N/A"}
                  </span>
                </div>
                {dep.vault_id && (
                  <Link
                    href={`/emergency/${dep.vault_id}`}
                    className="font-mono text-xs font-medium text-blue-600 underline"
                  >
                    /emergency/{dep.vault_id}
                  </Link>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
