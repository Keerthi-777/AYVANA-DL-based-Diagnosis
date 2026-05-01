"use client"

import Link from "next/link"
import { motion } from "framer-motion"
import { Sprout, MessageCircle, Activity, BookOpen, ArrowRight } from "lucide-react"
import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import { DNAAnimatedBackground } from "@/components/dna-background"
import { useTranslations } from 'next-intl'

const quickLinks = [
  { href: "/agriculture/chatbot", icon: MessageCircle },
  { href: "/agriculture/severity/Tomato_Late_blight", icon: Activity },
  { href: "/agriculture/knowledge-hub/Tomato_Late_blight", icon: BookOpen },   
]

export default function AgriculturePage() {
  const t = useTranslations('agriculture')
  const tDiseases = useTranslations('diseases')

  return (
    <div className="relative min-h-screen bg-background">
      <DNAAnimatedBackground opacity={0.9} particleCount={30} />

      <div className="relative z-10">
        <Navbar />

        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 -z-10">
            <div className="absolute -right-32 top-0 h-[400px] w-[400px] rounded-full bg-[#00ff87]/10 blur-[120px]" />
            <div className="absolute -left-32 bottom-0 h-[300px] w-[300px] rounded-full bg-[#38f9d7]/8 blur-[120px]" />
          </div>

          <div className="mx-auto max-w-7xl px-4 py-16 lg:px-8 lg:py-24">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-[#00ff87] to-[#38f9d7]">
                <Sprout className="h-7 w-7 text-[#0a0a14]" />
              </div>
              <h1 className="text-4xl font-bold tracking-tight text-gradient-green">{t('title')}</h1>
              <p className="mt-3 text-lg text-muted-foreground">{t('subtitle')}</p>
            </motion.div>

            <div className="mt-12 grid gap-4 md:grid-cols-3">
              {quickLinks.map((link, i) => (
                <motion.div key={link.href} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
                  <Link href={link.href} className="group block">
                    <div className="flex flex-col gap-3 rounded-xl glass neon-border-green p-6 transition-all hover:neon-glow-green hover:-translate-y-0.5">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#00ff87]/15 text-[#00ff87] group-hover:bg-gradient-to-br group-hover:from-[#00ff87] group-hover:to-[#38f9d7] group-hover:text-[#0a0a14] transition-all">
                        <link.icon className="h-5 w-5" />
                      </div>
                      <h3 className="font-semibold text-foreground">{t(`quickLinks.${i}.label`)}</h3>
                      <p className="text-sm text-muted-foreground">{t(`quickLinks.${i}.desc`)}</p>
                      <span className="flex items-center gap-1 text-sm font-medium text-[#00ff87] group-hover:gap-2 transition-all">
                        {t('open')} <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
        <Footer />
      </div>
    </div>
  )
}