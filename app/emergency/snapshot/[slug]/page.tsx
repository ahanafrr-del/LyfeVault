import { createClient } from "@supabase/supabase-js"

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
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  return createClient(url, key, { auth: { persistSession: false } })
}

function normalizeCardId(raw: string): string {
  const decoded = decodeURIComponent(raw).trim()
  const compact = decoded.toUpperCase().replace(/[^A-Z0-9]/g, "")
  const upper = decoded.toUpperCase()
  if (/^(1[0-9]{3}|2000)$/.test(upper)) {
    return `LV-${upper}`
  }
  const compact = upper.replace(/[^A-Z0-9]/g, "")
  if (compact.startsWith("LV") && compact.length > 2) {
    return `LV-${compact.slice(2)}`
  }
  return decoded.toUpperCase()
  return upper
}

function formatStringList(value: unknown): string[] {
@@ -56,6 +60,9 @@
    if (obj.profile && typeof obj.profile === "object") {
      return obj.profile as Record<string, unknown>
    }
    if (obj.data && typeof obj.data === "object") {
      return obj.data as Record<string, unknown>
    }
    return obj
  }
  return null
@@ -149,87 +156,90 @@
            </span>
            <h1 className="mt-1 text-xl font-bold">{profile?.name || "Medical Profile"}</h1>
            <p className="text-xs text-slate-500">
              Card ID: <span className="font-mono font-semibold">{profile?.card_id || normalizedCardId || slug}</span>
              Card ID:{" "}
              <span className="font-mono font-semibold">
                {profile?.card_id || normalizedCardId || slug}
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
      </div>
    </main>
  )
}
