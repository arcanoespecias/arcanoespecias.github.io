// /api/receta-notify.js — Envía al admin el correo "nueva receta IA pendiente
// de autorización". El panel admin lo llama justo después de guardar la receta
// como borrador. Guard: Authorization: Bearer <ARCANO_ADMIN_TOKEN>.

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Content-Type': 'application/json'
};

function esc(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function onRequestPost({ request, env }) {
  if (!env?.BREVO_API_KEY || !env?.ARCANO_ADMIN_TOKEN) {
    return new Response(JSON.stringify({ ok: false, error: 'BREVO_API_KEY o ARCANO_ADMIN_TOKEN no configuradas' }), { status: 500, headers: CORS_HEADERS });
  }
  const auth = request.headers.get('Authorization') || '';
  if (auth !== `Bearer ${env.ARCANO_ADMIN_TOKEN}`) {
    return new Response(JSON.stringify({ ok: false, error: 'Token inválido' }), { status: 401, headers: CORS_HEADERS });
  }

  let receta;
  try {
    receta = await request.json();
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: 'JSON inválido' }), { status: 400, headers: CORS_HEADERS });
  }
  if (!receta?.titulo || !Array.isArray(receta?.pasos)) {
    return new Response(JSON.stringify({ ok: false, error: 'La receta no tiene titulo o pasos' }), { status: 400, headers: CORS_HEADERS });
  }

  const ingsHtml = (receta.ingredientes || []).map(function(i) { return '<li style="margin:0 0 6px 0">' + esc(i) + '</li>'; }).join('');
  const pasosHtml = (receta.pasos || []).map(function(p) { return '<li style="margin:0 0 10px 0">' + esc(p) + '</li>'; }).join('');
  const prodsHtml = (receta.productos_usados || []).map(function(p) {
    return '<span style="display:inline-block;padding:6px 14px;background:#2a221a;border:1px solid #d7a04f;border-radius:20px;color:#d7a04f;font-size:13px;margin:0 6px 6px 0">' + esc(p) + '</span>';
  }).join('');

  const html =
'<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"></head>' +
'<body style="margin:0;padding:0;background:#15110e;font-family:Georgia,\'Times New Roman\',serif">' +
'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#15110e;padding:24px 12px"><tr><td align="center">' +
'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;background:#15110e;border:1px solid #3a322a;border-radius:12px">' +

'<tr><td align="center" style="padding:32px 24px 8px 24px">' +
'<img src="https://arcanoespecias.com/icons/arcano-email-logo.png?v=2" width="140" style="width:140px;max-width:140px;height:auto;display:block" alt="Arcano Especias">' +
'</td></tr>' +

'<tr><td align="center" style="padding:16px 24px 0 24px">' +
'<h1 style="margin:0;color:#dcd8cf;font-size:22px;font-weight:normal;letter-spacing:1px">NUEVA RECETA IA</h1>' +
'<p style="margin:8px 0 0 0;color:#d7a04f;font-size:13px;letter-spacing:2px;text-transform:uppercase">Pendiente de tu autorización</p>' +
'</td></tr>' +

'<tr><td style="padding:24px 32px 0 32px">' +
'<h2 style="margin:0;color:#dcd8cf;font-size:20px;line-height:1.3">' + esc(receta.titulo) + '</h2>' +
'<p style="margin:8px 0 0 0;color:#8a8378;font-size:14px">' +
esc(receta.categoria || '') + ' &middot; ' + esc(receta.dificultad || '') + ' &middot; ' + esc(receta.tiempo || '') + ' &middot; ' + esc(receta.porciones || '') +
'</p>' +
(receta.descripcion ? '<p style="margin:16px 0 0 0;color:#dcd8cf;font-size:15px;line-height:1.7">' + esc(receta.descripcion) + '</p>' : '') +
'</td></tr>' +

(prodsHtml ? '<tr><td style="padding:20px 32px 0 32px"><p style="margin:0 0 10px 0;color:#8a8378;font-size:12px;letter-spacing:1px;text-transform:uppercase">Blend usado</p>' + prodsHtml + '</td></tr>' : '') +

(ingsHtml ? '<tr><td style="padding:24px 32px 0 32px"><p style="margin:0 0 10px 0;color:#8a8378;font-size:12px;letter-spacing:1px;text-transform:uppercase">Ingredientes</p><ul style="margin:0;padding-left:20px;color:#dcd8cf;font-size:14px;line-height:1.6">' + ingsHtml + '</ul></td></tr>' : '') +

(pasosHtml ? '<tr><td style="padding:24px 32px 0 32px"><p style="margin:0 0 10px 0;color:#8a8378;font-size:12px;letter-spacing:1px;text-transform:uppercase">Preparación</p><ol style="margin:0;padding-left:20px;color:#dcd8cf;font-size:14px;line-height:1.7">' + pasosHtml + '</ol></td></tr>' : '') +

(receta.consejo_chef ? '<tr><td style="padding:24px 32px 0 32px"><div style="border-left:2px solid #d7a04f;padding:4px 0 4px 14px"><p style="margin:0;color:#d7a04f;font-size:12px;letter-spacing:1px;text-transform:uppercase">Consejo del chef</p><p style="margin:6px 0 0 0;color:#dcd8cf;font-size:14px;line-height:1.6">' + esc(receta.consejo_chef) + '</p></div></td></tr>' : '') +

'<tr><td align="center" style="padding:32px 32px 40px 32px">' +
'<a href="https://arcanoespecias.com/admin/" style="display:inline-block;padding:14px 32px;background:#d7a04f;color:#15110e;font-size:14px;font-weight:bold;letter-spacing:1px;border-radius:8px;text-decoration:none">REVISAR Y AUTORIZAR EN EL PANEL</a>' +
'<p style="margin:16px 0 0 0;color:#6b6357;font-size:12px">La receta NO aparece en la tienda hasta que la autorices como "Autorizar y publicar" en Recetas IA.</p>' +
'</td></tr>' +

'</table></td></tr></table></body></html>';

  try {
    const resp = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': env.BREVO_API_KEY,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        sender: { email: 'hola@arcanoespecias.com', name: 'Arcano Especias' },
        to: [{ email: 'arcanoespecias@gmail.com' }],
        subject: 'Receta IA pendiente de autorizar: ' + receta.titulo,
        htmlContent: html
      })
    });
    const result = await resp.json().catch(() => ({}));
    return new Response(JSON.stringify({ ok: resp.ok, status: resp.status, response: result.messageId ? { messageId: result.messageId } : result }), { headers: CORS_HEADERS });
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: e.message }), { status: 500, headers: CORS_HEADERS });
  }
}
