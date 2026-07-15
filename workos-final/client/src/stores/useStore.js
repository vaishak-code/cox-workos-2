import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useStore = create(
  persist(
    (set, get) => ({
      // ── Auth ────────────────────────────────────────────────────────────
      user: null,
      token: null,
      setAuth: (user, token) => set({ user, token }),
      logout: () => {
        set({ user: null, token: null });
        localStorage.removeItem('workos_token');
      },
      updateUser: (updates) => set(s => ({ user: { ...s.user, ...updates } })),

      // ── UI Preferences ──────────────────────────────────────────────────
      theme: 'light',
      accentColor: '#2a78d6',
      sidebarCollapsed: false,
      activeModule: 'dashboard',
      setTheme: (theme) => set({ theme }),
      setAccentColor: (color) => set({ accentColor: color }),
      setSidebarCollapsed: (v) => set({ sidebarCollapsed: v }),
      setActiveModule: (m) => set({ activeModule: m }),

      // ── Notifications ────────────────────────────────────────────────────
      notifications: [],
      unreadCount: 0,
      setNotifications: (notifications, unreadCount) => set({ notifications, unreadCount }),
      addNotification: (n) => set(s => ({ notifications: [n, ...s.notifications], unreadCount: s.unreadCount + 1 })),
      markAllRead: () => set({ unreadCount: 0, notifications: get().notifications.map(n => ({ ...n, is_read: 1 })) }),

      // ── Chat ─────────────────────────────────────────────────────────────
      activeChannelId: null,
      channels: [],
      messages: {},
      onlineUsers: new Set(),
      typingUsers: {},
      setActiveChannel: (id) => set({ activeChannelId: id }),
      setChannels: (channels) => set({ channels }),
      addMessage: (channelId, msg) => set(s => ({
        messages: { ...s.messages, [channelId]: [...(s.messages[channelId] || []), msg] }
      })),
      setMessages: (channelId, msgs) => set(s => ({
        messages: { ...s.messages, [channelId]: msgs }
      })),
      prependMessages: (channelId, msgs) => set(s => ({
        messages: { ...s.messages, [channelId]: [...msgs, ...(s.messages[channelId] || [])] }
      })),
      setOnline: (id) => set(s => { const o = new Set(s.onlineUsers); o.add(id); return { onlineUsers: o }; }),
      setOffline: (id) => set(s => { const o = new Set(s.onlineUsers); o.delete(id); return { onlineUsers: o }; }),
      setTyping: (channelId, userId, name, active) => set(s => {
        const t = { ...s.typingUsers };
        if (!t[channelId]) t[channelId] = {};
        if (active) t[channelId][userId] = name;
        else delete t[channelId][userId];
        return { typingUsers: t };
      }),

      // ── Tasks ─────────────────────────────────────────────────────────────
      tasks: [],
      setTasks: (tasks) => set({ tasks }),
      updateTask: (id, updates) => set(s => ({ tasks: s.tasks.map(t => t.id === id ? { ...t, ...updates } : t) })),
      removeTask: (id) => set(s => ({ tasks: s.tasks.filter(t => t.id !== id) })),
      addTask: (task) => set(s => ({ tasks: [task, ...s.tasks] })),

      // ── Mail ──────────────────────────────────────────────────────────────
      inbox: [],
      unreadMail: 0,
      setInbox: (inbox) => set({ inbox, unreadMail: inbox.filter(m => !m.is_read).length }),
      addInboxMail: (m) => set(s => ({ inbox: [m, ...s.inbox], unreadMail: s.unreadMail + 1 })),
    }),
    {
      name: 'workos-store',
      partialize: (state) => ({
        theme: state.theme,
        accentColor: state.accentColor,
        sidebarCollapsed: state.sidebarCollapsed,
        user: state.user,
        token: state.token,
      }),
    }
  )
);
