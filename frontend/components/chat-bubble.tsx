"use client";

import { motion } from "framer-motion";
import { Bot, User, AlertTriangle, Sparkles } from "lucide-react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import ReactMarkdown from 'react-markdown';
import rehypeRaw from 'rehype-raw';  
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

interface ChatBubbleProps {
  message: string;
  isUser: boolean;
  timestamp: string;
  imageUrl?: string;
  variant?: "dermatology" | "agriculture";
  diagnosis?: string;
  confidence?: number;
  expertAnalysis?: string;
  warnings?: string[];
}

export function ChatBubble({
  message,
  isUser,
  timestamp,
  imageUrl,
  variant = "dermatology",
  diagnosis,
  confidence,
  expertAnalysis,
  warnings,
}: ChatBubbleProps) {
  const isDerma = variant === "dermatology";

  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.3 }}
      className={cn("flex gap-3 max-w-[85%]", isUser ? "ml-auto flex-row-reverse" : "")}
    >
      <Avatar className={cn(
        "h-8 w-8 shrink-0",
        isUser
          ? "bg-gradient-to-br from-[#9b5dff] to-[#00c6ff]"
          : isDerma
            ? "bg-gradient-to-br from-[#00c6ff] to-[#0072ff]"
            : "bg-gradient-to-br from-[#00ff87] to-[#38f9d7]"
      )}>
        <AvatarFallback>
          {isUser ? <User className="h-4 w-4 text-[#0a0a14]" /> : <Sparkles className="h-4 w-4 text-[#0a0a14]" />}
        </AvatarFallback>
      </Avatar>

      <div className="flex flex-col gap-1">
        {imageUrl && (
          <div className={cn(
            "mb-1 overflow-hidden rounded-xl border",
            isDerma ? "neon-border-blue" : "neon-border-green"
          )}>
            <div className="relative h-40 w-56">
              <Image
                src={imageUrl}
                alt="User uploaded image"
                fill
                className="object-cover"
                sizes="(max-width: 768px) 100vw, 224px"
                unoptimized
              />
            </div>
          </div>
        )}

        <div
          className={cn(
            "rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
            isUser
              ? "rounded-tr-sm bg-gradient-to-r from-[#9b5dff]/20 to-[#00c6ff]/20 text-foreground neon-border-purple"
              : isDerma
                ? "rounded-tl-sm glass text-foreground neon-border-blue"
                : "rounded-tl-sm glass text-foreground neon-border-green"
          )}
        >
          <ReactMarkdown
            rehypePlugins={[rehypeRaw]}  
            components={{
              p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
              strong: ({ children }) => <strong className={isDerma ? "text-[#00c6ff]" : "text-[#00ff87]"}>{children}</strong>,
            }}
          >
            {message}
          </ReactMarkdown>
        </div>

        {/* Diagnosis Card – shown if either diagnosis or expert analysis exists */}
        {(diagnosis || expertAnalysis) && (
          <div className={cn(
            "mt-2 rounded-xl p-4 glass",
            isDerma ? "neon-border-blue" : "neon-border-green"
          )}>
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="h-4 w-4" />
              <span className="font-semibold">Analysis Results</span>
            </div>

            {diagnosis && (
              <div className="grid grid-cols-2 gap-2 mb-3">
                <div>
                  <p className="text-xs text-muted-foreground">Condition</p>
                  <p className="font-medium">{diagnosis}</p>
                </div>
                {confidence !== undefined && (
                  <div>
                    <p className="text-xs text-muted-foreground">Confidence</p>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{Math.round(confidence * 100)}%</span>
                      <div className="w-full bg-secondary rounded-full h-2">
                        <div
                          className={cn(
                            "h-2 rounded-full",
                            confidence > 0.7 ? "bg-green-500" : confidence > 0.5 ? "bg-yellow-500" : "bg-red-500"
                          )}
                          style={{ width: `${Math.round(confidence * 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {expertAnalysis && (
              <div className="mt-2">
                <p className="text-xs font-medium mb-1">Expert Analysis</p>
                <div
                  className="text-sm bg-secondary/50 p-3 rounded-lg prose prose-sm max-w-none"
                  dangerouslySetInnerHTML={{ __html: expertAnalysis }}
                />
              </div>
            )}

            {warnings && warnings.length > 0 && (
              <div className="mt-3 p-2 bg-yellow-500/10 rounded border border-yellow-500/20">
                <ul className="list-disc list-inside text-xs">
                  {warnings.map((w, idx) => (
                    <li key={idx}>{w}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        <span className={cn("text-[10px] text-muted-foreground", isUser ? "text-right" : "")}>
          {timestamp}
        </span>
      </div>
    </motion.div>
  );
}

export function WarningBubble({ warnings, variant = "dermatology" }: { warnings: string[]; variant?: "dermatology" | "agriculture" }) {
  const isDerma = variant === "dermatology";

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex gap-3 max-w-[85%] ml-0"
    >
      <Avatar className="h-8 w-8 bg-yellow-100">
        <AvatarFallback>
          <AlertTriangle className="h-4 w-4 text-yellow-600" />
        </AvatarFallback>
      </Avatar>
      <div className={cn(
        "rounded-xl p-4 glass w-full",
        isDerma ? "neon-border-blue" : "neon-border-green"
      )}>
        <div className="flex items-center gap-2 text-yellow-700 font-medium mb-2">
          <AlertTriangle className="h-4 w-4" />
          <span>Important Notice</span>
        </div>
        <ul className="list-disc list-inside space-y-1 text-sm">
          {warnings.map((warning, idx) => (
            <li key={idx}>{warning}</li>
          ))}
        </ul>
        <div className="mt-3 p-2 bg-white/10 rounded border border-yellow-500/20 text-sm">
          <p className="font-medium">⚠️ Always consult a professional for definitive diagnosis.</p>
        </div>
      </div>
    </motion.div>
  );
}

export function TypingIndicator({ variant = "dermatology" }: { variant?: "dermatology" | "agriculture" }) {
  const isDerma = variant === "dermatology";

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex gap-3 max-w-[85%]"
    >
      <Avatar className={cn(
        "h-8 w-8",
        isDerma
          ? "bg-gradient-to-br from-[#00c6ff] to-[#0072ff]"
          : "bg-gradient-to-br from-[#00ff87] to-[#38f9d7]"
      )}>
        <AvatarFallback>
          <Sparkles className="h-4 w-4 text-[#0a0a14]" />
        </AvatarFallback>
      </Avatar>
      <div className={cn(
        "rounded-2xl rounded-tl-sm glass px-4 py-3",
        isDerma ? "neon-border-blue" : "neon-border-green"
      )}>
        <div className="flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              className={cn(
                "h-2 w-2 rounded-full",
                isDerma ? "bg-[#00c6ff]" : "bg-[#00ff87]"
              )}
              animate={{ y: [0, -4, 0], opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 0.6, delay: i * 0.15, repeat: Infinity }}
            />
          ))}
        </div>
      </div>
    </motion.div>
  );
}