import Link from "next/link";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ vault_id: string }>;
};

type EmergencyContactRecord = {
  name?: string;
  relation?: string;
  phone?: string;
};

function getSupabaseServer() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  return createClient(url, key, { auth: { persistSession: false } });
}

function normalizeCardId(raw: string): string {
  const decoded = decodeURIComponent(raw).trim();
  const compact = decoded.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (compact.startsWith("LV") && compact.length > 2) {
    return `LV-${compact.slice(2)}`;
  }
  return decoded.toUpperCase();
}

function formatStringList(value: unknown, fallback: string): string {
  if (Array.isArray(value)) {
    const items = value.map((item) => String(item).trim()).filter(Boolean);
    return items.length > 0 ? items.join(", ") : fallback;
  }
  if (typeof value === "string" && value.trim()) {
    return value.trim();
  }
  return fallback;
}

function extractRpcRecord(rpcData: unknown): Record<string, unknown> | null {
  if (!rpcData) return null;
  if (Array.isArray(rpcData)) {
    const first = rpcData[0];
    return first && typeof first === "object" ? (first as Record<string, unknown>) : null;
  }
  if (typeof rpcData === "object") {
    const obj = rpcData as Record<string, unknown>;
    if (obj.found === false) return null;
    if (obj.profile && typeof obj.profile === "object") {
      return obj.profile as Record<string, unknown>;
    }
    return obj;
  }
  return null;
}

export default async function EmergencyVaultPage({ params }: Props) {
  const { vault_id } = await params;
  const normalizedId = normalizeCardId(vault_id);
  const supabase = getSupabaseServer();

  const { data: rpcData } = await supabase.rpc("emergency_lookup_card", {
    p_card_id: normalizedId,
  });

  let record = extractRpcRecord(rpcData);

  if (!record && normalizedId) {
    const { data: profileRow } = await supabase
      .from("profiles")
      .select("name, dob, blood_group, gender, card_id, allergies, conditions, medications, contacts")
      .ilike("card_id", normalizedId)
      .maybeSingle();

    if (profileRow) {
      record = { ...(profileRow as Record<string, unknown>), source: "profile" };
    } else {
      const { data: dependentRow } = await supabase
        .from("dependents")
        .select("name, dob, blood_group, card_id, allergies, conditions, medications, contacts")
        .ilike("card_id", normalizedId)
        .maybeSingle();

      if (dependentRow) {
        record = { ...(dependentRow as Record<string, unknown>), source: "dependent" };
      }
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
            <span className="font-mono font-semibold">{normalizedId || vault_id}</span>.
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

  const displayName = String(record.name || "LyfeVault Member");
  const bloodGroup = String(record.blood_group || "Not specified");
  const allergies = formatStringList(record.allergies, "None listed");
  const conditions = formatStringList(record.conditions, "None listed");
  const medications = formatStringList(record.medications, "None listed");
  const isDependent = record.source === "dependent";

  const contacts = Array.isArray(record.contacts)
    ? (record.contacts as EmergencyContactRecord[])
    : [];
  const primaryContact = contacts[0];
  const contactName = primaryContact?.name || "Emergency Contact";
  const contactRelation = primaryContact?.relation ? ` (${primaryContact.relation})` : "";
  const contactPhone = primaryContact?.phone || "";

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-red-600 px-4 py-3 text-white">
        <span className="text-sm font-semibold uppercase tracking-wide">
          Public Emergency Snapshot — No Login Required
        </span>
        <span className="rounded bg-white/15 px-2.5 py-0.5 font-mono text-xs">
          ID: {String(record.card_id || normalizedId)}
        </span>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              {isDependent ? "Dependent Profile" : "Primary Profile"}
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              {displayName}
            </h1>
            {record.dob ? (
              <p className="mt-1 text-xs text-slate-500">
                DOB: <span className="font-medium text-slate-700">{String(record.dob)}</span>
              </p>
            ) : null}
          </div>
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-center">
            <div className="text-xs font-semibold uppercase text-red-700">
              Blood Group
            </div>
            <div className="text-2xl font-extrabold text-red-700">
              {bloodGroup}
            </div>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-3">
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

          <div className="rounded-xl bg-slate-50 p-4">
            <h2 className="text-xs font-semibold uppercase text-slate-500">
              Medications
            </h2>
            <p className="mt-1 text-sm font-medium text-slate-900">
              {medications}
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
          <h2 className="text-xs font-semibold uppercase text-emerald-800">
            Emergency Contact
          </h2>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-slate-900">
                {contactName}
                {contactRelation}
              </p>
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
        </div>
      </section>
    </main>
  );
}
