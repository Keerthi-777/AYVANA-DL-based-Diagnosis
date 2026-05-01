"use client"

import { useState, useRef, useEffect } from "react"
import Link from "next/link"
import { motion } from "framer-motion"
import { ArrowLeft, Trash2, Home } from "lucide-react"   // <-- added Home
import { Button } from "@/components/ui/button"
import { ChatBubble, TypingIndicator } from "@/components/chat-bubble"
import { ChatInput } from "@/components/chat-input"
import { cn } from "@/lib/utils"
import api from "@/lib/api"
import { useTranslations, useLocale } from 'next-intl'
import { toast } from "sonner"
import Interactive3DIcon from "@/components/interactive-3d-icon"
import { LanguageSelector } from "@/components/language-selector"

interface Message {
  id: string
  text: string
  isUser: boolean
  timestamp: string
  imageUrl?: string
  diagnosis?: string
  confidence?: number
  expertAnalysis?: string
  warnings?: string[]
}

interface ChatbotUIProps {
  domain: "dermatology" | "agriculture"
  domainLabel: string
}

const getTime = () =>
  new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })

export function ChatbotUI({ domain, domainLabel }: ChatbotUIProps) {
  const t = useTranslations('chatbot')
  const locale = useLocale()
  const isDerma = domain === "dermatology"
  const [showChat, setShowChat] = useState(false)
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      text: t('welcomeMessage', { domainLabel, topic: t(`topics.${domain}`) }),
      isUser: false,
      timestamp: getTime(),
    },
  ])
  const [isTyping, setIsTyping] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, isTyping])

  const handleSend = async (
    text: string,
    image?: File | null,
    audioBlob?: Blob
  ) => {
    const userMsg: Message = {
      id: Date.now().toString(),
      text: text || (audioBlob ? t('voiceMessage') : t('imageMessage')),
      isUser: true,
      timestamp: getTime(),
      imageUrl: image ? URL.createObjectURL(image) : undefined,
    }
    setMessages((prev) => [...prev, userMsg])
    setIsTyping(true)

    try {
      let responseData: any = {}

      if (audioBlob) {
        const formData = new FormData()
        formData.append("file", audioBlob, "recording.webm")
        formData.append("domain", domain)

        const res = await api.post("/api/process-voice", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        })
        responseData = res.data.data
        setMessages((prev) => [
          ...prev,
          {
            id: (Date.now() + 1).toString(),
            text: responseData.response,
            isUser: false,
            timestamp: getTime(),
          },
        ])
      } else if (image) {
        const formData = new FormData()
        formData.append("file", image)
        formData.append("domain", domain)
        formData.append("lang", locale)

        const res = await api.post("/api/process-image", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        })
        responseData = res.data.data
        console.log("Image analysis response:", responseData) // Debug

        const assistantMsg: Message = {
          id: (Date.now() + 1).toString(),
          text: "I've analyzed your image. Here are the results:",
          isUser: false,
          timestamp: getTime(),
          diagnosis: responseData.model_diagnosis,
          confidence: responseData.model_confidence,
          expertAnalysis: responseData.expert_analysis,
          warnings: responseData.warning ? [responseData.warning] : undefined,
        }
        setMessages((prev) => [...prev, assistantMsg])
      } else if (text) {
        const res = await api.post("/api/process-text", {
          input: text,
          domain,
          lang: locale,
        })
        responseData = res.data.data
        setMessages((prev) => [
          ...prev,
          {
            id: (Date.now() + 1).toString(),
            text: responseData.response,
            isUser: false,
            timestamp: getTime(),
          },
        ])
      }
    } catch (error: any) {
      console.error("API error:", error)
      let errorMsg = t('errorMessage')
      if (error.name === 'AuthError') {
        toast.error(t('sessionExpired'))
        setTimeout(() => {
          window.location.href = '/auth/login'
        }, 2000)
        errorMsg = t('sessionExpired')
      }
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          text: errorMsg,
          isUser: false,
          timestamp: getTime(),
        },
      ])
    } finally {
      setIsTyping(false)
    }
  }

  const clearChat = () => {
    setMessages([
      {
        id: "welcome",
        text: t('welcomeMessage', { domainLabel, topic: t(`topics.${domain}`) }),
        isUser: false,
        timestamp: getTime(),
      },
    ])
  }

  if (!showChat) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <Interactive3DIcon type={domain} onStart={() => setShowChat(true)} />
      </div>
    )
  }

  return (
    <div className="flex h-screen flex-col bg-background">
      <header
        className={cn(
          "flex items-center justify-between border-b glass-strong px-4 py-3",
          isDerma ? "border-[#00c6ff]/10" : "border-[#00ff87]/10"
        )}
      >
        <div className="flex items-center gap-3">
          <Link href={`/${domain}`}>
            <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full" aria-label={t('goBack')}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          {/* Home button added here */}
          <Link href="/">
            <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full" aria-label="Home">
              <Home className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1
              className={cn(
                "text-sm font-semibold",
                isDerma ? "text-[#00c6ff]" : "text-[#00ff87]"
              )}
            >
              {domainLabel}
            </h1>
            <p className="text-xs text-muted-foreground">{t('header.subtitle')}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <LanguageSelector />
          <Button
            variant="ghost"
            size="sm"
            onClick={clearChat}
            className="gap-1.5 text-xs text-muted-foreground hover:text-destructive-foreground"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {t('clearChat')}
          </Button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-4" ref={scrollRef}>
        <div className="mx-auto flex max-w-3xl flex-col gap-4">
          {messages.map((msg) => (
            <ChatBubble
              key={msg.id}
              message={msg.text}
              isUser={msg.isUser}
              timestamp={msg.timestamp}
              imageUrl={msg.imageUrl}
              variant={domain}
              diagnosis={msg.diagnosis}
              confidence={msg.confidence}
              expertAnalysis={msg.expertAnalysis}
              warnings={msg.warnings}
            />
          ))}
          {isTyping && <TypingIndicator variant={domain} />}
        </div>
      </div>

      <div className="mx-auto w-full max-w-3xl">
        <ChatInput onSend={handleSend} disabled={isTyping} variant={domain} />
      </div>
    </div>
  )
}