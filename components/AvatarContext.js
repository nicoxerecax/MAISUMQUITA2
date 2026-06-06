'use client';

import { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';

const AvatarContext = createContext({ avatarUrl: null, recarregarAvatar: () => {} });

export function AvatarProvider({ children }) {
  const [avatarUrl, setAvatarUrl] = useState(null);

  async function recarregarAvatar(uid) {
    if (!uid) return;
    try {
      const { data } = supabase.storage.from('avatars').getPublicUrl(uid);
      if (data?.publicUrl) setAvatarUrl(`${data.publicUrl}?t=${Date.now()}`);
    } catch { /* sem foto */ }
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) recarregarAvatar(session.user.id);
    });
  }, []);

  return (
    <AvatarContext.Provider value={{ avatarUrl, setAvatarUrl, recarregarAvatar }}>
      {children}
    </AvatarContext.Provider>
  );
}

export function useAvatar() {
  return useContext(AvatarContext);
}
