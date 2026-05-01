"use client"

import Link from "next/link"
import { motion } from "framer-motion"
import { ArrowRight } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

interface DomainCardProps {
  title: string
  description: string
  icon: LucideIcon
  href: string
  ctaLabel: string
  variant: "dermatology" | "agriculture"
  delay?: number
}

export function DomainCard({ title, description, icon: Icon, href, ctaLabel, variant, delay = 0 }: DomainCardProps) {
  const isDerma = variant === "dermatology"

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay }}
      whileHover={{ y: -4 }}
    >
      <Link href={href} className="group block">
        <div className={cn(
          "relative overflow-hidden rounded-2xl glass p-8 transition-all duration-500",
          isDerma ? "hover:neon-glow-blue hover:neon-border-blue" : "hover:neon-glow-green hover:neon-border-green"
        )}>
          {/* Gradient overlay */}
          <div className={cn(
            "absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100",
            isDerma
              ? "bg-gradient-to-br from-[#00c6ff]/10 to-[#0072ff]/5"
              : "bg-gradient-to-br from-[#00ff87]/10 to-[#38f9d7]/5"
          )} />

          <div className="relative flex flex-col gap-5">
            <div className={cn(
              "flex h-14 w-14 items-center justify-center rounded-xl",
              isDerma
                ? "bg-gradient-to-br from-[#00c6ff] to-[#0072ff]"
                : "bg-gradient-to-br from-[#00ff87] to-[#38f9d7]"
            )}>
              <Icon className={cn("h-7 w-7", isDerma ? "text-[#0a0a14]" : "text-[#0a0a14]")} />
            </div>
            <div className="flex flex-col gap-2">
              <h3 className={cn(
                "text-2xl font-bold tracking-tight",
                isDerma ? "text-gradient-blue" : "text-gradient-green"
              )}>{title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
            </div>
            <div className={cn(
              "flex items-center gap-2 text-sm font-medium transition-all group-hover:gap-3",
              isDerma ? "text-[#00c6ff]" : "text-[#00ff87]"
            )}>
              {ctaLabel}
              <ArrowRight className="h-4 w-4" />
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  )
}
