/* ═══════════════════════════════════════════════════════════════
   BUDGT LINE  —  Main Script
   ═══════════════════════════════════════════════════════════════ */

'use strict';

/* ── 0.  DOM helpers ─────────────────────────────────────────── */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

/* ── 1.  LOADER ──────────────────────────────────────────────── */
/* ── 1.  LOADER ──────────────────────────────────────────────── */
window.addEventListener('load', () =>
    setTimeout(() => $('#loader')?.classList.add('hide'), 1150)
);

// Sigurnosna mreža — makni loader najkasnije nakon 4 sekunde,
// čak i ako 'load' event nikad ne okine
setTimeout(() => $('#loader')?.classList.add('hide'), 4000);

/* ── 2.  HEADER & MOBILE NAV ─────────────────────────────────── */
const menuBtn = $('.menu-btn');
const mobileMenu = $('.mobile-menu');

function closeMobileMenu() {
    if (!mobileMenu || !menuBtn) return;

    mobileMenu.classList.remove('open');
    menuBtn.setAttribute('aria-expanded', 'false');
    mobileMenu.setAttribute('aria-hidden', 'true');
}

if (mobileMenu) {
    menuBtn?.addEventListener('click', () => {
        const open = mobileMenu.classList.toggle('open');

        menuBtn.setAttribute('aria-expanded', String(open));
        mobileMenu.setAttribute('aria-hidden', String(!open));
    });

    // Zatvori kada korisnik klikne na stavku izbornika
    $$('.mobile-menu a').forEach(link => {
        link.addEventListener('click', closeMobileMenu);
    });

    // Zatvori čim korisnik počne skrolati stranicu
    window.addEventListener('scroll', () => {
        if (mobileMenu.classList.contains('open')) {
            closeMobileMenu();
        }
    }, { passive: true });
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

let phoneVerified = false;
let currentOtp = '';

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

    const formData = new FormData(form);
    const payload = {
        name: formData.get('name')?.trim() || '',
        company: formData.get('company')?.trim() || '',
        email: formData.get('email')?.trim() || '',
        phone: formData.get('phone')?.trim() || '',
        service: formData.get('service')?.trim() || '',
        message: formData.get('message')?.trim() || ''
    };

    console.log('Šaljem:', payload); // DEBUG

    if (!isValidEmail(payload.email)) {
        msg.textContent = 'Unesite ispravnu e-mail adresu.';
        msg.className = 'error';
        return;
    }

    /* Provjera formata broja telefona */
    if (!isValidPhone(payload.phone)) {
        msg.textContent = 'Unesite ispravan broj telefona, primjerice +385 99 797 2273.';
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
        const response = await fetch('https://formspree.io/f/maqrdbwb', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.errors?.[0]?.message || 'Slanje upita nije uspjelo.');
        }

        const successMsg = 'Hvala! Upit je uspješno poslan, javit ćemo vam se uskoro.';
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
const chatInput = document.getElementById('chatInput');
const chatSendBtn = document.getElementById('chatSend');

function handleUserMessage() {
    const text = chatInput.value.trim();
    if (!text) return;

    addUser(text);
    chatInput.value = '';

    setTimeout(() => {
        const lower = text.toLowerCase();
        const match = qa.find(([q]) => lower.includes(q.toLowerCase().split(' ')[0]) || q.toLowerCase().includes(lower));

        if (match) {
            addBot(match[1]);
        } else {
            addBot('Hvala na pitanju! Za detaljniji odgovor pošaljite upit putem forme ili nas kontaktirajte na +385 99 797 2273.');
        }
        track('chat_message', { q: text });
    }, 250);
}

chatSendBtn?.addEventListener('click', handleUserMessage);
chatInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        handleUserMessage();
    }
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
    <p><strong>Zadnja izmjena:</strong> 22. srpnja 2026.</p>
    
    <h3>1. Uvod</h3>
    <p>BUDGET LINE j.d.o.o. (u daljnjem tekstu: "mi", "naša tvrtka" ili "BUDGET LINE") poštuje vašu privatnost i posvećena je zaštiti vaših osobnih podataka. Ova Politika privatnosti objašnjava kako prikupljamo, koristimo, čuvamo i štitimo vaše osobne podatke prilikom korištenja naše web stranice i usluga.</p>
    
    <h3>2. Tko smo mi</h3>
    <p><strong>Naziv:</strong> BUDGET LINE j.d.o.o.<br>
    <strong>OIB:</strong> 45239243925<br>
    <strong>MBS:</strong> 060470291<br>
    <strong>Adresa:</strong> Ulica Kralja Zvonimira 38, 21260 Imotski<br>
    <strong>E-mail:</strong> barbaragrabovac@gmail.com<br>
    <strong>Telefon:</strong> +385 99 797 2273</p>
    <p>Za sva pitanja u vezi obrade vaših osobnih podataka, možete nas kontaktirati putem navedenih podataka.</p>
    
    <h3>3. Koje podatke prikupljamo</h3>
    <p>Prikupljamo sljedeće kategorije osobnih podataka:</p>
    <ul>
    <li><strong>Identifikacijski podaci:</strong> ime i prezime, naziv tvrtke/obrta</li>
    <li><strong>Kontakt podaci:</strong> e-mail adresa, broj telefona</li>
    <li><strong>Podaci o usluzi:</strong> vrsta tražene usluge, poruka s dodatnim informacijama</li>
    <li><strong>Tehnički podaci:</strong> IP adresa, vrsta preglednika, operacijski sustav, datum i vrijeme pristupa (isključivo uz vašu privolu)</li>
    </ul>
    
    <h3>4. Pravna osnova za obradu podataka</h3>
    <p>Vaše osobne podatke obrađujemo na temelju sljedećih pravnih osnova:</p>
    <ul>
    <li><strong>Izvršenje ugovora ili poduzimanje mjera prije sklapanja ugovora</strong> (članak 6. stavak 1. točka b) GDPR-a) – kada nam dostavite upit za uslugu</li>
    <li><strong>Privola</strong> (članak 6. stavak 1. točka a) GDPR-a) – za analitičke kolačiće i marketinške svrhe</li>
    <li><strong>Zakonita obveza</strong> (članak 6. stavak 1. točka c) GDPR-a) – kada smo zakonski obvezani čuvati određene podatke (npr. računovodstvena dokumentacija)</li>
    <li><strong>Legitimni interes</strong> (članak 6. stavak 1. točka f) GDPR-a) – za osnovnu funkcionalnost stranice i zaštitu naših prava</li>
    </ul>
    
    <h3>5. Svrhe obrade podataka</h3>
    <p>Vaše osobne podatke koristimo u sljedeće svrhe:</p>
    <ul>
    <li>Odgovaranje na vaše upite i pripremu prilagođene ponude</li>
    <li>Pružanje ugovorenih računovodstvenih i knjigovodstvenih usluga</li>
    <li>Komunikacija vezana uz poslovnu suradnju</li>
    <li>Praćenje rokova i obveza vezanih uz vaše poslovanje</li>
    <li>Poboljšanje korisničkog iskustva na našoj web stranici (uz privolu)</li>
    <li>Pravna zaštita i postupanje prema zakonskim obvezama</li>
    </ul>
    
    <h3>6. Rokovi čuvanja podataka</h3>
    <p>Vaše osobne podatke čuvamo samo onoliko dugo koliko je potrebno za ostvarenje svrhe za koju su prikupljeni:</p>
    <ul>
    <li><strong>Podaci iz kontaktnog obrasca:</strong> do 12 mjeseci nakon zadnje komunikacije, osim ako ne uspostavimo suradnju</li>
    <li><strong>Podaci klijenata:</strong> tijekom trajanja suradnje i 11 godina nakon prestanka suradnje (u skladu s propisima o računovodstvu)</li>
    <li><strong>Analitički podaci:</strong> do 26 mjeseci (uz aktivnu privolu)</li>
    <li><strong>Log datoteke servera:</strong> do 30 dana</li>
    </ul>
    
    <h3>7. Prijenos i dijeljenje podataka</h3>
    <p>Vaše osobne podatke <strong>ne prodajemo, ne iznajmljujemo i ne dijelimo</strong> s trećim stranama u komercijalne svrhe. Podatke možemo dijeliti isključivo s:</p>
    <ul>
    <li><strong>Davateljima usluga:</strong> IT i hosting pružateljima usluga koji nam pomažu u radu stranice (s ugovornom obvezom povjerljivosti)</li>
    <li><strong>Državnim tijelima:</strong> kada smo to zakonski obvezani (npr. Porezna uprava, FINA)</li>
    <li><strong>Pravnim stručnjacima:</strong> u slučaju pravnih postupaka radi zaštite naših prava</li>
    </ul>
    
    <h3>8. Sigurnost podataka</h3>
    <p>Primjenjujemo odgovarajuće tehničke i organizacijske mjere zaštite kako bismo zaštitili vaše osobne podatke od neovlaštenog pristupa, gubitka, zloupotrebe ili uništenja. Te mjere uključuju:</p>
    <ul>
    <li>SSL/TLS enkripciju prijenosa podataka</li>
    <li>Ograničen pristup osobnim podacima (samo ovlašteno osoblje)</li>
    <li>Redovito ažuriranje sigurnosnih sustava i softvera</li>
    <li>Pouzdane sigurnosne kopije podataka</li>
    </ul>
    
    <h3>9. Vaša prava</h3>
    <p>U skladu s Općom uredbom o zaštiti podataka (GDPR), imate sljedeća prava:</p>
    <ul>
    <li><strong>Pravo na pristup</strong> – pravo saznati koje vaše podatke obrađujemo</li>
    <li><strong>Pravo na ispravak</strong> – pravo zatražiti ispravak netočnih podataka</li>
    <li><strong>Pravo na brisanje</strong> ("pravo na zaborav") – pravo zatražiti brisanje podataka u određenim okolnostima</li>
    <li><strong>Pravo na ograničenje obrade</strong> – pravo zatražiti privremeni prekid obrade</li>
    <li><strong>Pravo na prigovor</strong> – pravo prigovoriti na obradu temeljenu na legitimnom interesu</li>
    <li><strong>Pravo na prenosivost podataka</strong> – pravo dobiti svoje podatke u strukturiranom formatu</li>
    <li><strong>Pravo na povlačenje privole</strong> – u svakom trenutku možete povući privolu za obradu temeljenu na privoli</li>
    </ul>
    <p>Za ostvarivanje vaših prava, kontaktirajte nas putem e-maila: barbaragrabovac@gmail.com. Odgovorit ćemo u roku od 30 dana.</p>
    
    <h3>10. Kolačići i praćenje</h3>
    <p>Detaljne informacije o korištenju kolačića i sličnih tehnologija nalaze se u našoj <a href="#" data-modal="cookies">Politici kolačića</a>.</p>
    
    <h3>11. Izmjene politike privatnosti</h3>
    <p>Zadržavamo pravo izmjene ove Politike privatnosti. Sve izmjene bit će objavljene na ovoj stranici s naznakom datuma zadnje izmjene. Preporučujemo povremenu provjeru ove stranice.</p>
    
    <h3>12. Pravo na pritužbu</h3>
    <p>Ako smatrate da je vaša prava na zaštitu osobnih podataka povrijeđena, imate pravo podnijeti pritužbu Agenciji za zaštitu osobnih podataka Republike Hrvatske:</p>
    <p><strong>Agencija za zaštitu osobnih podataka</strong><br>
    Martićeva ulica 14, 10000 Zagreb<br>
    E-mail: azop@azop.hr<br>
    Web: www.azop.hr</p>`,

    cookies: `<h2>Politika kolačića</h2>
    <p><strong>Zadnja izmjena:</strong> 22. srpnja 2026.</p>
    
    <h3>1. Što su kolačići?</h3>
    <p>Kolačići (cookies) su male tekstualne datoteke koje web stranica pohranjuje na vaš uređaj (računalo, tablet, mobitel) prilikom posjeta stranici. Oni omogućuju stranici da "zapamti" vaše radnje i preference (kao što su jezik, veličina fonta i druge postavke prikaza) tijekom određenog vremena, tako da ih ne morate ponovno unositi prilikom svakog povratka na stranicu ili prelaska s jedne stranice na drugu.</p>
    
    <h3>2. Koje vrste kolačića koristimo</h3>
    <p>Naša web stranica koristi sljedeće kategorije kolačića:</p>
    
    <h4>2.1. Nužni kolačići (obavezni)</h4>
    <p>Ovi kolačići su neophodni za osnovno funkcioniranje web stranice i ne mogu se isključiti. Omogućuju vam kretanje po stranici i korištenje osnovnih funkcija, poput pristupa sigurnim područjima stranice. Bez ovih kolačića, određene usluge ne bi mogle funkcionirati.</p>
    <ul>
    <li><strong>bl_cookie_consent</strong> – pamti vaš izbor o privoli za kolačiće (trajanje: 1 godina)</li>
    <li><strong>bl_session</strong> – održava vašu sesiju tijekom korištenja stranice (trajanje: sesija)</li>
    </ul>
    
    <h4>2.2. Analitički kolačići (opcionalni – uz vašu privolu)</h4>
    <p>Ovi kolačići nam pomažu razumjeti kako posjetitelji koriste našu web stranicu prikupljanjem anonimnih podataka. Informacije koje prikupljamo koristimo isključivo za poboljšanje korisničkog iskustva i funkcionalnosti stranice. Svi podaci su anonimizirani.</p>
    <ul>
    <li><strong>bl_analytics</strong> – lokalna pohrana anonimnih podataka o posjetima i interakcijama (trajanje: 26 mjeseci)</li>
    </ul>
    <p><em>Napomena:</em> U trenutnoj verziji stranice, analitički podaci pohranjuju se isključivo u lokalnoj pohrani vašeg preglednika i ne šalju se trećim stranama.</p>
    
    <h4>2.3. Funkcionalni kolačići (opcionalni – uz vašu privolu)</h4>
    <p>Ovi kolačići omogućuju dodatne funkcije i personalizaciju, poput pamćenja vaših preferencija (npr. odabranog jezika ili postavki chat widgeta).</p>
    <ul>
    <li><strong>bl_chat_open</strong> – pamti je li chat widget bio otvoren (trajanje: sesija)</li>
    <li><strong>bl_preferences</strong> – pamti korisničke preference prikaza (trajanje: 1 godina)</li>
    </ul>
    
    <h3>3. Upravljanje kolačićima</h3>
    <p>Prilikom prvog posjeta naše stranice, prikazuje vam se banner za privolu kolačića. Možete odabrati jednu od sljedećih opcija:</p>
    <ul>
    <li><strong>Prihvati sve</strong> – omogućuje sve kategorije kolačića (nužne, analitičke i funkcionalne)</li>
    <li><strong>Odbij neobavezne</strong> – omogućuje samo nužne kolačiće neophodne za rad stranice</li>
    </ul>
    <p>U svakom trenutku možete promijeniti svoje postavke klikom na gumb <strong>"Obriši kolačiće i analitiku"</strong> u podnožju stranice, čime se brišu svi spremljeni podaci i ponovno prikazuje banner za privolu.</p>
    
    <h3>4. Kako onemogućiti kolačiće u pregledniku</h3>
    <p>Većinu web preglednika možete postaviti da blokira kolačiće ili vas upozori kada se kolačići šalju. Međutim, imajte na umu da onemogućavanje kolačića može utjecati na funkcionalnost stranice.</p>
    <p>Upute za upravljanje kolačićima u najčešćim preglednicima:</p>
    <ul>
    <li><strong>Google Chrome:</strong> Postavke → Privatnost i sigurnost → Kolačići i ostali podaci web-lokacija</li>
    <li><strong>Mozilla Firefox:</strong> Postavke → Privatnost i sigurnost → Kolačići i podaci web-lokacija</li>
    <li><strong>Microsoft Edge:</strong> Postavke → Kolačići i dozvole web-lokacija</li>
    <li><strong>Safari:</strong> Postavke → Privatnost → Kolačići i podaci web-lokacija</li>
    </ul>
    
    <h3>5. Treći kolačići</h3>
    <p>Trenutno naša web stranica <strong>ne koristi kolačiće trećih strana</strong> (npr. Google Analytics, Facebook Pixel, itd.). Svi kolačići koje koristimo su interni i služe isključivo za osnovnu funkcionalnost i unapređenje naše stranice.</p>
    <p><em>Napomena:</em> Google Maps embed u podnožju stranice može postaviti vlastite kolačiće. Za više informacija, posjetite <a href="https://policies.google.com/privacy" target="_blank">Googleovu politiku privatnosti</a>.</p>
    
    <h3>6. Izmjene politike kolačića</h3>
    <p>Zadržavamo pravo izmjene ove Politike kolačića. Sve izmjene bit će objavljene na ovoj stranici s ažuriranim datumom. Preporučujemo povremenu provjeru ove stranice.</p>
    
    <h3>7. Kontakt</h3>
    <p>Ako imate bilo kakvih pitanja o našoj Politici kolačića, slobodno nas kontaktirajte:</p>
    <p><strong>BUDGET LINE j.d.o.o.</strong><br>
    E-mail: barbaragrabovac@gmail.com<br>
    Telefon: +385 99 797 2273</p>`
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


/* ═══════════════════════════════════════════════════════════════
   14.  DISCREET ADMIN ACCESS
   ═══════════════════════════════════════════════════════════════ */

/* 
   ADMIN PRISTUP — Diskretan pristup administratorskom panelu
   
   Način pristupa: Dvostruki klik (double-click) na logo BUDGET LINE 
   u podnožju stranice (footer-brand sekcija).
   
   Zašto ovako?
   - Administrator ne treba vidljivu poveznicu na javnoj stranici
   - Dvostruki klik na logo je intuitivan, ali diskretan način
   - Izbjegava se indeksiranje admin URL-a od strane tražilica
   - Dodatna sigurnost kroz "security through obscurity"
   
   ALTERNATIVNE METODE (za produkciju):
   
   1. TAJNI URL PARAMETAR:
      Pristup putem: https://budgetline.hr/?admin=secret_key
      - Prednost: Jednostavno, može se bookmarkirati
      - Nedostatak: URL ostaje u povijesti preglednika
   
   2. KOMBINACIJA TIPKI (KEYBOARD SHORTCUT):
      Pristup putem: Ctrl + Shift + A (ili prilagođena kombinacija)
      - Prednost: Vrlo diskretno, nema tragova u URL-u
      - Nedostatak: Teže zapamtiti, može se sudariti s drugim prečacima
   
   3. LOKALNA DATOTEKA / COOKIE:
      Postavljanje posebnog cookie-a ili localStorage ključa
      - Prednost: Potpuno skriveno
      - Nedostatak: Složenije za postavljanje
   
   4. ODJELJENA PODDomena (preporučeno za produkciju):
      admin.budgetline.hr — zaštićena lozinkom i/ili 2FA
      - Prednost: Najveća sigurnost, odvojen sustav
      - Nedostatak: Zahtijeva dodatnu konfiguraciju servera
   
   TRENUTNA IMPLEMENTACIJA: Dvostruki klik na footer logo → /admin
*/

const footerBrand = document.querySelector('.footer-brand');
let adminClickCount = 0;
let adminClickTimer = null;

footerBrand?.addEventListener('click', () => {
    adminClickCount++;

    if (adminClickCount === 1) {
        // Pokreni timer — ako nema drugog klika u roku 500ms, resetiraj
        adminClickTimer = setTimeout(() => {
            adminClickCount = 0;
        }, 500);
    } else if (adminClickCount === 2) {
        // Dvostruki klik detektiran — preusmjeri na admin.html
        clearTimeout(adminClickTimer);
        adminClickCount = 0;
        window.location.href = 'admin.html';
    }
});

