"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import { Dna, Menu, X } from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"
import { Button } from "@/components/ui/button"
import { ThemeToggle } from "@/components/theme-toggle"
import { LanguageSelector } from "@/components/language-selector"
import { cn } from "@/lib/utils"
import { useTranslations } from 'next-intl'

export function Navbar() {
 const t = useTranslations('navbar')
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)

  const navLinks = [
    { href: "/", label: t('home') },
    { href: "/dermatology/chatbot", label: t('dermaLynx') },
    { href: "/agriculture/chatbot", label: t('agriLynx') },
  ]

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border glass-strong">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 lg:px-8" aria-label="Main navigation">
        <Link href="/" className="flex items-center gap-2.5" aria-label="AYVANA Home">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-[#9b5dff] to-[#00c6ff]">
            <Dna className="h-5 w-5 text-[#0a0a14]" />
          </div>
          <span className="text-xl font-bold tracking-tight font-mono text-gradient-purple">AYVANA</span>
        </Link>

        <div className="hidden items-center gap-1 md:flex">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-secondary",
                pathname === link.href ? "text-[#00c6ff] bg-[#00c6ff]/10" : "text-muted-foreground"
              )}
            >
              {link.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <LanguageSelector />
          <ThemeToggle />
          <Link href="/auth/login">
            <Button size="sm" className="hidden sm:flex bg-gradient-to-r from-[#9b5dff] to-[#00c6ff] text-[#0a0a14] font-medium hover:opacity-90 border-0">
              Sign In
            </Button>
          </Link>
          <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Toggle menu">
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </nav>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden border-t border-border md:hidden"
          >
            <div className="flex flex-col gap-1 p-4">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                    pathname === link.href ? "text-[#00c6ff] bg-[#00c6ff]/10" : "text-muted-foreground hover:bg-secondary"
                  )}
                >
                  {link.label}
                </Link>
              ))}
              <Link href="/auth/login" onClick={() => setMobileOpen(false)}>
                <Button className="mt-2 w-full bg-gradient-to-r from-[#9b5dff] to-[#00c6ff] text-[#0a0a14] font-medium border-0">Sign In</Button>
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
