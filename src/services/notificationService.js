import { isSupabaseConfigured, supabase } from '../config/supabase';
import { localStore } from './localStore';

export async function getNotifications(userId) {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) throw new Error(error.message);
    return data || [];
  }
  return localStore
    .getNotifications()
    .filter((n) => n.user_id === userId)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

export async function markNotificationRead(notificationId) {
  if (isSupabaseConfigured) {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', notificationId);
    if (error) throw new Error(error.message);
    return;
  }
  const notifs = localStore.getNotifications();
  const idx = notifs.findIndex((n) => n.id === notificationId);
  if (idx !== -1) {
    notifs[idx].is_read = true;
    localStore.setNotifications(notifs);
  }
}

export async function markAllNotificationsRead(userId) {
  if (isSupabaseConfigured) {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', userId)
      .eq('is_read', false);
    if (error) throw new Error(error.message);
    return;
  }
  const notifs = localStore.getNotifications().map((n) =>
    n.user_id === userId ? { ...n, is_read: true } : n
  );
  localStore.setNotifications(notifs);
}

export async function deleteNotification(notificationId) {
  if (isSupabaseConfigured) {
    const { error } = await supabase.from('notifications').delete().eq('id', notificationId);
    if (error) throw new Error(error.message);
    return;
  }
  localStore.setNotifications(localStore.getNotifications().filter((n) => n.id !== notificationId));
}

export function subscribeToNotifications(userId, onNewNotification) {
  if (!isSupabaseConfigured || !userId) return () => {};
  const channel = supabase
    .channel(`notifications:${userId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${userId}`,
      },
      (payload) => onNewNotification?.(payload.new)
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
