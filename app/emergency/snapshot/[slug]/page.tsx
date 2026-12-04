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

export default async function EmergencySnapshotPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ id?: string }>
}) {
  const { slug } = await params
  const { id } = await searchParams

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  let profile: EmergencySnapshotData | null = null

  if (id) {
    const { data } = await supabase.rpc("emergency_lookup_card", {
      p_card_id: id.trim().toLowerCase(),
    })
    if (data && typeof data === "object") {
      profile = data as EmergencySnapshotData
    }
  }

  return (
    <main className="mx-auto min-h-screen max-w-md bg-slate-50 p-4 text-slate-900">
      <div className="rounded-2xl border border-red-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <span className="inline-block rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-700">
              EMERGENCY SNAPSHOT
            </span>
            <h1 className="mt-1 text-xl font-bold">{profile?.name || "Medical Profile"}</h1>
            <p className="text-xs text-slate-500">Snapshot: {slug}</p>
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
            No emergency medical record found for this snapshot link.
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
