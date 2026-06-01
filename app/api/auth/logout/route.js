// app/api/auth/logout/route.js
import { NextResponse } from 'next/server';

// O logout é feito no cliente via supabase.auth.signOut().
// Esta route pode ser usada para invalidar tokens server-side se necessário no futuro.
export async function POST() {
  return NextResponse.json({ success: true });
}
