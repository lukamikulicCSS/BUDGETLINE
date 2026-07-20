/* ═══════════════════════════════════════════════════════════════
   BUDGT LINE  –  Main Script
   Organised by feature:  Loader · Nav · Reveal · Cookies ·
   Analytics · Form · Chat · Modals · Helpers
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

// inject mobile menu if missing (defensive)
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

/* ── 3.  SCROLL REVEAL ───────────────────────────────────────── */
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

/* ── 4.  SERVICE CARD HOVER GLOW ─────────────────────────────── */
$$('.service-card').forEach(card => {
    card.addEventListener('mousemove', e => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - r.left}px`);
        card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
});

/* ═══════════════════════════════════════════════════════════════
   5.  COOKIE BANNER — pojednostavljena verzija
   ═══════════════════════════════════════════════════════════════ */

const cookieBanner = document.getElementById('cookieBanner');
const CONSENT_KEY = 'bl_cookie_consent';

function cookiesAccepted() {
    try { return localStorage.getItem(CONSENT_KEY) !== null; }
    catch { return false; }
}

function hideCookieBanner() {
    if (!cookieBanner) return;
    // Koristimo style.display umjesto hidden atributa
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

// Wire gumbi
document.getElementById('acceptCookies')?.addEventListener('click', acceptCookies);
document.getElementById('rejectCookies')?.addEventListener('click', rejectCookies);
document.getElementById('clearCookies')?.addEventListener('click', clearCookieData);

/* ═══════════════════════════════════════════════════════════════
   6.  LOCAL ANALYTICS  (privacy-first, opt-in)
   ═══════════════════════════════════════════════════════════════ */

function track(type, meta = {}) {
    const prefs = readCookiePreferences();
    if (!prefs?.analytics) return;

    const data = JSON.parse(storageGet(ANALYTICS_KEY) || '{"visits":0,"events":[]}');
    if (type === 'pageview') data.visits++;

    data.events.push({
        type,
        meta,
        time: new Date().toISOString(),
        path: location.pathname
    });
    data.events = data.events.slice(-500);          // keep last 500
    storageSet(ANALYTICS_KEY, JSON.stringify(data));

    // attempt backend sync (silent fail)
    fetch('/api/analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, meta, path: location.pathname })
    }).catch(() => { });
}

track('pageview');

$$('a[href^="#"]').forEach(a =>
    a.addEventListener('click', () =>
        track('navigation', { target: a.getAttribute('href') })
    )
);

/* ═══════════════════════════════════════════════════════════════
   7.  CONTACT FORM  (validation + captcha + mock submit)
   ═══════════════════════════════════════════════════════════════ */

let capA = 0, capB = 0;

function newCaptcha() {
    capA = Math.floor(Math.random() * 8) + 2;
    capB = Math.floor(Math.random() * 8) + 1;
    const el = $('#captchaQuestion');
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

$('#quoteForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const form = e.currentTarget;
    const msg = $('#formMessage');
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

    if (Number($('#captchaAnswer').value) !== capA + capB) {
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

        msg.textContent = `Hvala! Upit je uspješno poslan. Broj upita: ${result.id}`;
        msg.className = 'success';

        track('form_submit', { service: payload.service });

        form.reset();
        newCaptcha();

    } catch (err) {
        console.error('Greška pri slanju obrasca:', err);
        msg.textContent = `Greška: ${err.message}`;
        msg.className = 'error';
    }
});

/* ═══════════════════════════════════════════════════════════════
   8.  CHAT ASSISTANT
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
const chatBody = $('#chatBody');
const quickWrap = $('#quickQuestions');
const chatLaunch = $('.chat-launch');
const chatCloseBtn = $('.chat header button');

function addBot(text) {
    chatBody.insertAdjacentHTML('beforeend', `<div class="bot-msg">${text}</div>`);
    chatBody.scrollTop = chatBody.scrollHeight;
}

function addUser(text) {
    chatBody.insertAdjacentHTML('beforeend', `<div class="user-msg">${text}</div>`);
    chatBody.scrollTop = chatBody.scrollHeight;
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
    chatEl.classList.add('open');
    chatEl.setAttribute('aria-hidden', 'false');
});

chatCloseBtn?.addEventListener('click', () => {
    chatEl.classList.remove('open');
    chatEl.setAttribute('aria-hidden', 'true');
});

/* ═══════════════════════════════════════════════════════════════
   9.  LEGAL MODALS  (privacy / cookies text)
   ═══════════════════════════════════════════════════════════════ */

const modal = $('#infoModal');
const modalContent = $('#modalContent');
const modalClose = $('.modal-close');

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

$$('[data-modal]').forEach(a =>
    a.addEventListener('click', e => {
        e.preventDefault();
        modalContent.innerHTML = legalTexts[a.dataset.modal] || '';
        modal.classList.add('open');
    })
);

modalClose?.addEventListener('click', () => modal.classList.remove('open'));

modal?.addEventListener('click', e => {
    if (e.target === modal) modal.classList.remove('open');
});


/* ═══════════════════════════════════════════════════════════════
   9b.  OTP PHONE VERIFICATION  (demo)
   ═══════════════════════════════════════════════════════════════ */

const sendCodeBtn = $('#sendCode');
const verifyCodeBtn = $('#verifyCode');
const otpBox = $('#otpBox');
const otpInput = $('#otpInput');
const otpDisplay = $('#otpDisplay');
const phoneStatus = $('#phoneStatus');

let currentOtp = '';
let phoneVerified = false;

function generateOtp() {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

sendCodeBtn?.addEventListener('click', () => {
    const phoneInput = $('input[name="phone"]');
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
/* ═══════════════════════════════════════════════════════════════
   10.  MISC
   ═══════════════════════════════════════════════════════════════ */

// dynamic copyright year
const yearEl = $('#year');
if (yearEl) yearEl.textContent = new Date().getFullYear();