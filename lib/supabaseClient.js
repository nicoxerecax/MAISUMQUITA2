import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storage: {
      getItem: (key) => {
        if (typeof window === 'undefined') return null;
        // Tenta ler do cookie primeiro para o middleware ver, se não der, pega do localStorage
        const name = key + '=';
        const decodedCookie = decodeURIComponent(document.cookie);
        const ca = decodedCookie.split(';');
        for (let i = 0; i < ca.length; i++) {
          let c = ca[i].trim();
          if (c.indexOf(name) === 0) return c.substring(name.length, c.length);
        }
        return window.localStorage.getItem(key);
      },
      setItem: (key, value) => {
        if (typeof window === 'undefined') return;
        window.localStorage.setItem(key, value);
        // Salva como Cookie para a Vercel/Middleware conseguir ler no servidor
        // Em produção usa Secure para HTTPS
        const isProd = window.location.protocol === 'https:';
        document.cookie = `${key}=${value}; path=/; max-age=31536000; ${isProd ? 'secure; samesite=lax' : 'samesite=lax'}`;
      },
      removeItem: (key) => {
        if (typeof window === 'undefined') return;
        window.localStorage.removeItem(key);
        document.cookie = `${key}=; path=/; max-age=-1;`;
      },
    },
  },
});
