import { useCallback, useEffect, useRef, useState } from 'react'

// Stay slightly under Sarvam Dictate REST's 30-second limit.
const MAX_RECORDING_SECONDS = 29

const PREFERRED_MIME_TYPES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/mp4',
  'audio/ogg;codecs=opus',
]

function pickMimeType() {
  if (typeof window === 'undefined' || typeof window.MediaRecorder === 'undefined') {
    return ''
  }
  return PREFERRED_MIME_TYPES.find((type) => window.MediaRecorder.isTypeSupported(type)) ?? ''
}

export function useVoiceRecorder({ maxSeconds = MAX_RECORDING_SECONDS, onAutoStop } = {}) {
  const isSupported =
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof window !== 'undefined' &&
    typeof window.MediaRecorder !== 'undefined'

  const [isRecording, setIsRecording] = useState(false)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [error, setError] = useState(null)

  const recorderRef = useRef(null)
  const streamRef = useRef(null)
  const chunksRef = useRef([])
  const timerRef = useRef(null)
  const cancelledRef = useRef(false)
  const stopResolverRef = useRef(null)
  const onAutoStopRef = useRef(onAutoStop)

  useEffect(() => {
    onAutoStopRef.current = onAutoStop
  }, [onAutoStop])

  const cleanup = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
    recorderRef.current = null
    setIsRecording(false)
    setElapsedSeconds(0)
  }, [])

  useEffect(() => {
    return () => {
      cancelledRef.current = true
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop()
      }
      cleanup()
    }
  }, [cleanup])

  const stopRecording = useCallback(() => {
    return new Promise((resolve) => {
      const recorder = recorderRef.current
      if (!recorder || recorder.state === 'inactive') {
        cleanup()
        resolve(null)
        return
      }
      stopResolverRef.current = resolve
      recorder.stop()
    })
  }, [cleanup])

  const cancelRecording = useCallback(() => {
    cancelledRef.current = true
    const recorder = recorderRef.current
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop()
    } else {
      cleanup()
    }
  }, [cleanup])

  const startRecording = useCallback(async () => {
    setError(null)
    if (!isSupported) {
      setError('Voice recording is not supported in this browser. Try Chrome, Edge, or Firefox.')
      return false
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mimeType = pickMimeType()
      const recorder = mimeType
        ? new window.MediaRecorder(stream, { mimeType })
        : new window.MediaRecorder(stream)

      streamRef.current = stream
      recorderRef.current = recorder
      chunksRef.current = []
      cancelledRef.current = false

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data)
        }
      }

      recorder.onstop = () => {
        const wasCancelled = cancelledRef.current
        const finalType = recorder.mimeType || mimeType || 'audio/webm'
        const blob =
          !wasCancelled && chunksRef.current.length > 0
            ? new Blob(chunksRef.current, { type: finalType })
            : null
        chunksRef.current = []

        const resolver = stopResolverRef.current
        stopResolverRef.current = null
        cleanup()

        if (resolver) {
          resolver(blob)
        } else if (blob && onAutoStopRef.current) {
          onAutoStopRef.current(blob)
        }
      }

      recorder.start()
      setIsRecording(true)
      setElapsedSeconds(0)

      let seconds = 0
      timerRef.current = setInterval(() => {
        seconds += 1
        setElapsedSeconds(seconds)
        if (seconds >= maxSeconds && recorderRef.current?.state === 'recording') {
          recorderRef.current.stop()
        }
      }, 1000)

      return true
    } catch (err) {
      cleanup()
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setError('Microphone access was denied. Allow mic permission in your browser and try again.')
      } else if (err.name === 'NotFoundError') {
        setError('No microphone was found on this device.')
      } else {
        setError('Could not start recording. Check your microphone and try again.')
      }
      return false
    }
  }, [cleanup, isSupported, maxSeconds])

  const clearError = useCallback(() => setError(null), [])

  return {
    isSupported,
    isRecording,
    elapsedSeconds,
    maxSeconds,
    error,
    startRecording,
    stopRecording,
    cancelRecording,
    clearError,
  }
}
