'use client'

import { useEffect, useRef, useCallback } from 'react'
import { io, type Socket } from 'socket.io-client'
import { getAccessToken } from '@/lib/axios'

// Set NEXT_PUBLIC_SOCKET_URL (falls back to NEXT_PUBLIC_API_URL if omitted).
const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL ?? process.env.NEXT_PUBLIC_API_URL ?? ''

// ── Types ─────────────────────────────────────────────────────

type EventHandler = (...args: unknown[]) => void

interface UseSocketReturn {
  socket: Socket | null
  joinRoom: (bookingId: string) => void
  leaveRoom: (bookingId: string) => void
  onEvent: (event: string, handler: EventHandler) => () => void
  emit: (event: string, ...args: unknown[]) => void
}

// ── Hook ──────────────────────────────────────────────────────

/**
 * useSocket
 *
 * Manages a single Socket.io connection for the lifetime of the consuming
 * component. The socket is created on mount and torn down on unmount.
 *
 * The access token is sent as a query parameter so the server can
 * authenticate the connection without a separate handshake message.
 */
export function useSocket(): UseSocketReturn {
  const socketRef = useRef<Socket | null>(null)

  // ── Connect on mount ──────────────────────────────────────

  useEffect(() => {
    const token = getAccessToken()

    const socket = io(SOCKET_URL, {
      auth: { token },
      query: { token: token ?? '' },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    })

    socket.on('connect', () => {
      if (process.env.NODE_ENV === 'development') {
        console.debug('[socket] connected:', socket.id)
      }
    })

    socket.on('connect_error', (err) => {
      if (process.env.NODE_ENV === 'development') {
        console.warn('[socket] connection error:', err.message)
      }
    })

    socket.on('disconnect', (reason) => {
      if (process.env.NODE_ENV === 'development') {
        console.debug('[socket] disconnected:', reason)
      }
    })

    socketRef.current = socket

    return () => {
      socket.disconnect()
      socketRef.current = null
    }
  }, [])

  // ── joinRoom ──────────────────────────────────────────────

  const joinRoom = useCallback((bookingId: string): void => {
    socketRef.current?.emit('booking:join', bookingId)
  }, [])

  // ── leaveRoom ─────────────────────────────────────────────

  const leaveRoom = useCallback((bookingId: string): void => {
    socketRef.current?.emit('booking:leave', bookingId)
  }, [])

  // ── onEvent ───────────────────────────────────────────────
  // Returns an unsubscribe function for easy cleanup in useEffect.

  const onEvent = useCallback(
    (event: string, handler: EventHandler): (() => void) => {
      socketRef.current?.on(event, handler)
      return () => {
        socketRef.current?.off(event, handler)
      }
    },
    [],
  )

  // ── emit ──────────────────────────────────────────────────

  const emit = useCallback((event: string, ...args: unknown[]): void => {
    socketRef.current?.emit(event, ...args)
  }, [])

  return {
    socket: socketRef.current,
    joinRoom,
    leaveRoom,
    onEvent,
    emit,
  }
}
