import { createClient } from "@supabase/supabase-js"
import { EmergencySnapshotExtras } from "@/components/medivault/emergency-snapshot-extras"

export const dynamic = "force-dynamic"

type EmergencySnapshotData = {
  name?: string
  dob?: string
  blood_group?: string
  gender?: string
  card_id?: string
  allergies?: string[]
  conditions?: string[]
  medications?: string[]
  contacts?: { id?: string; name?: string; relation?: string; phone?: string }[]
}

function getSupabaseServer() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return null
  return createClient(url, key, { auth: { persistSession: false } })
}

function normalizeCardId(raw: string): string {
  const decoded = decodeURIComponent(raw).trim()
  const upper = decoded.toUpperCase()
  if (/^(1[0-9]{3}|2000)$/.test(upper)) {
    return `LV-${upper}`
  }
  const compact = upper.replace(/[^A-Z0-9]/g, "")
  if (compact.startsWith("LV") && compact.length > 2) {
    return `LV-${compact.slice(2)}`
  }
  return upper
}

function formatStringList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean)
  }
  if (typeof value === "string" && value.trim()) {
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean)
  }
  return []
}

function extractRpcRecord(rpcData: unknown): Record<string, unknown> | null {
  if (!rpcData) return null
  if (Array.isArray(rpcData)) {
    const first = rpcData[0]
    return first && typeof first === "object" ? (first as Record<string, unknown>) : null
  }
  if (typeof rpcData === "object") {
    const obj = rpcData as Record<string, unknown>
    if (obj.found === false) return null
    if (obj.profile && typeof obj.profile === "object") {
      return obj.profile as Record<string, unknown>
    }
    if (obj.data && typeof obj.data === "object") {
      return obj.data as Record<string, unknown>
    }
    return obj
  }
  return null
}

function normalizeSnapshotRecord(
  raw: Record<string, unknown>,
  fallbackCardId: string,
): EmergencySnapshotData {
  const contacts = Array.isArray(raw.contacts)
    ? raw.contacts.map((c, idx) => {
        const contact = (c && typeof c === "object" ? c : {}) as Record<string, unknown>
        return {
          id: String(contact.id ?? idx),
          name: contact.name ? String(contact.name) : undefined,
          relation: contact.relation ? String(contact.relation) : undefined,
          phone: contact.phone ? String(contact.phone) : undefined,
        }
      })
    : []

  return {
    name: raw.name ? String(raw.name) : undefined,
    dob: raw.dob ? String(raw.dob) : undefined,
    blood_group: raw.blood_group ? String(raw.blood_group) : undefined,
    gender: raw.gender ? String(raw.gender) : undefined,
    card_id: raw.card_id ? String(raw.card_id) : fallbackCardId,
    allergies: formatStringList(raw.allergies),
    conditions: formatStringList(raw.conditions),
    medications: formatStringList(raw.medications),
    contacts,
  }
}

export default async function EmergencySnapshotPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ id?: string; card?: string }>
}) {
  const { slug } = await params
  const { id, card } = await searchParams

  const rawIdentifier = (id || card || slug || "").trim()
  const normalizedCardId = normalizeCardId(rawIdentifier)
  const supabase = getSupabaseServer()

  let profile: EmergencySnapshotData | null = null

  if (supabase && normalizedCardId) {
    const { data: rpcData } = await supabase.rpc("emergency_lookup_card", {
      p_card_id: normalizedCardId,
    })
    let record = extractRpcRecord(rpcData)

    if (!record) {
      const { data: profileRow } = await supabase
        .from("profiles")
        .select("name, dob, blood_group, gender, card_id, allergies, conditions, medications, contacts")
        .ilike("card_id", normalizedCardId)
        .maybeSingle()

      if (profileRow) {
        record = profileRow as Record<string, unknown>
      } else {
        const { data: dependentRow } = await supabase
          .from("dependents")
          .select("name, dob, blood_group, card_id, allergies, conditions, medications, contacts")
          .ilike("card_id", normalizedCardId)
          .maybeSingle()

        if (dependentRow) {
          record = dependentRow as Record<string, unknown>
        }
      }
    }

    if (record) {
      profile = normalizeSnapshotRecord(record, normalizedCardId)
    }
  }

  const resolvedCardId = profile?.card_id || normalizedCardId || slug

  return (
    <main className="mx-auto min-h-screen max-w-md bg-slate-50 p-4 text-slate-900">
      <div className="rounded-2xl border border-red-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <span className="inline-block rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-700">
              EMERGENCY SNAPSHOT · READ-ONLY
            </span>
            <h1 className="mt-1 text-xl font-bold">{profile?.name || "Medical Profile"}</h1>
            <p className="text-xs text-slate-500">
              Card ID:{" "}
              <span className="font-mono font-semibold">
                {resolvedCardId}
              </span>
            </p>
          </div>
          {profile?.blood_group && (
            <div className="rounded-xl bg-red-600 px-3 py-2 text-center text-white">
              <p className="text-[10px] font-semibold uppercase">Blood</p>
              <p className="text-lg font-extrabold">{profile.blood_group}</p>
            </div>
          )}
        </div>

        {!profile ? (
          <p className="text-sm text-slate-600">
            No emergency medical record found for{" "}
            <span className="font-mono font-semibold">{normalizedCardId || slug}</span>.
          </p>
        ) : (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3">
              <div>
                <p className="text-xs text-slate-500">Date of Birth</p>
                <p className="font-semibold">{profile.dob || "Not listed"}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Gender</p>
                <p className="font-semibold">{profile.gender || "Not listed"}</p>
              </div>
            </div>

            <div>
              <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500">Allergies</h2>
              <p className="mt-1 font-medium text-red-700">
                {profile.allergies?.length ? profile.allergies.join(", ") : "None recorded"}
              </p>
            </div>

            <div>
              <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500">Medical Conditions</h2>
              <p className="mt-1 font-medium">
                {profile.conditions?.length ? profile.conditions.join(", ") : "None recorded"}
              </p>
            </div>

            <div>
              <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500">Medications</h2>
              <p className="mt-1 font-medium">
                {profile.medications?.length ? profile.medications.join(", ") : "None recorded"}
              </p>
            </div>

            <div>
              <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500">Emergency Contacts</h2>
              {profile.contacts?.length ? (
                <div className="mt-2 space-y-2">
                  {profile.contacts.map((c, idx) => (
                    <div
                      key={c.id || idx}
                      className="flex items-center justify-between rounded-xl border border-slate-200 p-3"
                    >
                      <div>
                        <p className="font-bold">{c.name || "Contact"}</p>
                        <p className="text-xs text-slate-500">{c.relation || "Emergency"}</p>
                      </div>
                      {c.phone && (
                        <a
                          href={`tel:${c.phone}`}
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white"
                        >
                          Call {c.phone}
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-1 text-slate-500">No emergency contacts listed</p>
              )}
            </div>
          </div>
        )}

        <EmergencySnapshotExtras cardId={resolvedCardId} />
      </div>
    </main>
  )
}
