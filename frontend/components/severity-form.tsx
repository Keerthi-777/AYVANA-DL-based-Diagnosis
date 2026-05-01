// frontend/components/severity-form.tsx
"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"
import { useTranslations } from 'next-intl'

interface Question {
  id: number
  question: string
  options: string[]
}

interface SeverityFormProps {
  questions: Question[]
  onSubmit: (answers: Record<number, number>) => void
  variant?: "dermatology" | "agriculture"
  disabled?: boolean
}

const optionColors = [
  "border-[#00ff87]/30 bg-[#00ff87]/5 text-[#00ff87] data-[state=checked]:border-[#00ff87] data-[state=checked]:bg-[#00ff87]/15",
  "border-[#f59e0b]/30 bg-[#f59e0b]/5 text-[#f59e0b] data-[state=checked]:border-[#f59e0b] data-[state=checked]:bg-[#f59e0b]/15",
  "border-[#ef4444]/30 bg-[#ef4444]/5 text-[#ef4444] data-[state=checked]:border-[#ef4444] data-[state=checked]:bg-[#ef4444]/15",
]

export function SeverityForm({ questions, onSubmit, variant = "dermatology", disabled = false }: SeverityFormProps) {
  const t = useTranslations('severity')
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const progress = (Object.keys(answers).length / questions.length) * 100
  const allAnswered = Object.keys(answers).length === questions.length
  const isDerma = variant === "dermatology"

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (allAnswered && !disabled) onSubmit(answers)
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">{t('progress')}</span>
          <span className="font-medium">{Object.keys(answers).length} / {questions.length}</span>
        </div>
        <Progress value={progress} className="h-2" />
      </div>

      {questions.map((q, qi) => (
        <motion.div
          key={q.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: qi * 0.05 }}
          className={cn(
            "rounded-xl glass p-5",
            isDerma ? "neon-border-blue" : "neon-border-green"
          )}
        >
          <p className="mb-3 text-sm font-medium text-foreground">{q.id}. {q.question}</p>
          <RadioGroup
            value={answers[q.id]?.toString()}
            onValueChange={(val) => setAnswers((prev) => ({ ...prev, [q.id]: parseInt(val) }))}
            className="flex flex-col gap-2"
          >
            {q.options.map((opt, oi) => (
              <Label
                key={oi}
                htmlFor={`q${q.id}-o${oi}`}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 text-sm transition-all",
                  optionColors[oi] || optionColors[0]
                )}
              >
                <RadioGroupItem value={oi.toString()} id={`q${q.id}-o${oi}`} />
                {opt}
              </Label>
            ))}
          </RadioGroup>
        </motion.div>
      ))}

      <Button
        type="submit"
        disabled={!allAnswered || disabled}
        className={cn(
          "h-12 w-full font-medium text-base border-0 text-[#0a0a14]",
          isDerma
            ? "bg-gradient-to-r from-[#00c6ff] to-[#0072ff] hover:opacity-90"
            : "bg-gradient-to-r from-[#00ff87] to-[#38f9d7] hover:opacity-90"
        )}
      >
        {disabled ? t('assessing') : t('assessButton')}
      </Button>
    </form>
  )
}