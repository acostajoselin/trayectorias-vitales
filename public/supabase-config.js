// Datos de conexión a Supabase.
// Cópielos desde: Supabase → su proyecto → Project Settings → API (o "Data API" / "API Keys").
//   SUPABASE_URL       → "sb_publishable_UFM5wrVlfbDmHglesQ-qUA_0_nVEWzk", algo como https://abcdefgh.supabase.co
//   SUPABASE_ANON_KEY  → la clave pública: "sb_secret_6yaLthQ0oxrL_KNu7V2VkA_JMlu8ism" o "Publishable key" (empieza por eyJ… o sb_publishable_…)
// Estas dos son públicas: identifican el proyecto. La seguridad la dan las reglas de supabase.sql.
// ¡NUNCA pegue aquí la clave "service_role" / "Secret key"! Esa va solo en Vercel.
export const SUPABASE_URL = 'sb_publishable_UFM5wrVlfbDmHglesQ-qUA_0_nVEWzk';
export const SUPABASE_ANON_KEY = sb_secret_6yaLthQ0oxrL_KNu7V2VkA_JMlu8ism';
