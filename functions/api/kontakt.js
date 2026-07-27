/**
 * BUDGET LINE — obrada kontakt-obrasca
 * Cloudflare Pages Function → https://budget-line.com/api/kontakt
 *
 * Šalje dva e-maila preko Resenda:
 *   1. obavijest o upitu na info@budget-line.com (Reply-To = posjetitelj)
 *   2. potvrdu primitka posjetitelju
 *
 * Varijable okoline (Cloudflare → Pages → Settings → Environment variables):
 *   RESEND_API_KEY      — API ključ iz resend.com/api-keys                [Secret]
 *   CONTACT_TO          — info@budget-line.com                             [Plaintext]
 *   CONTACT_FROM        — "Budget Line <upiti@budget-line.com>"            [Plaintext]
 *   BUSINESS_PHONE      — +385 99 797 2273                                 [Plaintext, neobavezno]
 *   TURNSTILE_SECRET_KEY — Secret Key iz Cloudflare → Turnstile → domena   [Secret]
 *
 * Domena pošiljatelja (budget-line.com) je verificirana u Resendu.
 */

function brand(env = {}) {
  const tel = (env.BUSINESS_PHONE || '+385 99 797 2273').trim();
  return {
    ...BRAND,
    tel,
    telHref: tel.replace(/[^0-9+]/g, '')
  };
}

const BRAND = {
  navy: '#071c33',
  blue: '#0a5fa8',
  sky: '#16bce8',
  text: '#10283f',
  muted: '#64788c',
  line: '#cfe4f1',
  bg: '#f8fcff',
  logo: 'https://budget-line.com/assets/logo.png',
  site: 'https://budget-line.com/',
  tel: '+385 99 797 2273',
  telHref: '+385997972273',
  adresa: 'Ulica Kralja Zvonimira 38, 21260 Imotski',
  radnoVrijeme: 'Ponedjeljak – petak, 08:00 – 16:00'
};

/* ── Pomoćne funkcije ─────────────────────────────────────────── */

function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

function isValidEmail(v) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && v.length <= 254;
}

function isValidPhone(v) {
  return /^\+?[0-9]{8,15}$/.test(String(v).replace(/[\s()\-.]/g, ''));
}

/**
 * Provjerava Cloudflare Turnstile token preko siteverify API-ja.
 * https://developers.cloudflare.com/turnstile/get-started/server-side-validation/
 */
async function provjeriTurnstile(token, secretKey, ip) {
  if (!token || !secretKey) return false;

  const body = new URLSearchParams();
  body.append('secret', secretKey);
  body.append('response', token);
  if (ip) body.append('remoteip', ip);

  const resp = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body
  });

  if (!resp.ok) return false;
  const data = await resp.json().catch(() => null);
  return !!data?.success;
}

/* ── Zajednički dijelovi e-maila ──────────────────────────────── */

function emailShell(B, innerHtml, preheader) {
  return `<!doctype html>
<html lang="hr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>Budget Line</title>
</head>
<body style="margin:0;padding:0;background:${B.bg};">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preheader)}</div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${B.bg};padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;">

          <!-- ZAGLAVLJE -->
          <tr>
            <td style="background:${B.navy};background-image:linear-gradient(135deg,${B.navy} 0%,#0a3a63 60%,${B.blue} 100%);border-radius:20px 20px 0 0;padding:36px 40px 30px;text-align:center;">
              <img src="${B.logo}" alt="Budget Line" width="170" style="width:170px;max-width:60%;height:auto;display:block;margin:0 auto 14px;">
              <div style="font-family:'Manrope',Arial,Helvetica,sans-serif;font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:#8fd8f2;font-weight:700;">
                Knjigovodstvo i računovodstvo &middot; Imotski
              </div>
            </td>
          </tr>

          ${innerHtml}

          <!-- PODNOŽJE -->
          <tr>
            <td style="background:#ffffff;border:1px solid ${B.line};border-top:0;border-radius:0 0 20px 20px;padding:26px 40px 30px;text-align:center;font-family:'Manrope',Arial,Helvetica,sans-serif;">
              <div style="font-size:15px;font-weight:800;color:${B.text};margin-bottom:10px;">BUDGET LINE j.d.o.o.</div>
              <div style="font-size:13px;line-height:1.9;color:${B.muted};">
                ${B.adresa}<br>
                <a href="tel:${B.telHref}" style="color:${B.blue};text-decoration:none;font-weight:700;">${B.tel}</a>
                &nbsp;&middot;&nbsp;
                <a href="${B.site}" style="color:${B.blue};text-decoration:none;font-weight:700;">budget-line.com</a><br>
                ${B.radnoVrijeme}
              </div>
              <div style="margin-top:16px;padding-top:16px;border-top:1px solid ${B.line};font-size:11px;line-height:1.7;color:#93a5b5;">
                OIB 45239243925 &middot; MBS 060470291
              </div>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function redPodatka(B, oznaka, vrijednost, hrefPrefix) {
  const v = esc(vrijednost);
  const prikaz = hrefPrefix
    ? `<a href="${hrefPrefix}${v}" style="color:${B.blue};text-decoration:none;font-weight:700;">${v}</a>`
    : `<span style="font-weight:700;color:${B.text};">${v}</span>`;

  return `
    <tr>
      <td style="padding:11px 0;border-bottom:1px solid ${B.line};font-family:'Manrope',Arial,Helvetica,sans-serif;">
        <div style="font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:${B.muted};font-weight:700;margin-bottom:3px;">${esc(oznaka)}</div>
        <div style="font-size:15px;line-height:1.5;">${prikaz}</div>
      </td>
    </tr>`;
}

/* ── 1. E-mail: obavijest o novom upitu (interni) ─────────────── */

function emailObavijest(B, d, meta) {
  const inner = `
    <tr>
      <td style="background:#ffffff;border:1px solid ${B.line};border-top:0;border-bottom:0;padding:36px 40px 10px;font-family:'Manrope',Arial,Helvetica,sans-serif;">
        <div style="display:inline-block;background:#e6f7fe;color:${B.blue};font-size:11px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;padding:7px 14px;border-radius:999px;margin-bottom:16px;">Novi upit</div>
        <h1 style="margin:0 0 6px;font-size:25px;line-height:1.3;color:${B.text};font-weight:800;letter-spacing:-.02em;">${esc(d.name)}</h1>
        <p style="margin:0 0 26px;font-size:15px;color:${B.muted};line-height:1.6;">
          Upit poslan preko obrasca na web stranici${d.company ? ` &middot; ${esc(d.company)}` : ''}
        </p>

        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
          ${redPodatka(B, 'Ime i prezime', d.name)}
          ${d.company ? redPodatka(B, 'Tvrtka / obrt', d.company) : ''}
          ${redPodatka(B, 'E-mail', d.email, 'mailto:')}
          ${redPodatka(B, 'Telefon', d.phone, 'tel:')}
          ${d.service ? redPodatka(B, 'Vrsta usluge', d.service) : ''}
        </table>

        <div style="margin:26px 0 0;">
          <div style="font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:${B.muted};font-weight:700;margin-bottom:8px;">Poruka</div>
          <div style="background:${B.bg};border:1px solid ${B.line};border-left:4px solid ${B.sky};border-radius:14px;padding:18px 20px;font-size:15px;line-height:1.75;color:${B.text};white-space:pre-wrap;">${esc(d.message)}</div>
        </div>

        <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 8px;">
          <tr>
            <td style="border-radius:999px;background-image:linear-gradient(135deg,#0fa7da,#42d4f3);background-color:#0fa7da;">
              <a href="mailto:${esc(d.email)}?subject=${encodeURIComponent('Odgovor na vaš upit — Budget Line')}"
                 style="display:inline-block;padding:14px 30px;font-family:'Manrope',Arial,Helvetica,sans-serif;font-size:15px;font-weight:800;color:#03223c;text-decoration:none;border-radius:999px;">
                Odgovori na upit &nbsp;&rarr;
              </a>
            </td>
          </tr>
        </table>

        <p style="margin:18px 0 30px;font-size:12px;line-height:1.7;color:#93a5b5;">
          Zaprimljeno: ${esc(meta.vrijeme)}${meta.drzava ? ` &middot; ${esc(meta.drzava)}` : ''}<br>
          Odgovorom na ovaj e-mail pišete izravno pošiljatelju upita.
        </p>
      </td>
    </tr>`;

  return emailShell(B, inner, `Novi upit: ${d.name}${d.service ? ' — ' + d.service : ''}`);
}

/* ── 2. E-mail: potvrda posjetitelju ──────────────────────────── */

function emailPotvrda(B, d) {
  const imeKratko = String(d.name).trim().split(/\s+/)[0];

  const inner = `
    <tr>
      <td style="background:#ffffff;border:1px solid ${B.line};border-top:0;border-bottom:0;padding:40px 40px 8px;font-family:'Manrope',Arial,Helvetica,sans-serif;text-align:center;">

        <div style="width:66px;height:66px;line-height:66px;margin:0 auto 22px;border-radius:50%;background:#e6f7fe;color:${B.blue};font-size:30px;font-weight:800;">&#10003;</div>

        <h1 style="margin:0 0 12px;font-size:27px;line-height:1.3;color:${B.text};font-weight:800;letter-spacing:-.025em;">
          Hvala na upitu, ${esc(imeKratko)}.
        </h1>
        <p style="margin:0 0 30px;font-size:16px;line-height:1.7;color:${B.muted};">
          Vaš upit je uspješno zaprimljen. Javljamo se s prijedlogom usluge
          <strong style="color:${B.text};">u roku od jednog radnog dana</strong>.
        </p>
      </td>
    </tr>

    <tr>
      <td style="background:#ffffff;border:1px solid ${B.line};border-top:0;border-bottom:0;padding:0 40px;font-family:'Manrope',Arial,Helvetica,sans-serif;">
        <div style="background:${B.bg};border:1px solid ${B.line};border-radius:18px;padding:24px 26px;">
          <div style="font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:${B.muted};font-weight:800;margin-bottom:14px;">Sažetak vašeg upita</div>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
            ${d.company ? `
            <tr>
              <td style="padding:6px 0;font-size:14px;color:${B.muted};width:120px;vertical-align:top;">Tvrtka / obrt</td>
              <td style="padding:6px 0;font-size:14px;color:${B.text};font-weight:700;">${esc(d.company)}</td>
            </tr>` : ''}
            ${d.service ? `
            <tr>
              <td style="padding:6px 0;font-size:14px;color:${B.muted};vertical-align:top;">Usluga</td>
              <td style="padding:6px 0;font-size:14px;color:${B.text};font-weight:700;">${esc(d.service)}</td>
            </tr>` : ''}
            <tr>
              <td style="padding:6px 0;font-size:14px;color:${B.muted};vertical-align:top;">Kontakt</td>
              <td style="padding:6px 0;font-size:14px;color:${B.text};font-weight:700;">${esc(d.email)}</td>
            </tr>
            <tr>
              <td style="padding:6px 0;font-size:14px;color:${B.muted};vertical-align:top;">Poruka</td>
              <td style="padding:6px 0;font-size:14px;color:${B.text};line-height:1.6;white-space:pre-wrap;">${esc(d.message)}</td>
            </tr>
          </table>
        </div>
      </td>
    </tr>

    <tr>
      <td style="background:#ffffff;border:1px solid ${B.line};border-top:0;border-bottom:0;padding:28px 40px 36px;font-family:'Manrope',Arial,Helvetica,sans-serif;text-align:center;">
        <p style="margin:0 0 18px;font-size:15px;line-height:1.7;color:${B.muted};">
          Trebate nešto prije nego se javimo? Nazovite nas slobodno.
        </p>
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto;">
          <tr>
            <td style="border-radius:999px;background-image:linear-gradient(135deg,#0fa7da,#42d4f3);background-color:#0fa7da;">
              <a href="tel:${B.telHref}" style="display:inline-block;padding:15px 34px;font-size:15px;font-weight:800;color:#03223c;text-decoration:none;border-radius:999px;">
                ${B.tel}
              </a>
            </td>
          </tr>
        </table>
        <p style="margin:24px 0 0;font-size:12px;line-height:1.7;color:#93a5b5;">
          Ovu poruku primili ste jer je s vaše e-mail adrese poslan upit preko obrasca na
          <a href="${B.site}" style="color:#93a5b5;">budget-line.com</a>.<br>
          Ako niste vi poslali upit, slobodno zanemarite ovu poruku.
        </p>
      </td>
    </tr>`;

  return emailShell(B, inner, 'Zaprimili smo vaš upit — javljamo se u roku od jednog radnog dana.');
}

/* ── Slanje preko Resenda ─────────────────────────────────────── */

async function posalji(apiKey, payload) {
  const resp = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  if (!resp.ok) {
    const detalj = await resp.text().catch(() => '');
    throw new Error(`Resend ${resp.status}: ${detalj}`);
  }
  return resp.json();
}

/* ── Ruta ─────────────────────────────────────────────────────── */

export async function onRequestPost({ request, env }) {
  if (!env.RESEND_API_KEY) {
    console.error('RESEND_API_KEY nije postavljen');
    return json({ error: 'Slanje trenutno nije dostupno. Nazovite nas ili pokušajte kasnije.' }, 500);
  }

  const B = brand(env);
  const primatelj = env.CONTACT_TO || 'info@budget-line.com';
  const posiljatelj = env.CONTACT_FROM || 'Budget Line <info@budget-line.com>';

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Neispravan format zahtjeva.' }, 400);
  }

  const d = {
    name: String(body.name || '').trim().slice(0, 120),
    company: String(body.company || '').trim().slice(0, 160),
    email: String(body.email || '').trim().slice(0, 254),
    phone: String(body.phone || '').trim().slice(0, 40),
    service: String(body.service || '').trim().slice(0, 80),
    message: String(body.message || '').trim().slice(0, 4000)
  };

  if (!d.name || !d.email || !d.message) {
    return json({ error: 'Ime, e-mail i poruka su obavezni.' }, 400);
  }
  if (!isValidEmail(d.email)) {
    return json({ error: 'Unesite ispravnu e-mail adresu.' }, 400);
  }
  if (d.phone && !isValidPhone(d.phone)) {
    return json({ error: 'Unesite ispravan broj telefona, primjerice +385 99 797 2273.' }, 400);
  }

  const turnstileOk = await provjeriTurnstile(
    body.turnstileToken,
    env.TURNSTILE_SECRET_KEY,
    request.headers.get('cf-connecting-ip')
  );
  if (!turnstileOk) {
    return json({ error: 'Provjera nije uspjela. Osvježite stranicu i pokušajte ponovno.' }, 400);
  }
  // Zaštita od ubacivanja zaglavlja u e-mail
  if (/[\r\n]/.test(d.name + d.email + d.company + d.service)) {
    return json({ error: 'Neispravan unos.' }, 400);
  }

  const meta = {
    vrijeme: new Date().toLocaleString('hr-HR', { timeZone: 'Europe/Zagreb' }),
    drzava: request.headers.get('cf-ipcountry') || ''
  };

  try {
    // 1. Obavijest — mora proći, inače upit je izgubljen
    await posalji(env.RESEND_API_KEY, {
      from: posiljatelj,
      to: [primatelj],
      reply_to: d.email,
      subject: `Novi upit: ${d.name}${d.service ? ' — ' + d.service : ''}`,
      html: emailObavijest(B, d, meta)
    });
  } catch (e) {
    console.error('Slanje obavijesti nije uspjelo:', e.message);
    return json({ error: `Slanje upita nije uspjelo. Nazovite nas na ${B.tel}.` }, 502);
  }

  try {
    // 2. Potvrda posjetitelju — ako padne, upit je ipak stigao
    await posalji(env.RESEND_API_KEY, {
      from: posiljatelj,
      to: [d.email],
      reply_to: primatelj,
      subject: 'Zaprimili smo vaš upit — Budget Line',
      html: emailPotvrda(B, d)
    });
  } catch (e) {
    console.error('Slanje potvrde nije uspjelo:', e.message);
  }

  return json({ ok: true, message: 'Upit je uspješno poslan.' });
}

// Napomena: izvozimo samo onRequestPost. Cloudflare Pages automatski vraća
// 405 Method Not Allowed za GET, PUT i ostale metode.
