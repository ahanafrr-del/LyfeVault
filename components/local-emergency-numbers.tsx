"use client"

import { useState } from "react"
import { MapPin, PhoneCall } from "lucide-react"

type RegionNumbers = {
  regionLabel: string
  numbers: { label: string; number: string }[]
}

const DEFAULT_INDIA: RegionNumbers = {
  regionLabel: "India (Default / Emergency)",
  numbers: [
    { label: "National Emergency", number: "112" },
    { label: "Ambulance", number: "108" },
  ],
}

function resolveRegionFromCoords(lat: number, lon: number): RegionNumbers {
  if (lat >= 6.0 && lat <= 37.5 && lon >= 68.0 && lon <= 97.5) {
    return {
      regionLabel: "India",
      numbers: [
        { label: "National Emergency", number: "112" },
        { label: "Ambulance", number: "108" },
        { label: "Police", number: "100" },
      ],
    }
  }
  if (lat >= 18.0 && lat <= 72.0 && lon >= -170.0 && lon <= -52.0) {
    return {
      regionLabel: "North America",
      numbers: [{ label: "Emergency Services", number: "911" }],
    }
  }
  if (lat >= 35.0 && lat <= 71.0 && lon >= -25.0 && lon <= 45.0) {
    return {
      regionLabel: "UK / Europe",
      numbers: [
        { label: "European Emergency", number: "112" },
        { label: "UK Emergency", number: "999" },
      ],
    }
  }
  return DEFAULT_INDIA
}

export function LocalEmergencyNumbers() {
  const [status, setStatus] = useState<"idle" | "locating" | "ready" | "error">("idle")
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [region, setRegion] = useState<RegionNumbers>(DEFAULT_INDIA)

  function enableLocation() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setStatus("error")
      setErrorMsg("Geolocation is not supported in this browser. Showing default emergency numbers.")
      setRegion(DEFAULT_INDIA)
      return
    }

    setStatus("locating")
    setErrorMsg(null)

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const resolved = resolveRegionFromCoords(pos.coords.latitude, pos.coords.longitude)
        setRegion(resolved)
        setStatus("ready")
      },
      (err) => {
        setStatus("error")
        setErrorMsg(
          err.code === err.PERMISSION_DENIED
            ? "Location permission was denied. Showing default emergency numbers below."
            : "Could not detect your exact location. Showing default emergency numbers below.",
        )
        setRegion(DEFAULT_INDIA)
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    )
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500">
            Local Emergency Services
          </h2>
          <p className="text-xs text-slate-600">
            {status === "ready" ? `Detected: ${region.regionLabel}` : region.regionLabel}
          </p>
        </div>
        <button
          type="button"
          onClick={enableLocation}
          disabled={status === "locating"}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
        >
          <MapPin className="size-3.5" />
          {status === "locating"
            ? "Locating…"
            : status === "ready"
              ? "Refresh Location"
              : "Enable Location"}
        </button>
      </div>

      {errorMsg && <p className="mt-2 text-xs text-amber-700">{errorMsg}</p>}

      <div className="mt-2.5 grid gap-2">
        {region.numbers.map((item) => (
          <div
            key={`${item.label}-${item.number}`}
            className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2"
          >
            <div>
              <p className="text-xs font-semibold text-slate-800">{item.label}</p>
              <p className="font-mono text-xs text-slate-500">{item.number}</p>
            </div>
            <a
              href={`tel:${item.number}`}
              className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700"
            >
              <PhoneCall className="size-3.5" />
              Call {item.number}
            </a>
          </div>
        ))}
      </div>
    </div>
  )
}
