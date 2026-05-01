// app/page.tsx
"use client"

import { motion } from "framer-motion"
import { Stethoscope, Sprout, Sparkles, Shield, Zap, BarChart3 } from "lucide-react"
import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import { DomainCard } from "@/components/domain-card"
import { DNAAnimatedBackground } from "@/components/dna-background"
import { useTranslations } from 'next-intl'
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"

const features = [
  { icon: Sparkles, titleKey: "aiPowered"},
  { icon: Shield, titleKey: "trusted"},
  { icon: Zap, titleKey: "instant"},
  { icon: BarChart3, titleKey: "severity"},
]

export default function LandingPage() {
  const t = useTranslations('home')
  const router = useRouter()
  const [isAuthChecking, setIsAuthChecking] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('access_token')
    if (!token) {
      router.push('/auth/login')
    } else {
      setIsAuthChecking(false)
    }
  }, [router])

  if (isAuthChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-muted-foreground">{t('badge') ? "Loading..." : "Loading..."}</p>
      </div>
    )
  }

  return (
    <div className="relative min-h-screen bg-background">
      <DNAAnimatedBackground opacity={0.9} particleCount={30} />

      <div className="relative z-10">
        <Navbar />

        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 -z-10">
            <div className="absolute -left-32 top-0 h-[500px] w-[500px] rounded-full bg-[#9b5dff]/10 blur-[120px]" />
            <div className="absolute -right-32 top-1/4 h-[400px] w-[400px] rounded-full bg-[#00c6ff]/8 blur-[120px]" />
            <div className="absolute bottom-0 left-1/3 h-[300px] w-[300px] rounded-full bg-[#00ff87]/6 blur-[120px]" />
          </div>

          <div className="mx-auto max-w-7xl px-4 py-24 lg:px-8 lg:py-36">
            <div className="flex flex-col items-center text-center">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="mb-4 inline-flex items-center gap-2 rounded-full glass px-4 py-1.5 text-sm font-medium text-[#00c6ff] neon-border-blue"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {t('badge')}
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.1 }}
                className="max-w-4xl text-balance text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl"
              >
                {t('title')}
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="mt-6 max-w-2xl text-pretty text-lg leading-relaxed text-muted-foreground"
              >
                {t('subtitle')}
              </motion.p>
            </div>

            {/* Domain Cards – now linking to domain landing pages */}
            <div className="mt-16 grid gap-6 md:grid-cols-2">
              <DomainCard
                title={t('domainCards.dermaLynx.title')}
                description={t('domainCards.dermaLynx.description')}
                icon={Stethoscope}
                href="/dermatology"          
                ctaLabel={t('domainCards.dermaLynx.cta')}
                variant="dermatology"
                delay={0.3}
              />
              <DomainCard
                title={t('domainCards.agriLynx.title')}
                description={t('domainCards.agriLynx.description')}
                icon={Sprout}
                href="/agriculture"           
                ctaLabel={t('domainCards.agriLynx.cta')}
                variant="agriculture"
                delay={0.4}
              />
            </div>
          </div>
        </section>

        <section className="relative border-t border-border">
          <div className="mx-auto max-w-7xl px-4 py-20 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center"
            >
              <h2 className="text-3xl font-bold tracking-tight">
                {t('featuresTitle')}
              </h2>
              <p className="mt-3 text-muted-foreground">
                {t('featuresSubtitle')}       
              </p>
            </motion.div>

            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {features.map((feature, i) => (
                <motion.div
                  key={feature.titleKey}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  whileHover={{ y: -2 }}
                  className="group rounded-xl glass p-6 transition-all hover:neon-glow-purple hover:neon-border-purple"
                >
                  <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-[#9b5dff]/15 text-[#9b5dff] transition-colors group-hover:bg-[#9b5dff] group-hover:text-[#0a0a14]">
                    <feature.icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-semibold">{t(`features.${feature.titleKey}.title`)}</h3>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        <section className="relative border-t border-border">
          <div className="mx-auto max-w-7xl px-4 py-16 lg:px-8">
            <div className="grid gap-8 sm:grid-cols-3">
              {[
                { value: "10", labelKey: "ddiseases", color: "text-[#00c6ff]" },
                { value: "79", labelKey: "adiseases", color: "text-[#9b5dff]" },
                { value: "7", labelKey: "languages", color: "text-[#00ff87]" },
              ].map((stat, i) => (
                <motion.div
                  key={stat.labelKey}
                  initial={{ opacity: 0, scale: 0.9 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  className="flex flex-col items-center gap-1 text-center"
                >
                  <span className={`text-4xl font-bold ${stat.color}`}>{stat.value}</span>
                  <span className="text-sm text-muted-foreground">
                    {t(`stats.${stat.labelKey}`)}
                  </span>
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