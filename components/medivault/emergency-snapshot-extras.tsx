"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Hospital, MapPin, PhoneCall, Stethoscope } from "lucide-react"
import { PractitionerScan, type PractitionerSession } from "./practitioner-scan"

type NearbyHospital = {
  name: string
  area: string
  lat: number
  lng: number
  phone: string
}

const KNOWN_HOSPITALS: NearbyHospital[] = [
  { name: "Fortis Hiranandani Hospital", area: "Vashi, Navi Mumbai", lat: 19.0669, lng: 72.9985, phone: "02239807444" },
  { name: "D Y Patil Hospital", area: "Nerul, Navi Mumbai", lat: 19.0422, lng: 73.0256, phone: "02227735901" },
  { name: "Seawoods Hospital", area: "Seawoods, Navi Mumbai", lat: 19.0196, lng: 73.0169, phone: "02227722000" },
  { name: "Apollo Hospitals", area: "CBD Belapur, Navi Mumbai", lat: 19.0185, lng: 73.0419, phone: "02233503350" },
  { name: "MGM Hospital", area: "Vashi, Navi Mumbai", lat: 19.0758, lng: 72.9994, phone: "02227812266" },
  { name: "Terna Speciality Hospital", area: "Nerul, Navi Mumbai", lat: 19.033, lng: 73.0187, phone: "02227722111" },
]

function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const R = 6371
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2)
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export function EmergencySnapshotExtras({ cardId }: { cardId: string }) {
  const router = useRouter()
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null)
  const [gpsStatus, setGpsStatus] = useState<"idle" | "locating" | "ready" | "fallback">("idle")
  const [practitionerOpen, setPractitionerOpen] = useState(false)

  function requestGps() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsStatus("fallback")
      return
    }
    setGpsStatus("locating")
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude })
        setGpsStatus("ready")
      },
      () => {
        setGpsStatus("fallback")
      },
      { enableHighAccuracy: true, timeout: 8000 },
    )
  }

  const rankedHospitals = coords
    ? [...KNOWN_HOSPITALS]
        .map((h) => ({ ...h, km: distanceKm(coords.lat, coords.lng, h.lat, h.lng) }))
        .sort((a, b) => a.km - b.km)
        .slice(0, 3)
    : KNOWN_HOSPITALS.slice(0, 3).map((h) => ({ ...h, km: null }))

  function handlePractitionerApproved(session: PractitionerSession, enteredCardId: string) {
    setPractitionerOpen(false)
    const targetCard = (enteredCardId || cardId || "").trim()
    const params = new URLSearchParams({
      practitionerMode: "1",
      mmc: session.registrationNumber,
      clinic: session.institution,
      ...(targetCard ? { card: targetCard } : {}),
    })
    router.push(`/?${params.toString()}`)
  }

  return (
    <div className="mt-6 space-y-5 border-t border-slate-100 pt-5 text-sm">
      <div>
        <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500">Emergency Helplines</h2>
        <div className="mt-2 grid grid-cols-3 gap-2">
          <a href="tel:112" className="flex flex-col items-center rounded-xl border border-red-200 bg-red-50 px-2 py-2 text-center text-red-700">
            <PhoneCall className="mb-1 h-4 w-4" />
            <span className="text-xs font-extrabold">112</span>
            <span className="text-[10px]">Emergency</span>
          </a>
          <a href="tel:108" className="flex flex-col items-center rounded-xl border border-slate-200 bg-slate-50 px-2 py-2 text-center text-slate-800">
            <PhoneCall className="mb-1 h-4 w-4" />
            <span className="text-xs font-extrabold">108</span>
            <span className="text-[10px]">Ambulance</span>
          </a>
          <a href="tel:102" className="flex flex-col items-center rounded-xl border border-slate-200 bg-slate-50 px-2 py-2 text-center text-slate-800">
            <PhoneCall className="mb-1 h-4 w-4" />
            <span className="text-xs font-extrabold">102</span>
            <span className="text-[10px]">Medical</span>
          </a>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500">Nearby Hospitals</h2>
          <button
            type="button"
            onClick={requestGps}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white"
          >
            <MapPin className="h-3.5 w-3.5" />
            {gpsStatus === "locating" ? "Locating…" : gpsStatus === "ready" ? "Refresh GPS" : "Use GPS"}
          </button>
        </div>

        {gpsStatus === "fallback" && (
          <p className="mt-1 text-xs text-amber-700">GPS unavailable or blocked—showing nearby partner hospitals.</p>
        )}

        <div className="mt-2 space-y-2">
          {rankedHospitals.map((hospital) => (
            <div key={hospital.name} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 p-3">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 font-bold text-slate-900">
                  <Hospital className="h-4 w-4 shrink-0 text-red-600" />
                  <span className="truncate">{hospital.name}</span>
                </p>
                <p className="text-xs text-slate-500">
                  {hospital.area}
                  {typeof hospital.km === "number" ? ` · ${hospital.km.toFixed(1)} km` : ""}
                </p>
              </div>
              <a href={`tel:${hospital.phone}`} className="shrink-0 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-bold text-slate-800">
                Call
              </a>
            </div>
          ))}
        </div>
      </div>

      <div className="pt-1">
        <button
          type="button"
          onClick={() => setPractitionerOpen(true)}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-900 px-4 py-2.5 text-xs font-bold text-white"
        >
          <Stethoscope className="h-4 w-4" />
          Doctor / Practitioner Access
        </button>
      </div>

      {practitionerOpen && (
        <PractitionerScan onClose={() => setPractitionerOpen(false)} onApproved={handlePractitionerApproved} />
      )}
    </div>
  )
}
