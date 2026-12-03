import Link from "next/link"
import { ShieldPlus } from "lucide-react"

const navigation = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About Us" },
  { href: "/pricing", label: "Pricing" },
  { href: "/contact", label: "Contact Us" },
]

const footerLinks = [
  ...navigation.slice(1),
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/refund-policy", label: "Refund Policy" },
]

export function SiteHeader() {
  return (
    <header className="border-b border-border bg-card text-card-foreground">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8">
        <Link href="/" className="inline-flex items-center gap-2 text-lg font-bold tracking-tight text-primary">
          <ShieldPlus className="size-6" aria-hidden="true" /> LyfeVault
        </Link>
        <nav aria-label="Site navigation" className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold">
          {navigation.map(({ href, label }) => <Link key={href} href={href} className="text-foreground transition hover:text-primary">{label}</Link>)}
          <Link href="/" className="rounded-lg bg-primary px-4 py-2 text-primary-foreground">Login / Dashboard</Link>
        </nav>
      </div>
    </header>
  )
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-card text-card-foreground">
      <div className="mx-auto flex max-w-6xl flex-col justify-between gap-5 px-5 py-8 sm:flex-row sm:items-center sm:px-8">
        <div><p className="font-bold text-primary">LyfeVault</p><p className="text-sm text-muted-foreground">A bond that cares, always there.</p></div>
        <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {footerLinks.map(({ href, label }) => <Link key={href} href={href} className="text-muted-foreground hover:text-primary">{label}</Link>)}
        </nav>
      </div>
      <div className="mx-auto max-w-6xl px-5 pb-5 text-sm text-muted-foreground sm:px-8">© {new Date().getFullYear()} LyfeVault. All rights reserved.</div>
    </footer>
  )
}
