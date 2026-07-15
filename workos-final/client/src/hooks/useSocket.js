import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { useStore } from '../stores/useStore';

// Use current origin in production so socket connects to same Railway domain
const SOCKET_URL = import.meta.env.VITE_API_URL || window.location.origin;
let socketInstance = null;

export function useSocket() {
  const { token, addMessage, addNotification, updateTask, removeTask,
    setOnline, setOffline, setTyping, addInboxMail } = useStore();

  useEffect(() => {
    if (!token || socketInstance) return;

    socketInstance = io(SOCKET_URL, { auth: { token }, transports: ['websocket'] });

    socketInstance.on('connect', () => console.log('🔌 Socket connected'));
    socketInstance.on('disconnect', () => console.log('🔌 Socket disconnected'));

    socketInstance.on('message', (msg) => addMessage(msg.channel_id, msg));
    socketInstance.on('notification', (n) => addNotification(n));
    socketInstance.on('task:updated', ({ id, updates }) => updateTask(id, updates));
    socketInstance.on('task:deleted', ({ id }) => removeTask(id));
    socketInstance.on('mail:new', (m) => addInboxMail(m));
    socketInstance.on('user:online', ({ id }) => setOnline(id));
    socketInstance.on('user:offline', ({ id }) => setOffline(id));
    socketInstance.on('typing:start', ({ user_id, user_name, channel_id }) => setTyping(channel_id, user_id, user_name, true));
    socketInstance.on('typing:stop', ({ user_id, channel_id }) => setTyping(channel_id, user_id, '', false));
    socketInstance.on('announcement:new', (a) => addNotification({ type: 'announcement', title: a.title, body: '', link: '/announcements' }));

    return () => {
      socketInstance?.disconnect();
      socketInstance = null;
    };
  }, [token]);

  return socketInstance;
}

export function getSocket() { return socketInstance; }
