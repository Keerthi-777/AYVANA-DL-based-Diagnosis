"use client"

import { motion } from "framer-motion"
import Link from "next/link"
import Image from "next/image"
import { MessageCircle, BookOpen } from "lucide-react"
import { Button } from "@/components/ui/button"
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts"
import { cn } from "@/lib/utils"
import { useTranslations } from 'next-intl'

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

interface SeverityResultCardProps {
  diseaseName: string
  diseaseSlug: string          // ← new prop: original disease slug (e.g., "benign_keratosis")
  severity: "low" | "moderate" | "high"
  score: number
  remedy: string
  domain: string
  image?: string | null
}

const severityConfig = {
  low: { label: "low", color: "#00ff87", bg: "bg-[#00ff87]/10 text-[#00ff87] border-[#00ff87]/30" },
  moderate: { label: "moderate", color: "#f59e0b", bg: "bg-[#f59e0b]/10 text-[#f59e0b] border-[#f59e0b]/30" },
  high: { label: "high", color: "#ef4444", bg: "bg-[#ef4444]/10 text-[#ef4444] border-[#ef4444]/30" },
}

export function SeverityResultCard({ diseaseName, diseaseSlug, severity, score, remedy, domain, image }: SeverityResultCardProps) {
  const t = useTranslations('severity.result')
  const config = severityConfig[severity]
  const isDerma = domain === "dermatology"
  const chartData = [
    { name: "Score", value: score },
    { name: "Remaining", value: 100 - score },
  ]

  const imageUrl = image ? `${API_BASE}${image}` : null;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5 }}
      className={cn(
        "rounded-2xl glass p-8",
        isDerma ? "neon-glow-blue neon-border-blue" : "neon-glow-green neon-border-green"
      )}
    >
      <div className="flex flex-col items-center gap-6 text-center">
        {imageUrl && (
          <div className="relative h-24 w-24 overflow-hidden rounded-full border-2 glass">
            <Image src={imageUrl} alt={diseaseName} fill className="object-cover" sizes="96px" unoptimized />
          </div>
        )}

        <div className={cn("inline-flex items-center rounded-full border px-4 py-1.5 text-sm font-medium", config.bg)}>
          {t(config.label)}
        </div>

        <h2 className="text-2xl font-bold text-foreground">{diseaseName}</h2>

        <div className="relative h-48 w-48">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={80}
                startAngle={90}
                endAngle={-270}
                dataKey="value"
                stroke="none"
              >
                <Cell fill={config.color} />
                <Cell fill="rgba(255,255,255,0.05)" />
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-bold text-foreground">{score}%</span>
            <span className="text-xs text-muted-foreground">{t('severityLabel')}</span>
          </div>
        </div>

        <div className="w-full rounded-xl glass p-5 text-left neon-border-purple">
          <h3 className="mb-2 text-sm font-semibold text-foreground">{t('recommendedActions')}</h3>
          <p className="text-sm leading-relaxed text-muted-foreground">{remedy}</p>
        </div>

        <div className="flex w-full flex-col gap-3 sm:flex-row">
          <Link href={`/${domain}/chatbot`} className="flex-1">
            <Button className={cn(
              "w-full gap-2 border-0 text-[#0a0a14]",
              isDerma
                ? "bg-gradient-to-r from-[#00c6ff] to-[#0072ff] hover:opacity-90"
                : "bg-gradient-to-r from-[#00ff87] to-[#38f9d7] hover:opacity-90"
            )}>
              <MessageCircle className="h-4 w-4" />
              {t('buttons.chat')}
            </Button>
          </Link>
          {/* CORRECTED LINK: uses original slug and correct route */}
          <Link href={`/${domain}/knowledge-hub/${diseaseSlug}`} className="flex-1">
            <Button variant="outline" className="w-full gap-2 glass neon-border-purple text-foreground hover:bg-secondary">
              <BookOpen className="h-4 w-4" />
              {t('buttons.learnMore')}
            </Button>
          </Link>
        </div>
      </div>
    </motion.div>
  )
}