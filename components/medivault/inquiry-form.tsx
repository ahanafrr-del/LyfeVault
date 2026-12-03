"use client"

import { useState } from "react"

export function InquiryForm({ email }: { email: string }) {
  const [name, setName] = useState("")
  const [message, setMessage] = useState("")
  const field = "w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const subject = encodeURIComponent("LyfeVault inquiry")
    const body = encodeURIComponent(`Name: ${name.trim()}\n\n${message.trim()}`)
    window.location.href = `mailto:${email}?subject=${subject}&body=${body}`
  }

  return <form onSubmit={handleSubmit} className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6"><h2 className="text-lg font-bold">Send an inquiry</h2><p className="text-sm leading-relaxed text-muted-foreground">This opens an email draft to the privacy contact; it does not send a message automatically. Please do not include medical information.</p><label className="flex flex-col gap-2 text-sm font-semibold">Name<input className={field} required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} /></label><label className="flex flex-col gap-2 text-sm font-semibold">Message<textarea className={field} required maxLength={3000} rows={5} value={message} onChange={(event) => setMessage(event.target.value)} /></label><button type="submit" className="rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground">Open email draft</button></form>
}
