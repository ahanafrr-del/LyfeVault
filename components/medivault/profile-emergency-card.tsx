"use client"

import { useEffect, useState } from "react"
import QRCode from "qrcode"
import Image from "next/image"
import { buildEmergencySnapshotUrl } from "@/lib/store"

export function ProfileEmergencyCard({ cardId }: { cardId: string }) {
  const [qr, setQr] = useState<{ snapshotUrl: string; dataUrl: string } | null>(null)
  const [message, setMessage] = useState("")

  const baseUrl =
    typeof window !== "undefined"
      ? window.location.origin
      : (process.env.NEXT_PUBLIC_SITE_URL || "https://lyfevault-bay.vercel.app").replace(/\/$/, "")

  const snapshotUrl = cardId.trim() ? buildEmergencySnapshotUrl(cardId, baseUrl) : ""
  const qrDataUrl = qr?.snapshotUrl === snapshotUrl ? qr.dataUrl : ""

  useEffect(() => {
    if (!snapshotUrl) return
    let active = true
    QRCode.toDataURL(snapshotUrl, { width: 360, margin: 2, errorCorrectionLevel: "M" })
      .then((dataUrl) => {
        if (active) setQr({ snapshotUrl, dataUrl })
      })
      .catch(() => {
        if (active) setMessage("Unable to generate the QR code.")
      })
    return () => {
      active = false
    }
  }, [snapshotUrl])

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(snapshotUrl)
      setMessage("Link copied.")
    } catch {
      setMessage("Unable to copy. Select the link to copy it manually.")
    }
  }

  return (
    <section
      className="rounded-2xl bg-card p-4 shadow-sm"
      aria-labelledby="profile-emergency-heading"
    >
      <h2 id="profile-emergency-heading" className="text-sm font-bold text-foreground">
        Emergency card
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Card ID:{" "}
        <span className="font-mono font-semibold text-foreground">
          {cardId || "Not assigned"}
        </span>
      </p>
      {snapshotUrl ? (
        <div className="mt-3 flex flex-col gap-3">
          {qrDataUrl ? (
            <div className="w-fit rounded-xl bg-white p-2">
              <Image
                src={qrDataUrl}
                alt={`QR code for emergency card ${cardId}`}
                width={180}
                height={180}
                unoptimized
              />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Preparing QR code…</p>
          )}
          <a
            href={snapshotUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="break-all text-sm text-primary underline underline-offset-2"
          >
            {snapshotUrl}
          </a>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={copyLink}
              className="rounded-lg border border-border bg-card px-3 py-2 text-sm font-semibold text-foreground"
            >
              Copy link
            </button>
            <a
              href={snapshotUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-border bg-card px-3 py-2 text-sm font-semibold text-foreground"
            >
              Open link
            </a>
            {qrDataUrl && (
              <a
                href={qrDataUrl}
                download={`${cardId}-emergency-qr.png`}
                className="rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground"
              >
                Download QR
              </a>
            )}
          </div>
          {message && (
            <p role="status" className="text-sm text-muted-foreground">
              {message}
            </p>
          )}
        </div>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">
          Your emergency link will appear when your card ID is assigned.
        </p>
      )}
    </section>
  )
}
