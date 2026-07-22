import { create } from 'zustand'
import type { Notification } from '@/types'

// ── State & Actions ───────────────────────────────────────────

interface NotificationStore {
  notifications: Notification[]
  unreadCount: number

  // Actions
  setNotifications: (notifications: Notification[]) => void
  addNotification: (notification: Notification) => void
  markRead: (id: string) => void
  markAllRead: () => void
  setUnreadCount: (count: number) => void
}

// ── Store ─────────────────────────────────────────────────────

export const useNotificationStore = create<NotificationStore>((set) => ({
  // ── Initial State ─────────────────────────────────────────
  notifications: [],
  unreadCount: 0,

  // ── Actions ───────────────────────────────────────────────

  setNotifications: (notifications: Notification[]) => {
    const unreadCount = notifications.filter((n) => !n.isRead).length
    set({ notifications, unreadCount })
  },

  addNotification: (notification: Notification) => {
    set((state) => {
      const notifications = [notification, ...state.notifications]
      const unreadCount = notifications.filter((n) => !n.isRead).length
      return { notifications, unreadCount }
    })
  },

  markRead: (id: string) => {
    set((state) => {
      const notifications = state.notifications.map((n) =>
        n.id === id ? { ...n, isRead: true } : n,
      )
      const unreadCount = notifications.filter((n) => !n.isRead).length
      return { notifications, unreadCount }
    })
  },

  markAllRead: () => {
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, isRead: true })),
      unreadCount: 0,
    }))
  },

  setUnreadCount: (count: number) => {
    set({ unreadCount: count })
  },
}))
