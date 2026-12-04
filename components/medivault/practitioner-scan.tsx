"use client"

import { useState } from "react"
import { AlertCircle, Loader2, QrCode, ShieldCheck, Stethoscope } from "lucide-react"
import { ModalShell } from "./shared"
import { QrCameraScanner } from "./qr-camera-scanner"
import { recognizeOfficialMmcKydQr, getPilotRegistrationId } from "@/lib/store"
import { supabase } from "@/lib/supabase"

export type PractitionerSession = {
  doctorName: string
  registrationNumber: string
  institution: string
}

const PILOT_CLINICS = [
  "Der-med Clinic",
  "Apollo Hospitals",
  "Seawoods Hospital",
  "Terna Speciality Hospital",
  "D Y Patil Hospital",
  "Fortis Hiranandani Hospital",
  "MGM Hospital",
] as const

export function PractitionerScan({
  onClose,
  onApproved,
}: {
  onClose: () => void
  onApproved: (session: PractitionerSession, patientCardId: string) => void
}) {
  const [mmcId, setMmcId] = useState("")
  const [qrOpen, setQrOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function verifyPractitioner(event: React.FormEvent) {
    event.preventDefault()
    setError(null)
    const normalizedId = mmcId.trim().toUpperCase()
    if (!normalizedId) {
      setError("Provide your LyfeVault Medical ID.")
      return
    }
    setBusy(true)
    try {
      const { data: authorized, error: allowlistError } = await supabase.rpc("practitioner_is_authorized_by_mmc", {
        p_mmc_id: normalizedId,
      })
      if (allowlistError) {
        setError("We could not check this ID right now. Please try again.")
        return
      }
      if (!authorized) {
        setError("This LyfeVault Medical ID is not on the authorized clinic list.")
        return
      }
      onApproved(
        {
          doctorName: "Verified practitioner",
          registrationNumber: normalizedId,
          institution: getClinicName(normalizedId),
        },
        "",
      )
    } catch {
      setError("Practitioner verification is temporarily unavailable. Please try again.")
    } finally {
      setBusy(false)
    }
  }

  function handleQr(value: string) {
    const result = recognizeOfficialMmcKydQr(value)
    if (!result.official || !result.registrationNumber) {
      setError("Use a QR code from kyd.co.in or maharashtramedicalcouncil.org.in.")
      return
    }
    setMmcId(result.registrationNumber.toUpperCase())
    setError(null)
    setQrOpen(false)
  }

  return (
    <>
      <ModalShell
        title="Practitioner Verification"
        subtitle="Verify your LyfeVault Medical ID"
        headerAccent
        onClose={onClose}
      >
        <form onSubmit={verifyPractitioner} className="flex w-full min-w-0 flex-col gap-4 p-4 sm:p-6">
          <div className="flex items-start gap-3 rounded-2xl border border-primary/20 bg-primary/5 p-4">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <p className="text-xs leading-relaxed text-muted-foreground">
              Verify and continue using your LyfeVault Medical ID. No phone number or SMS code is required.
            </p>
          </div>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-muted-foreground">LyfeVault Medical MMC</span>
            <div className="flex min-w-0 gap-2">
              <input
                className={`${INPUT} min-w-0 flex-1`}
                autoComplete="off"
                aria-label="LyfeVault Medical ID"
                placeholder="Provide your LyfeVault Medical ID"
                value={mmcId}
                onChange={(event) => setMmcId(event.target.value)}
              />
              <button
                type="button"
                onClick={() => {
                  setError(null)
                  setQrOpen(true)
                }}
                aria-label="Scan official MMC or KYD QR code"
                className="grid shrink-0 place-items-center rounded-xl bg-primary px-3 text-primary-foreground"
              >
                <QrCode className="size-5" />
              </button>
            </div>
          </label>
          {error && <ErrorMessage>{error}</ErrorMessage>}
          <button
            type="submit"
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-bold text-primary-foreground disabled:opacity-60"
          >
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Stethoscope className="size-4" />}
            {busy ? "Checking ID…" : "Verify & Continue"}
          </button>
        </form>
      </ModalShell>
      {qrOpen && <QrCameraScanner onClose={() => setQrOpen(false)} onDetected={handleQr} />}
    </>
  )
}

function getClinicName(mmcId: string) {
  const target = mmcId.trim().toUpperCase()
  return (
    PILOT_CLINICS.find((clinic) => getPilotRegistrationId(clinic).toUpperCase() === target) ??
    "Authorized medical clinic"
  )
}

function ErrorMessage({ children }: { children: React.ReactNode }) {
  return (
    <div role="alert" className="flex items-center gap-2 rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
      <AlertCircle className="size-4 shrink-0" />
      <span>{children}</span>
    </div>
  )
}

const INPUT =
  "w-full rounded-xl border border-border bg-input px-3 py-2.5 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
