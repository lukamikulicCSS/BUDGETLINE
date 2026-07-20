/* ═══════════════════════════════════════════════════════════════
   BUDGT LINE  —  Main Script
   ═══════════════════════════════════════════════════════════════ */

'use strict';

/* ── 0.  DOM helpers ─────────────────────────────────────────── */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

/* ── 1.  LOADER ──────────────────────────────────────────────── */
window.addEventListener('load', () =>
    setTimeout(() => $('#loader').classList.add('hide'), 650)
);

/* ── 2.  HEADER & MOBILE NAV ─────────────────────────────────── */
const menuBtn = $('.menu-btn');
const mobileMenu = $('.mobile-menu');

if (mobileMenu) {
    menuBtn?.addEventListener('click', () => {
        const open = mobileMenu.classList.toggle('open');
        menuBtn.setAttribute('aria-expanded', open);
        mobileMenu.setAttribute('aria-hidden', !open);
    });

    $$('.mobile-menu a').forEach(a =>
        a.addEventListener('click', () => mobileMenu.classList.remove('open'))
    );
}

/* ── 3.  SMOOTH SCROLL NAVIGATION ────────────────────────────── */
// Smooth scroll s offsetom za fiksni header
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const targetId = this.getAttribute('href');
        const targetEl = document.querySelector(targetId);
        if (targetEl) {
            const headerOffset = 80;
            const elementPosition = targetEl.getBoundingClientRect().top;
            const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
            window.scrollTo({
                top: offsetPosition,
                behavior: 'smooth'
            });
            // Zatvori mobilni izbornik ako je otvoren
            mobileMenu?.classList.remove('open');
        }
    });
});

/* ── 4.  SCROLL REVEAL ───────────────────────────────────────── */
const revealObserver = new IntersectionObserver(
    entries => entries.forEach(e => {
        if (e.isIntersecting) {
            e.target.classList.add('visible');
        } else {
            e.target.classList.remove('visible');
        }
    }),
    { threshold: 0.14 }
);
$$('.reveal').forEach(el => revealObserver.observe(el));

/* ── 5.  SERVICE CARD HOVER GLOW ─────────────────────────────── */
$$('.service-card').forEach(card => {
    card.addEventListener('mousemove', e => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - r.left}px`);
        card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
});

/* ═══════════════════════════════════════════════════════════════
   6.  COOKIE BANNER — pojednostavljena verzija
   ═══════════════════════════════════════════════════════════════ */

/* ═══════════════════════════════════════════════════════════════
   6.  COOKIE BANNER
   ═══════════════════════════════════════════════════════════════ */

const cookieBanner = document.getElementById('cookieBanner');
const CONSENT_KEY = 'bl_cookie_consent';

function cookiesAccepted() {
    try { return localStorage.getItem(CONSENT_KEY) !== null; }
    catch { return false; }
}

function hideCookieBanner() {
    if (!cookieBanner) return;
    cookieBanner.style.display = 'none';
}

function acceptCookies() {
    try { localStorage.setItem(CONSENT_KEY, 'accepted'); } catch { }
    hideCookieBanner();
}

function rejectCookies() {
    try { localStorage.setItem(CONSENT_KEY, 'rejected'); } catch { }
    hideCookieBanner();
}

function clearCookieData() {
    try {
        localStorage.removeItem(CONSENT_KEY);
        localStorage.removeItem('bl_analytics');
        localStorage.removeItem('bl_chat_open');
        sessionStorage.removeItem('bl_admin');
    } catch { }
    if (cookieBanner) {
        cookieBanner.style.display = 'flex';
    }
    alert('Privola i lokalna analitika su obrisane.');
}

// Prikaži banner ako korisnik još nije dao privolu
if (cookieBanner && !cookiesAccepted()) {
    cookieBanner.style.display = 'flex';
}

document.getElementById('acceptCookies')?.addEventListener('click', acceptCookies);
document.getElementById('rejectCookies')?.addEventListener('click', rejectCookies);
document.getElementById('clearCookies')?.addEventListener('click', clearCookieData);
/* ═══════════════════════════════════════════════════════════════
   7.  LOCAL ANALYTICS  (privacy-first, opt-in)
   ═══════════════════════════════════════════════════════════════ */

function track(type, meta = {}) {
    let canTrack = false;
    try { canTrack = localStorage.getItem(CONSENT_KEY) === 'accepted'; } catch { }
    if (!canTrack) return;

    const ANALYTICS_KEY = 'bl_analytics';
    let data;
    try {
        data = JSON.parse(localStorage.getItem(ANALYTICS_KEY) || '{"visits":0,"events":[]}');
    } catch { data = { visits: 0, events: [] }; }

    if (type === 'pageview') data.visits++;
    data.events.push({
        type, meta,
        time: new Date().toISOString(),
        path: location.pathname
    });
    data.events = data.events.slice(-500);

    try { localStorage.setItem(ANALYTICS_KEY, JSON.stringify(data)); } catch { }

    fetch('/api/analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, meta, path: location.pathname })
    }).catch(() => { });
}

track('pageview');

/* ═══════════════════════════════════════════════════════════════
   8.  CAPTCHA
   ═══════════════════════════════════════════════════════════════ */

let capA = 0, capB = 0;

function newCaptcha() {
    capA = Math.floor(Math.random() * 8) + 2;
    capB = Math.floor(Math.random() * 8) + 1;
    const el = document.getElementById('captchaQuestion');
    if (el) el.textContent = `${capA} + ${capB} =`;
}

function isValidPhone(phone) {
    const n = phone.replace(/[\s()-]/g, '');
    return /^\+?[0-9]{8,15}$/.test(n);
}

function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

newCaptcha();

/* ═══════════════════════════════════════════════════════════════
   9.  OTP PHONE VERIFICATION  (demo)
   ═══════════════════════════════════════════════════════════════ */

const sendCodeBtn = document.getElementById('sendCode');
const verifyCodeBtn = document.getElementById('verifyCode');
const otpBox = document.getElementById('otpBox');
const otpInput = document.getElementById('otpInput');
const otpDisplay = document.getElementById('otpDisplay');
const phoneStatus = document.getElementById('phoneStatus');

let currentOtp = '';
let phoneVerified = false;

function generateOtp() {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

sendCodeBtn?.addEventListener('click', () => {
    const phoneInput = document.querySelector('input[name="phone"]');
    const phone = phoneInput?.value.trim();

    if (!phone || !isValidPhone(phone)) {
        phoneStatus.textContent = 'Unesite ispravan broj telefona prije potvrde.';
        phoneStatus.style.color = '#bd2c2c';
        return;
    }

    currentOtp = generateOtp();
    otpBox.hidden = false;
    otpDisplay.textContent = `Demo kod: ${currentOtp}`;
    phoneStatus.textContent = 'Kod poslan (demo). Unesite kod u polje ispod.';
    phoneStatus.style.color = '#087b58';
});

verifyCodeBtn?.addEventListener('click', () => {
    if (otpInput.value.trim() === currentOtp && currentOtp !== '') {
        phoneVerified = true;
        phoneStatus.textContent = 'Broj telefona je potvrđen.';
        phoneStatus.style.color = '#087b58';
        otpBox.hidden = true;
        sendCodeBtn.textContent = 'Potvrđeno';
        sendCodeBtn.disabled = true;
        sendCodeBtn.style.background = '#087b58';
    } else {
        phoneStatus.textContent = 'Kod nije točan. Pokušajte ponovno.';
        phoneStatus.style.color = '#bd2c2c';
        otpInput.value = '';
        otpInput.focus();
    }
});

/* ═══════════════════════════════════════════════════════════════
   10.  CONTACT FORM  (validation + captcha + toast notification)
   ═══════════════════════════════════════════════════════════════ */

// Toast notification funkcija
function showToast(message, type = 'success') {
    // Ukloni postojeći toast ako postoji
    const existing = document.getElementById('formToast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.id = 'formToast';
    toast.style.cssText = `
    position: fixed;
    top: 24px;
    right: 24px;
    z-index: 9999;
    padding: 18px 28px;
    border-radius: 16px;
    font-weight: 700;
    font-size: 15px;
    color: #fff;
    background: ${type === 'success' ? 'linear-gradient(135deg, #087b58, #0a9e6e)' : 'linear-gradient(135deg, #bd2c2c, #d43f3f)'};
    box-shadow: 0 12px 40px rgba(0,0,0,.25);
    transform: translateX(120%);
    transition: transform .4s cubic-bezier(.34,1.56,.64,1);
    max-width: 420px;
    line-height: 1.5;
  `;
    toast.textContent = message;
    document.body.appendChild(toast);

    // Animiraj ulaz
    requestAnimationFrame(() => {
        toast.style.transform = 'translateX(0)';
    });

    // Automatski ukloni nakon 5 sekundi
    setTimeout(() => {
        toast.style.transform = 'translateX(120%)';
        setTimeout(() => toast.remove(), 400);
    }, 5000);
}

document.getElementById('quoteForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const form = e.currentTarget;
    const msg = document.getElementById('formMessage');
    msg.className = '';

    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }

    const payload = Object.fromEntries(new FormData(form));

    if (!isValidEmail(payload.email)) {
        msg.textContent = 'Unesite ispravnu e-mail adresu.';
        msg.className = 'error';
        return;
    }

    if (!isValidPhone(payload.phone)) {
        msg.textContent = 'Unesite ispravan broj telefona, primjerice +385 99 797 2273.';
        msg.className = 'error';
        return;
    }

    if (!phoneVerified) {
        msg.textContent = 'Potvrdite broj telefona prije slanja upita.';
        msg.className = 'error';
        return;
    }

    if (Number(document.getElementById('captchaAnswer').value) !== capA + capB) {
        msg.textContent = 'Captcha odgovor nije točan.';
        msg.className = 'error';
        newCaptcha();
        return;
    }

    msg.textContent = 'Slanje...';

    try {
        const response = await fetch('/api/leads', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || 'Slanje upita nije uspjelo.');
        }

        // USPJEŠNO — prikaži toast i poruku
        const successMsg = `Hvala! Upit je uspješno poslan. Broj upita: ${result.id}`;
        msg.textContent = successMsg;
        msg.className = 'success';
        showToast(successMsg, 'success');

        track('form_submit', { service: payload.service });

        form.reset();
        phoneVerified = false;
        currentOtp = '';
        if (sendCodeBtn) {
            sendCodeBtn.textContent = 'Potvrdi';
            sendCodeBtn.disabled = false;
            sendCodeBtn.style.background = '';
        }
        if (otpBox) otpBox.hidden = true;
        if (otpDisplay) otpDisplay.textContent = '';
        if (phoneStatus) {
            phoneStatus.textContent = 'Potvrda broja je obavezna.';
            phoneStatus.style.color = '';
        }
        newCaptcha();

    } catch (err) {
        console.error('Greška pri slanju obrasca:', err);
        const errorMsg = `Greška: ${err.message}`;
        msg.textContent = errorMsg;
        msg.className = 'error';
        showToast(errorMsg, 'error');
    }
});

/* ═══════════════════════════════════════════════════════════════
   11.  CHAT ASSISTANT
   ═══════════════════════════════════════════════════════════════ */

const qa = [
    ['Koje usluge nudite?',
        'Nudimo knjigovodstvo i računovodstvo, obračun plaća, PDV i porezne prijave, e-Račune i digitalizaciju, blagajničko poslovanje te putne naloge.'],
    ['Koliko košta usluga?',
        'Cijena ovisi o obliku poslovanja, broju dokumenata, zaposlenika i PDV statusu. Pošaljite upit i dobit ćete prilagođenu ponudu.'],
    ['Radite li s paušalnim obrtima?',
        'Da, podržavamo paušalne i druge obrte te pomažemo s evidencijama, obvezama i rokovima.'],
    ['Mogu li promijeniti računovođu?',
        'Da. Možemo dogovoriti uredan prijenos dokumentacije i početnog stanja bez prekida poslovanja.'],
    ['Kako dostavljam dokumente?',
        'Dokumente možete dostavljati digitalno, e-mailom ili kroz dogovoreni sustav razmjene i arhive.'],
    ['Gdje se nalazite?',
        'Nalazimo se na adresi Ulica Kralja Zvonimira 38, Imotski. Radno vrijeme je ponedjeljak–petak 08:00–16:00.']
];

const chatEl = $('.chat');
const chatBody = document.getElementById('chatBody');
const quickWrap = document.getElementById('quickQuestions');
const chatLaunch = document.querySelector('.chat-launch');
const chatCloseBtn = document.querySelector('.chat header button');

function addBot(text) {
    chatBody?.insertAdjacentHTML('beforeend', `<div class="bot-msg">${text}</div>`);
    if (chatBody) chatBody.scrollTop = chatBody.scrollHeight;
}

function addUser(text) {
    chatBody?.insertAdjacentHTML('beforeend', `<div class="user-msg">${text}</div>`);
    if (chatBody) chatBody.scrollTop = chatBody.scrollHeight;
}

qa.forEach(([q, a]) => {
    const btn = document.createElement('button');
    btn.textContent = q;
    btn.addEventListener('click', () => {
        addUser(q);
        setTimeout(() => {
            addBot(a);
            track('chat_question', { q });
        }, 250);
    });
    quickWrap?.appendChild(btn);
});

chatLaunch?.addEventListener('click', () => {
    chatEl?.classList.add('open');
    chatEl?.setAttribute('aria-hidden', 'false');
});

chatCloseBtn?.addEventListener('click', () => {
    chatEl?.classList.remove('open');
    chatEl?.setAttribute('aria-hidden', 'true');
});

/* ═══════════════════════════════════════════════════════════════
   12.  LEGAL MODALS  (privacy / cookies text)
   ═══════════════════════════════════════════════════════════════ */

const modal = document.getElementById('infoModal');
const modalContent = document.getElementById('modalContent');
const modalClose = document.querySelector('.modal-close');

const legalTexts = {
    privacy: `<h2>Politika privatnosti</h2>
    <p>Podaci iz kontaktnog obrasca koriste se isključivo radi odgovora na upit i pripreme ponude.
    U ovoj demonstracijskoj verziji podaci se spremaju samo u lokalnu pohranu preglednika.</p>
    <p>Za produkcijsku objavu potrebno je uskladiti tekst s konkretnim procesima obrade,
    rokovima čuvanja i izvršiteljima obrade.</p>`,

    cookies: `<h2>Politika kolačića</h2>
    <p>Stranica koristi nužnu lokalnu pohranu za postavke privole.
    Osnovna analitika uključuje broj posjeta i interakcije, ali se aktivira tek nakon prihvaćanja.</p>
    <p>Podaci u demo verziji ne napuštaju preglednik korisnika.</p>`
};

document.querySelectorAll('[data-modal]').forEach(a =>
    a.addEventListener('click', e => {
        e.preventDefault();
        if (modalContent) modalContent.innerHTML = legalTexts[a.dataset.modal] || '';
        modal?.classList.add('open');
    })
);

modalClose?.addEventListener('click', () => modal?.classList.remove('open'));

modal?.addEventListener('click', e => {
    if (e.target === modal) modal.classList.remove('open');
});

/* ═══════════════════════════════════════════════════════════════
   13.  MISC
   ═══════════════════════════════════════════════════════════════ */

const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();