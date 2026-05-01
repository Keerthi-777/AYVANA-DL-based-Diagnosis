"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import Image from "next/image"
import { motion } from "framer-motion"
import { BookOpen, MessageCircle, Activity, ChevronRight, Menu, X, Home } from "lucide-react"   
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { cn } from "@/lib/utils"
import { formatDiseaseName } from "@/lib/data"
import api from "@/lib/api"
import { useTranslations, useLocale } from 'next-intl'
import { LanguageSelector } from "@/components/language-selector"

interface KnowledgeHubLayoutProps {   
  domain: "dermatology" | "agriculture"
  domainLabel: string
  slug: string
  categories: Record<string, string[]>  // Categories with English slugs as keys
}

interface DiseaseData {
  _id?: string
  name: string
  overview?: string
  definition?: string
  causes: string[]
  symptoms: string[]
  prevention: string[]
  risk_factors: string[]
  treatments: string[]
  when_to_see_doctor?: string[]
  best_practices?: string[]
  image?: string | null
  [key: string]: any
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export function KnowledgeHubLayout({ domain, domainLabel, slug, categories }: KnowledgeHubLayoutProps) {
  const t = useTranslations('knowledgeHub')
  const tDiseases = useTranslations('diseases')
  const locale = useLocale()
  const [activeSection, setActiveSection] = useState("definition")
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [diseaseData, setDiseaseData] = useState<DiseaseData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Use English slug for API call, translated name for display
  const diseaseName = tDiseases(`${domain}.${slug.toLowerCase()}`) || formatDiseaseName(slug)
  const isDerma = domain === "dermatology"
  const accentColor = isDerma ? "#00c6ff" : "#00ff87"

  const sections = [
    { id: "definition", label: t('sections.definition') },
    { id: "causes", label: t('sections.causes') },
    { id: "symptoms", label: t('sections.symptoms') },
    { id: "prevention", label: t('sections.prevention') },
    { id: "risk_factors", label: t('sections.risk_factors') },
    { id: "treatments", label: t('sections.treatments') },
  ]

  useEffect(() => {
    const fetchDisease = async () => {
      setLoading(true)
      setError(null)
      try {
        // Use the original English slug from URL, not translated
        const res = await api.get(`/api/knowledge-hub/${domain}/${slug}?lang=${locale}`)
        const rawData = res.data.data
        const transformedData: DiseaseData = {
          ...rawData,
          definition: rawData.overview || t('noDefinition'),
          risk_factors: rawData.risk_factors || [],
        }
        setDiseaseData(transformedData)
      } catch (err: any) {
        console.error("Failed to fetch knowledge hub entry", err)
        setError(err.response?.data?.detail || err.message || t('error'))
      } finally {
        setLoading(false)
      }
    }
    fetchDisease()
  }, [domain, slug, t, locale])

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id)
          }
        })
      },
      { threshold: 0.3, rootMargin: "-100px 0px -50% 0px" }
    )
    sections.forEach((s) => {
      const el = document.getElementById(s.id)
      if (el) observer.observe(el)
    })
    return () => observer.disconnect()
  }, [sections, diseaseData])

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-muted-foreground">{t('loading')}</p>
      </div>
    )
  }

  if (error || !diseaseData) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-destructive-foreground">{error || t('notFound')}</p>
      </div>
    )
  }

  const imageUrl = diseaseData.image ? `${API_BASE}${diseaseData.image}` : null;

  return (
    <div className="flex min-h-screen bg-background">
      <Button
        variant="outline"
        size="icon"
        className={cn(
          "fixed bottom-4 right-4 z-50 h-12 w-12 rounded-full shadow-lg lg:hidden glass",
          isDerma ? "neon-border-blue neon-glow-blue" : "neon-border-green neon-glow-green"
        )}
        onClick={() => setSidebarOpen(!sidebarOpen)}
        aria-label={t('toggleSidebar')}
      >
        {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </Button>

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 w-72 transform border-r glass-strong transition-transform duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0",
          isDerma ? "border-[#00c6ff]/10" : "border-[#00ff87]/10",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div
          className={cn(
            "flex h-14 items-center justify-between border-b px-4",
            isDerma ? "border-[#00c6ff]/10" : "border-[#00ff87]/10"
          )}
        >
          <Link href={`/${domain}/knowledge-hub`} className="flex items-center gap-2">
            <BookOpen className="h-4 w-4" style={{ color: accentColor }} />
            <span className="text-sm font-semibold" style={{ color: accentColor }}>
              {t('sidebarTitle', { domainLabel })}
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <Link href="/">
              <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Home">
                <Home className="h-4 w-4" />
              </Button>
            </Link>
            <LanguageSelector />
          </div>
        </div>
        <ScrollArea className="h-[calc(100vh-3.5rem)]">
          <div className="p-3">
            {Object.entries(categories).map(([category, diseases]) => (
              <div key={category} className="mb-4">
                <h3 className="mb-1.5 px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {category}
                </h3>
                <div className="flex flex-col gap-0.5">
                  {diseases.map((englishSlug) => {
                    // Get translated name for display
                    const translatedDisease = tDiseases(`${domain}.${englishSlug.toLowerCase()}`) || formatDiseaseName(englishSlug)
                    return (
                      <Link
                        key={englishSlug}
                        // IMPORTANT: Use English slug in URL, not translated name
                        href={`/${domain}/knowledge-hub/${englishSlug}`}
                        onClick={() => setSidebarOpen(false)}
                        className={cn(
                          "flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs transition-colors",
                          slug === englishSlug
                            ? cn(
                                "font-medium",
                                isDerma
                                  ? "bg-[#00c6ff]/10 text-[#00c6ff]"
                                  : "bg-[#00ff87]/10 text-[#00ff87]"
                              )
                            : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                        )}
                      >
                        <ChevronRight className="h-3 w-3 shrink-0" />
                        <span className="truncate">{translatedDisease}</span>
                      </Link>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </aside>

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-background/80 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <main className="flex-1 px-4 py-8 lg:px-12 lg:py-10">
        <div className="mx-auto max-w-3xl">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            {imageUrl && (
              <div className="mb-6 flex justify-center">
                <div className="relative h-48 w-full max-w-sm overflow-hidden rounded-xl border glass">
                  <Image
                    src={imageUrl}
                    alt={diseaseName}
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 100vw, 400px"
                    unoptimized
                  />
                </div>
              </div>
            )}

            <h1 className="mb-2 text-3xl font-bold tracking-tight text-foreground">{diseaseName}</h1>
            <p className="mb-6 text-muted-foreground">{t('subtitle')}</p>

            <div className="mb-8 flex flex-wrap gap-2">
              {sections.map((s) => (
                <a
                  key={s.id}
                  href={`#${s.id}`}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-medium transition-all",
                    activeSection === s.id
                      ? isDerma
                        ? "border-[#00c6ff] bg-[#00c6ff]/10 text-[#00c6ff]"
                        : "border-[#00ff87] bg-[#00ff87]/10 text-[#00ff87]"
                      : "border-border text-muted-foreground hover:text-foreground"
                  )}
                >
                  {s.label}
                </a>
              ))}
            </div>

            <div className="flex flex-col gap-8">
              <section id="definition" className="scroll-mt-24">
                <h2 className="mb-3 text-xl font-semibold text-foreground">{t('sections.definition')}</h2>
                <div
                  className={cn(
                    "rounded-xl glass p-5",
                    isDerma ? "neon-border-blue" : "neon-border-green"
                  )}
                >
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {diseaseData.definition}
                  </p>
                </div>
              </section>

              {(["causes", "symptoms", "prevention", "risk_factors", "treatments"] as const).map((key) => (
                <motion.section
                  key={key}
                  id={key}
                  className="scroll-mt-24"
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                >
                  <h2 className="mb-3 text-xl font-semibold capitalize text-foreground">
                    {t(`sections.${key}`)}
                  </h2>
                  <div
                    className={cn(
                      "rounded-xl glass p-5",
                      isDerma ? "neon-border-blue" : "neon-border-green"
                    )}
                  >
                    <ul className="flex flex-col gap-2.5">
                      {diseaseData[key]?.map((item: string, i: number) => (
                        <li key={i} className="flex gap-3 text-sm leading-relaxed text-muted-foreground">
                          <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: accentColor }} />
                          {item}
                        </li>
                      )) || (
                        <li className="text-sm text-muted-foreground">{t('noData')}</li>
                      )}
                    </ul>
                  </div>
                </motion.section>
              ))}
            </div>

            <div className="mt-10 flex flex-col gap-3 sm:flex-row">
              <Link href={`/${domain}/severity/${slug}`} className="flex-1">
                <Button
                  className={cn(
                    "w-full gap-2 border-0 text-[#0a0a14]",
                    isDerma
                      ? "bg-gradient-to-r from-[#00c6ff] to-[#0072ff] hover:opacity-90"
                      : "bg-gradient-to-r from-[#00ff87] to-[#38f9d7] hover:opacity-90"
                  )}
                >
                  <Activity className="h-4 w-4" />
                  {t('buttons.severity')}
                </Button>
              </Link>
              <Link href={`/${domain}/chatbot`} className="flex-1">
                <Button variant="outline" className="w-full gap-2 glass neon-border-purple text-foreground hover:bg-secondary">
                  <MessageCircle className="h-4 w-4" />
                  {t('buttons.chat')}
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  )
}