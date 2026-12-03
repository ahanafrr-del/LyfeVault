import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowRight, HeartPulse, LockKeyhole, ScanLine } from "lucide-react"
import { InquiryForm } from "@/components/medivault/inquiry-form"

const pages = {
  about: { title: "About Us", eyebrow: "Care, when it matters most", description: "Learn about the idea behind LyfeVault and emergency access." },
  pricing: { title: "Simple pricing for your family", eyebrow: "Pricing", description: "Explore LyfeVault annual kit pricing." },
  contact: { title: "Get in touch", eyebrow: "Contact Us", description: "Contact LyfeVault about privacy and general inquiries." },
  privacy: { title: "Privacy Policy", eyebrow: "Your information", description: "How LyfeVault approaches personal and health data." },
  terms: { title: "Terms of Service", eyebrow: "Using LyfeVault", description: "Important terms and medical disclaimer for LyfeVault." },
  "refund-policy": { title: "Refund & Replacement Policy", eyebrow: "Orders & support", description: "Cancellation and defective NFC tag replacement information." },
} as const

type PageKey = keyof typeof pages
function isPageKey(value: string): value is PageKey { return Object.hasOwn(pages, value) }

export async function generateMetadata({ params }: { params: Promise<{ info: string }> }): Promise<Metadata> {
  const { info } = await params
  return isPageKey(info) ? { title: `${pages[info].title} | LyfeVault`, description: pages[info].description } : {}
}

export default async function InformationPage({ params }: { params: Promise<{ info: string }> }) {
  const { info } = await params
  if (!isPageKey(info)) notFound()
  const page = pages[info]
  return (
    <main className="min-h-[65vh] bg-background text-foreground">
      <div className="mx-auto flex max-w-5xl flex-col gap-10 px-5 py-14 sm:px-8 sm:py-20">
        <div className="flex max-w-3xl flex-col gap-3"><p className="text-sm font-bold uppercase tracking-widest text-primary">{page.eyebrow}</p><h1 className="text-balance text-4xl font-black tracking-tight sm:text-5xl">{page.title}</h1></div>
        {info === "about" && <About />}
        {info === "pricing" && <Pricing />}
        {info === "contact" && <Contact />}
        {info === "privacy" && <Legal sections={[
          ["Information and purpose", "LyfeVault processes account information, emergency contacts, and health information to provide the services you choose. Share only information that you are authorised to provide."],
          ["Emergency access", "Emergency information may be visible to someone with access to your card or link. Take care when deciding what to share."],
          ["Your choices", "You can use the available privacy settings to manage your information. For privacy questions or requests, contact the privacy address on our Contact page."],
          ["Protection and applicable law", "We aim to use appropriate safeguards and handle personal information in accordance with applicable Indian law, including the Information Technology Act and the Digital Personal Data Protection Act, as applicable. No online service can guarantee absolute security."],
        ]} />}
        {info === "terms" && <Legal sections={[
          ["Using the service", "Use LyfeVault lawfully and provide accurate information. You are responsible for protecting your account credentials, physical cards and any emergency links you share."],
          ["Dependents", "Only create or manage a dependent profile if you have the legal authority to do so. Keep their information accurate and respect their privacy."],
          ["Medical disclaimer", "LyfeVault is an information tool, not a substitute for medical advice, diagnosis, treatment or emergency services. In an emergency, contact local emergency services and a qualified healthcare professional."],
          ["Service availability", "Emergency access depends on connectivity and the information available. The service should not be relied upon as the only source of medical information."],
        ]} />}
        {info === "refund-policy" && <Legal sections={[
          ["Cancellation", "To request a cancellation, contact us with your order details as soon as possible. We will review the request based on the order and dispatch status."],
          ["Defective NFC tags", "If your NFC card or sticker is defective, contact us within 7 days of delivery to request a replacement. Please include your order reference and a description of the issue."],
          ["Refund requests", "Contact us with your order details for review of a refund request. Please do not include medical information in your inquiry."],
        ]} />}
      </div>
    </main>
  )
}

function About() {
  return <div className="flex flex-col gap-8"><div className="max-w-3xl"><h2 className="text-2xl font-bold">Every Second Counts in the Golden Hour</h2><p className="mt-4 text-base leading-relaxed text-muted-foreground">Built in Maharashtra, India, LyfeVault is designed to help people keep important health information close at hand when it matters.</p></div><div className="grid gap-4 sm:grid-cols-2"><div className="rounded-2xl border border-border bg-card p-6"><ScanLine className="size-6 text-primary" /><h3 className="mt-4 text-lg font-bold">Zone 1 · Emergency triage</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">An emergency card or link can help a responder quickly find a limited snapshot of essential information.</p></div><div className="rounded-2xl border border-border bg-card p-6"><LockKeyhole className="size-6 text-primary" /><h3 className="mt-4 text-lg font-bold">Zone 2 · Medical vault</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">The planned PIN-protected vault is intended for more private medical information. It is not yet available.</p></div></div><Link href="/pricing" className="inline-flex w-fit items-center gap-2 font-bold text-primary">Explore pricing <ArrowRight className="size-4" /></Link></div>
}

function Pricing() {
  return <div className="grid gap-5 md:grid-cols-2"><div className="rounded-2xl bg-primary p-7 text-primary-foreground"><HeartPulse className="size-7" /><p className="mt-6 text-sm font-semibold">Base kit · per year</p><p className="mt-2 text-5xl font-black">₹299</p><p className="mt-4 text-sm leading-relaxed">Includes 1 PVC NFC card and 1 sticker.</p></div><div className="rounded-2xl border border-border bg-card p-7"><p className="text-sm font-semibold text-muted-foreground">Extra dependent kit · per year</p><p className="mt-2 text-4xl font-black">₹199</p><p className="mt-4 text-sm leading-relaxed text-muted-foreground">Add a separate kit for each dependent.</p><p className="mt-6 text-sm text-muted-foreground">Ordering is not available yet.</p></div></div>
}

function Contact() {
  const email = process.env.NEXT_PUBLIC_PRIVACY_CONTACT_EMAIL || "privacy@lyfevault.app"
  return <div className="grid gap-8 md:grid-cols-2"><div className="flex flex-col gap-5"><p className="leading-relaxed text-muted-foreground">Questions about LyfeVault or your information? Draft an inquiry below and send it using your email app.</p><div className="rounded-2xl border border-border bg-card p-6"><p className="text-sm font-bold">Privacy contact</p><a className="mt-2 inline-block text-primary underline underline-offset-4" href={`mailto:${email}`}>{email}</a><p className="mt-5 text-sm font-bold">Location</p><p className="mt-1 text-sm text-muted-foreground">Maharashtra, India</p><p className="mt-4 text-sm leading-relaxed text-muted-foreground">A dedicated support address and full postal address have not yet been provided.</p></div></div><InquiryForm email={email} /></div>
}

function Legal({ sections }: { sections: [string, string][] }) {
  return <div className="flex max-w-3xl flex-col gap-6">{sections.map(([title, text]) => <section key={title} className="rounded-2xl border border-border bg-card p-6"><h2 className="text-lg font-bold">{title}</h2><p className="mt-3 text-base leading-relaxed text-muted-foreground">{text}</p></section>)}<p className="text-sm text-muted-foreground">Questions? Visit our <Link className="font-semibold text-primary underline underline-offset-4" href="/contact">contact page</Link>.</p></div>
}
