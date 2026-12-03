// Tarea automática diaria (Vercel Cron, ver vercel.json).
// 1) Borra las fotos y audios ORIGINALES de los envíos que tengan más de 7 días.
//    No toca el consentimiento ni la firma (están en la base de datos) ni las fotos publicadas.
// 2) Al consultar la base de datos todos los días, evita que Supabase pause el proyecto gratuito.
//
// Variable de entorno opcional: CRON_SECRET (Vercel la envía sola en cada ejecución programada).
import { admin } from './_supabase.js';

const DIAS = 7;

export default async function handler(req, res) {
  if (process.env.CRON_SECRET && req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) {
    return res.status(401).json({ error: 'No autorizado' });
  }
  const limite = Date.now() - DIAS * 864e5;
  let borrados = 0;
  try {
    // Recorre las carpetas (una por persona) del depósito privado "envios"
    const { data: carpetas, error } = await admin.storage.from('envios').list('', { limit: 1000 });
    if (error) throw error;
    for (const c of carpetas || []) {
      if (c.id) continue; // es un archivo suelto, no una carpeta
      const { data: archivos } = await admin.storage.from('envios').list(c.name, { limit: 1000 });
      const viejos = (archivos || []).filter(a => a.created_at && new Date(a.created_at).getTime() < limite).map(a => `${c.name}/${a.name}`);
      if (viejos.length) {
        const { error: e2 } = await admin.storage.from('envios').remove(viejos);
        if (!e2) borrados += viejos.length;
      }
    }
    // Marca los envíos vencidos
    const { data: marcados } = await admin.from('envios')
      .update({ archivos_borrados: true })
      .lt('archivos_hasta', Date.now()).eq('archivos_borrados', false).select('uid');
    return res.status(200).json({ ok: true, archivosBorrados: borrados, enviosMarcados: (marcados || []).length });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: String(e.message || e) });
  }
}
