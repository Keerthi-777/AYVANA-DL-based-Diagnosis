"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { motion } from "framer-motion"
import { Activity, Menu, X, ChevronRight, Home } from "lucide-react"   
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { cn } from "@/lib/utils"
import { getSeverityQuestions as getLocalQuestions, formatDiseaseName } from "@/lib/data"
import { SeverityForm } from "@/components/severity-form"
import { SeverityResultCard } from "@/components/severity-result-card"
import api from "@/lib/api"
import { toast } from "sonner"
import { useTranslations, useLocale } from 'next-intl'
import { LanguageSelector } from "@/components/language-selector"

interface SeverityLayoutProps {
  domain: "dermatology" | "agriculture"
  domainLabel: string
  disease: string
  categories: Record<string, string[]>
}

interface Question {
  id: number
  question: string
  options: string[]
  scores: number[]
}

export function SeverityLayout({ domain, domainLabel, disease, categories }: SeverityLayoutProps) {
  const t = useTranslations('severity')
  const tDiseases = useTranslations('diseases')
  const locale = useLocale()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [result, setResult] = useState<{ severity: "low" | "moderate" | "high"; score: number } | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [questions, setQuestions] = useState<Question[]>([])
  const [image, setImage] = useState<string | null>(null)
  const [fetching, setFetching] = useState(true)

  const diseaseId = disease.toLowerCase()
  const diseaseName = tDiseases(`${domain}.${diseaseId}`) || formatDiseaseName(disease)
  const isDerma = domain === "dermatology"
  const accentColor = isDerma ? "#00c6ff" : "#00ff87"

  useEffect(() => {
    const fetchQuestions = async () => {
      setFetching(true)
      setError(null)
      try {
        const response = await api.get(`/api/severity-questions/${domain}/${diseaseId}?lang=${locale}`)
        const data = response.data.data
        const qs = data.questions.map((q: any) => ({
          id: parseInt(q.id.replace('q', '')),
          question: q.text,
          options: q.options,
          scores: q.scores,
        }))
        setQuestions(qs)
        setImage(data.image || null)
      } catch (err: any) {
        console.error("Failed to fetch severity questions", err)
        const localQs = getLocalQuestions(domain, diseaseId)
        if (localQs.length > 0) {
          setQuestions(localQs)
          setImage(null)
        } else {
          setError(t('noQuestions'))
        }
      } finally {
        setFetching(false)
      }
    }

    fetchQuestions()
  }, [domain, diseaseId, t, locale])

  useEffect(() => {
    setResult(null)
    setError(null)
  }, [disease])

  const handleSubmit = async (answers: Record<number, number>) => {
    setLoading(true)
    setError(null)
    try {
      const response = await api.post("/api/assess-severity", {
        domain,
        disease_id: diseaseId,
        answers,
      })
      const { score, severity } = response.data.data
      setResult({ severity, score })
    } catch (err: any) {
      console.error("Severity assessment failed", err)
      if (err.name === 'AuthError') {
        toast.error(t('sessionExpired'))
        setTimeout(() => {
          window.location.href = '/auth/login'
        }, 2000)
      } else {
        setError(err.response?.data?.detail || t('assessmentFailed'))
      }
    } finally {
      setLoading(false)
    }
  }

  if (fetching) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-muted-foreground">{t('loading')}</p>
      </div>
    )
  }

  if (questions.length === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-muted-foreground">{error || t('noQuestions')}</p>
      </div>
    )
  }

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

      <aside className={cn(
        "fixed inset-y-0 left-0 z-40 w-72 transform border-r glass-strong transition-transform duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0",
        isDerma ? "border-[#00c6ff]/10" : "border-[#00ff87]/10",
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className={cn("flex h-14 items-center justify-between border-b px-4", isDerma ? "border-[#00c6ff]/10" : "border-[#00ff87]/10")}>
          <Link href={`/${domain}/severity`} className="flex items-center gap-2">
            <Activity className="h-4 w-4" style={{ color: accentColor }} />
            <span className="text-sm font-semibold" style={{ color: accentColor }}>
              {t('sidebarTitle', { domainLabel })}
            </span>
          </Link>
          {/* Home button + Language selector */}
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
                  {diseases.map((d) => {
                    const translatedDisease = tDiseases(`${domain}.${d.toLowerCase()}`) || formatDiseaseName(d)
                    return (
                      <Link
                        key={d}
                        href={`/${domain}/severity/${d}`}
                        onClick={() => setSidebarOpen(false)}
                        className={cn(
                          "flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs transition-colors",
                          disease === d
                            ? cn("font-medium", isDerma ? "bg-[#00c6ff]/10 text-[#00c6ff]" : "bg-[#00ff87]/10 text-[#00ff87]")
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
        <div className="fixed inset-0 z-30 bg-background/80 backdrop-blur-sm lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      <main className="flex-1 px-4 py-8 lg:px-12 lg:py-10">
        <div className="mx-auto max-w-2xl">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <h1 className="mb-2 text-3xl font-bold tracking-tight text-foreground">{diseaseName}</h1>
            <p className="mb-8 text-muted-foreground">{t('subtitle')}</p>
          </motion.div>

          {error && (
            <div className="mb-4 rounded-lg bg-destructive/10 p-4 text-sm text-destructive-foreground">
              {error}
            </div>
          )}

          {!result ? (
            <SeverityForm questions={questions} onSubmit={handleSubmit} variant={domain} disabled={loading} />
          ) : (
            <SeverityResultCard
              diseaseName={diseaseName}
              diseaseSlug={disease}          // ← NEW: pass original slug
              severity={result.severity}
              score={result.score}
              domain={domain}
              remedy={t('remedyTemplate', {
                score: result.score,
                remedy: result.severity === "high"
                  ? (domain === 'dermatology' ? t('remedyHighDerma') : t('remedyHighAgri'))
                  : result.severity === "moderate"
                  ? (domain === 'dermatology' ? t('remedyModerateDerma') : t('remedyModerateAgri'))
                  : (domain === 'dermatology' ? t('remedyLowDerma') : t('remedyLowAgri'))
              })}
              image={image}
            />
          )}
        </div>
      </main>
    </div>
  )
}