// Cliente de Supabase con permisos de servidor (solo se usa dentro de /api, nunca en el navegador).
// Variables de entorno en Vercel:
//   SUPABASE_URL                 Project URL (https://xxxx.supabase.co)
//   SUPABASE_SERVICE_ROLE_KEY    clave "service_role" o "Secret key" (secreta)
import { createClient } from '@supabase/supabase-js';

export const admin = createClient(process.env.SUPABASE_URL || '', process.env.SUPABASE_SERVICE_ROLE_KEY || '', {
  auth: { persistSession: false, autoRefreshToken: false }
});
