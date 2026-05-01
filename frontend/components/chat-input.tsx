"use client"

import { useState, useRef } from "react"
import { Send, ImagePlus, Mic, X, Square, FileAudio } from "lucide-react"  // added FileAudio
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface ChatInputProps {
  onSend: (message: string, image?: File | null, audioBlob?: Blob) => void
  disabled?: boolean
  variant?: "dermatology" | "agriculture"
}

export function ChatInput({ onSend, disabled, variant = "dermatology" }: ChatInputProps) {
  const [message, setMessage] = useState("")
  const [image, setImage] = useState<File | null>(null)
  const [audioFile, setAudioFile] = useState<File | null>(null)  // <-- new state
  const [isRecording, setIsRecording] = useState(false)
  const [recordingTime, setRecordingTime] = useState(0)
  const fileRef = useRef<HTMLInputElement>(null)
  const audioFileRef = useRef<HTMLInputElement>(null)  // <-- new ref for audio file
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const timerRef = useRef<NodeJS.Timeout | null>(null)

  const isDerma = variant === "dermatology"

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mediaRecorder = new MediaRecorder(stream)
      mediaRecorderRef.current = mediaRecorder
      audioChunksRef.current = []

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data)
        }
      }

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" })
        stream.getTracks().forEach(track => track.stop())
        onSend("", null, audioBlob)
        setRecordingTime(0)
        if (timerRef.current) {
          clearInterval(timerRef.current)
          timerRef.current = null
        }
      }

      mediaRecorder.start()
      setIsRecording(true)

      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1)
      }, 1000)
    } catch (error) {
      console.error("Error accessing microphone:", error)
      alert("Could not access microphone. Please check permissions.")
    }
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop()
      setIsRecording(false)
    }
  }

  const handleSend = () => {
    if (!message.trim() && !image && !audioFile && !isRecording) return

    // If an audio file is selected, send it (overrides recording)
    if (audioFile) {
      onSend(message.trim(), image, audioFile)
      setAudioFile(null)
    } else if (isRecording) {
      stopRecording()
      return
    } else {
      onSend(message.trim(), image)
      setMessage("")
      setImage(null)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  return (
    <div className="border-t border-border glass p-4">
      {/* Image preview */}
      {image && (
        <div className={cn(
          "mb-3 inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm text-muted-foreground",
          isDerma ? "neon-border-blue bg-[#00c6ff]/5" : "neon-border-green bg-[#00ff87]/5"
        )}>
          <ImagePlus className="h-3.5 w-3.5" />
          {image.name}
          <button onClick={() => setImage(null)} className="hover:text-foreground" aria-label="Remove image">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Audio file preview */}
      {audioFile && (
        <div className={cn(
          "mb-3 inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm text-muted-foreground",
          isDerma ? "neon-border-blue bg-[#00c6ff]/5" : "neon-border-green bg-[#00ff87]/5"
        )}>
          <FileAudio className="h-3.5 w-3.5" />
          {audioFile.name}
          <button onClick={() => setAudioFile(null)} className="hover:text-foreground" aria-label="Remove audio">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div className="flex items-end gap-2">
        {/* Hidden file inputs */}
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.[0]) setImage(e.target.files[0])
          }}
          aria-label="Upload image"
        />
        <input
          ref={audioFileRef}
          type="file"
          accept="audio/*"
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.[0]) setAudioFile(e.target.files[0])
          }}
          aria-label="Upload audio file"
        />

        {/* Image upload button */}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => fileRef.current?.click()}
          className={cn("shrink-0 h-10 w-10 rounded-full text-muted-foreground", isDerma ? "hover:text-[#00c6ff]" : "hover:text-[#00ff87]")}
          aria-label="Upload image"
          disabled={disabled || isRecording}
        >
          <ImagePlus className="h-5 w-5" />
        </Button>

        {/* Audio file upload button */}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => audioFileRef.current?.click()}
          className={cn("shrink-0 h-10 w-10 rounded-full text-muted-foreground", isDerma ? "hover:text-[#00c6ff]" : "hover:text-[#00ff87]")}
          aria-label="Upload audio file"
          disabled={disabled || isRecording}
        >
          <FileAudio className="h-5 w-5" />
        </Button>

        {/* Voice recording button */}
        <Button
          variant="ghost"
          size="icon"
          onClick={isRecording ? stopRecording : startRecording}
          className={cn(
            "shrink-0 h-10 w-10 rounded-full",
            isRecording ? "text-destructive-foreground bg-destructive/10 animate-pulse" : cn("text-muted-foreground", isDerma ? "hover:text-[#00c6ff]" : "hover:text-[#00ff87]")
          )}
          aria-label={isRecording ? "Stop recording" : "Start voice recording"}
          disabled={disabled}
        >
          {isRecording ? <Square className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
        </Button>

        {/* Text input area */}
        <div className="relative flex-1">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isRecording ? `Recording... ${formatTime(recordingTime)}` : "Type your message..."}
            disabled={disabled || isRecording}
            rows={1}
            className={cn(
              "w-full resize-none rounded-xl border bg-secondary/50 px-4 py-2.5 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 disabled:opacity-50",
              isDerma ? "border-[#00c6ff]/20 focus:ring-[#00c6ff]/30" : "border-[#00ff87]/20 focus:ring-[#00ff87]/30"
            )}
            aria-label="Chat message input"
          />
          {isRecording && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-destructive-foreground animate-pulse" />
              <span className="text-xs text-destructive-foreground">{formatTime(recordingTime)}</span>
            </div>
          )}
        </div>

        {/* Send button */}
        <Button
          onClick={handleSend}
          disabled={disabled || (!message.trim() && !image && !audioFile && !isRecording)}
          className={cn(
            "shrink-0 h-10 w-10 rounded-full p-0 border-0",
            isDerma
              ? "bg-gradient-to-r from-[#00c6ff] to-[#0072ff] text-[#0a0a14] hover:opacity-90"
              : "bg-gradient-to-r from-[#00ff87] to-[#38f9d7] text-[#0a0a14] hover:opacity-90"
          )}
          aria-label="Send message"
        >
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}