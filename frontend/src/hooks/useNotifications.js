import { useEffect, useRef, useState } from 'react'
import client from '../api/client'

export function useNotifications() {
  const [notifications, setNotifications] = useState([])
  const intervalRef = useRef(null)

  const fetch = async () => {
    try {
      const res = await client.get('/notifications')
      setNotifications(res.data)
    } catch (_) {}
  }

  useEffect(() => {
    fetch()
    intervalRef.current = setInterval(fetch, 30_000)
    return () => clearInterval(intervalRef.current)
  }, [])

  const markRead = async (id) => {
    await client.put(`/notifications/${id}/read`)
    setNotifications((prev) => prev.map((n) => n.id === id ? { ...n, is_read: true } : n))
  }

  const markAllRead = async () => {
    await client.put('/notifications/read-all')
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))
  }

  const unreadCount = notifications.filter((n) => !n.is_read).length

  return { notifications, unreadCount, markRead, markAllRead, refresh: fetch }
}
