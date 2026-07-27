/* ═══════════════════════════════════════════════════════════════
   BUDGET LINE  —  Main Script
   ═══════════════════════════════════════════════════════════════ */

'use strict';

/* ── 0.  DOM helpers ─────────────────────────────────────────── */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

/* ── 1.  LOADER ──────────────────────────────────────────────── */
// Loader se skriva čim je DOM spreman (ne čeka video i fontove),
// jer duže skrivanje sadržaja šteti LCP-u i indeksiranju.
function hideLoader() { $('#loader')?.classList.add('hide'); }

// Klasu 'loader-seen' postavlja inline skripta u <head> pri drugom i svakom
// sljedećem učitavanju u istoj sesiji — tada je loader već skriven CSS-om.
if (!document.documentElement.classList.contains('loader-seen')) {
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(hideLoader, 400));
    } else {
        setTimeout(hideLoader, 400);
    }

    // Sigurnosna mreža — makni loader najkasnije nakon 2.5 sekunde
    setTimeout(hideLoader, 2500);
}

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
        const targetId = this.getAttribute('href');

        // "#" i "#nesto-cega-nema" preskačemo — inače querySelector('#') baca grešku
        if (!targetId || targetId === '#' || targetId.length < 2) return;

        let targetEl = null;
        try { targetEl = document.querySelector(targetId); } catch { targetEl = null; }
        if (!targetEl) return;

        e.preventDefault();
        {
            const headerOffset = 80;
            const elementPosition = targetEl.getBoundingClientRect().top;
            const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
            window.scrollTo({
                top: offsetPosition,
                behavior: 'smooth'
            });
            // Zatvori mobilni izbornik ako je otvoren
            closeMobileMenu();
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

function clearCookieData() {
    try {
        localStorage.removeItem(CONSENT_KEY);
        sessionStorage.removeItem('bl_loader_seen');
    } catch { }
    if (cookieBanner) {
        cookieBanner.style.display = 'flex';
    }
    alert('Lokalno spremljeni podaci su obrisani.');
}

// Prikaži banner ako korisnik još nije dao privolu
if (cookieBanner && !cookiesAccepted()) {
    cookieBanner.style.display = 'flex';
}

document.getElementById('acceptCookies')?.addEventListener('click', acceptCookies);
document.getElementById('clearCookies')?.addEventListener('click', clearCookieData);
/* ═══════════════════════════════════════════════════════════════
   7.  ANALITIKA
   Lokalna analitika (localStorage 'bl_analytics') je uklonjena.
   Promet se prati preko Cloudflare Web Analytics — bez kolačića,
   bez osobnih podataka i bez potrebe za privolom.
   ═══════════════════════════════════════════════════════════════ */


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
   9.  STATUS BROJA TELEFONA
   (raniji OTP "demo" uklonjen — elementi #sendCode, #otpBox, #otpInput
    i #otpDisplay ne postoje u HTML-u, pa je kod bio mrtav)
   ═══════════════════════════════════════════════════════════════ */

const phoneStatus = document.getElementById('phoneStatus');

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
        message: formData.get('message')?.trim() || '',
        _gotcha: formData.get('_gotcha') || ''
    };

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
        const response = await fetch('/api/kontakt', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        const result = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(result.error || 'Slanje upita nije uspjelo.');
        }

        const successMsg = 'Hvala! Upit je zaprimljen — potvrdu smo poslali na vaš e-mail.';
        msg.textContent = successMsg;
        msg.className = 'success';
        showToast(successMsg, 'success');

        form.reset();
        if (phoneStatus) {
            phoneStatus.textContent = 'Unesite broj u međunarodnom formatu.';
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
function updateChatLauncherVisibility() {
    if (!chatLaunch) return;

    const showAfter = Math.min(window.innerHeight * 0.55, 480);

    chatLaunch.classList.toggle(
        'is-visible',
        window.scrollY > showAfter
    );
}

updateChatLauncherVisibility();

window.addEventListener(
    'scroll',
    updateChatLauncherVisibility,
    { passive: true }
);

function addMsg(cls, text) {
    if (!chatBody) return;
    const div = document.createElement('div');
    div.className = cls;
    div.textContent = text;          // textContent = nema ubacivanja HTML-a
    chatBody.appendChild(div);
    chatBody.scrollTop = chatBody.scrollHeight;
}

function addBot(text) { addMsg('bot-msg', text); }
function addUser(text) { addMsg('user-msg', text); }

qa.forEach(([q, a]) => {
    const btn = document.createElement('button');
    btn.textContent = q;
    btn.addEventListener('click', () => {
        addUser(q);
        setTimeout(() => {
            addBot(a);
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
    <p><strong>Verzija 2.0</strong> &middot; <strong>Zadnja izmjena:</strong> 27. srpnja 2026.</p>

    <h3>1. Uvod</h3>
    <p>BUDGET LINE j.d.o.o. (u daljnjem tekstu: „mi", „naša tvrtka" ili „BUDGET LINE") poštuje vašu privatnost i posvećena je zaštiti vaših osobnih podataka. Ova Politika privatnosti objašnjava kako prikupljamo, koristimo, čuvamo i štitimo vaše osobne podatke prilikom korištenja naše web stranice i prilikom uspostavljanja poslovnog kontakta.</p>
    <p><strong>Opseg ove politike:</strong> ovaj dokument odnosi se na obradu u kojoj nastupamo kao <em>voditelj obrade</em> — dakle na posjetitelje web stranice i osobe koje nam šalju upite. Kada u okviru računovodstvenih usluga obrađujemo osobne podatke zaposlenika i poslovnih partnera naših klijenata, nastupamo kao <em>izvršitelj obrade</em>, a ta je obrada uređena zasebnim ugovorom s klijentom u skladu s člankom 28. Opće uredbe o zaštiti podataka.</p>

    <h3>2. Voditelj obrade</h3>
    <p><strong>Naziv:</strong> BUDGET LINE j.d.o.o.<br>
    <strong>OIB:</strong> 45239243925<br>
    <strong>MBS:</strong> 060470291<br>
    <strong>Adresa:</strong> Ulica Kralja Zvonimira 38, 21260 Imotski, Hrvatska<br>
    <strong>E-mail:</strong> info@budget-line.com<br>
    <strong>Telefon:</strong> +385 99 797 2273</p>
    <p>Nismo obvezni imenovati službenika za zaštitu podataka u smislu članka 37. Opće uredbe. Za sva pitanja u vezi obrade vaših osobnih podataka obratite se na gore navedene kontakte.</p>

    <h3>3. Koje podatke prikupljamo</h3>
    <p>Prikupljamo isključivo podatke koje nam sami dostavite putem obrasca za upit, e-maila ili telefonskog poziva:</p>
    <ul>
    <li><strong>Identifikacijski podaci:</strong> ime i prezime, naziv tvrtke ili obrta</li>
    <li><strong>Kontakt podaci:</strong> e-mail adresa, broj telefona</li>
    <li><strong>Podaci o usluzi:</strong> vrsta tražene usluge i sadržaj vaše poruke</li>
    </ul>
    <p><strong>Što ne prikupljamo:</strong> naša web stranica ne koristi alate za praćenje posjetitelja, ne izrađuje profile korisnika i ne pohranjuje vašu IP adresu, podatke o pregledniku ni povijest posjeta. Tehničke podatke potrebne za isporuku stranice i dostavu e-pošte obrađuju pružatelji usluga navedeni u točki 7., u okviru svojih redovnih sigurnosnih evidencija.</p>
    <p><strong>Je li davanje podataka obvezno:</strong> davanje podataka nije zakonska ni ugovorna obveza i sami odlučujete hoćete li nam ih dostaviti. Bez imena, e-mail adrese i opisa potrebe nismo u mogućnosti obraditi vaš upit niti vam pripremiti ponudu.</p>

    <h3>4. Pravna osnova za obradu</h3>
    <ul>
    <li><strong>Poduzimanje radnji na zahtjev ispitanika prije sklapanja ugovora te izvršenje ugovora</strong> (članak 6. stavak 1. točka b) — obrada vašeg upita, priprema ponude, komunikacija tijekom suradnje i pružanje ugovorenih usluga. Na istoj osnovi šaljemo vam automatsku potvrdu o zaprimljenom upitu.</li>
    <li><strong>Poštovanje pravnih obveza</strong> (članak 6. stavak 1. točka c) — čuvanje knjigovodstvene i porezne dokumentacije te postupanje prema zahtjevima nadležnih tijela.</li>
    <li><strong>Legitimni interes</strong> (članak 6. stavak 1. točka f) — zaštita web stranice od zloupotrebe i neželjenih automatiziranih poruka te utvrđivanje, ostvarivanje ili obrana pravnih zahtjeva. Procijenili smo da ovi interesi ne nadilaze vaša prava i slobode jer se radi o minimalnom opsegu podataka koje ste nam sami dostavili.</li>
    </ul>
    <p>Ne obrađujemo vaše podatke u marketinške svrhe i ne šaljemo promotivne poruke.</p>

    <h3>5. Svrhe obrade</h3>
    <ul>
    <li>Odgovaranje na vaše upite i priprema prilagođene ponude</li>
    <li>Slanje automatske potvrde o zaprimljenom upitu na vašu e-mail adresu</li>
    <li>Pružanje ugovorenih računovodstvenih i knjigovodstvenih usluga</li>
    <li>Komunikacija vezana uz poslovnu suradnju i praćenje rokova</li>
    <li>Postupanje po zakonskim obvezama i pravna zaštita</li>
    </ul>

    <h3>6. Rokovi čuvanja</h3>
    <ul>
    <li><strong>Upiti koji ne rezultiraju suradnjom:</strong> do 12 mjeseci od zadnje komunikacije, nakon čega se brišu</li>
    <li><strong>Podaci klijenata i knjigovodstvena dokumentacija:</strong> tijekom trajanja suradnje i nakon njezina prestanka u rokovima propisanim Zakonom o računovodstvu i poreznim propisima Republike Hrvatske</li>
    <li><strong>Poslovna korespondencija:</strong> do 5 godina od prestanka suradnje, radi mogućih pravnih zahtjeva</li>
    <li><strong>Evidencije pružatelja usluga:</strong> prema rokovima čuvanja svakog pojedinog pružatelja navedenog u točki 7.</li>
    </ul>
    <p>Nakon isteka roka podaci se brišu ili anonimiziraju, osim ako nas propis obvezuje na dulje čuvanje.</p>

    <h3>7. Izvršitelji obrade i primatelji podataka</h3>
    <p>Vaše osobne podatke <strong>ne prodajemo, ne iznajmljujemo i ne dijelimo</strong> s trećim stranama u komercijalne svrhe. Podatke obrađuju sljedeći pružatelji usluga, s kojima imamo sklopljene ugovore o obradi podataka:</p>
    <ul>
    <li><strong>Cloudflare, Inc.</strong> (SAD) — hosting i isporuka web stranice te obrada zahtjeva poslanih putem obrasca</li>
    <li><strong>Resend (SAD)</strong> — dostava e-pošte, odnosno obavijesti o vašem upitu i potvrde koju primate na svoju adresu</li>
    <li><strong>Pružatelj usluge poslovne e-pošte</strong> — pohrana i obrada primljene poslovne korespondencije</li>
    <li><strong>Google Ireland Ltd.</strong> — isključivo u dijelu ugrađene Google Maps karte i fontova na web stranici; ovim putem ne prosljeđujemo podatke iz obrasca</li>
    </ul>
    <p>Podaci se dodatno mogu dostaviti državnim tijelima kada smo na to zakonski obvezani (primjerice Poreznoj upravi ili FINA-i) te odvjetnicima i revizorima u okviru pravne zaštite i zakonskih obveza.</p>

    <h3>8. Prijenos podataka izvan Europskog gospodarskog prostora</h3>
    <p>Pojedini pružatelji usluga navedeni u točki 7. imaju sjedište u Sjedinjenim Američkim Državama, što znači da se vaši podaci mogu obrađivati izvan Europskog gospodarskog prostora.</p>
    <p>Takvi prijenosi provode se uz odgovarajuće zaštitne mjere iz poglavlja V. Opće uredbe, odnosno na temelju <strong>standardnih ugovornih klauzula</strong> koje je odobrila Europska komisija i, gdje je primjenjivo, na temelju sudjelovanja pružatelja usluge u <strong>Okviru EU-a i SAD-a za privatnost podataka</strong> (EU–US Data Privacy Framework).</p>
    <p>Primjerak zaštitnih mjera možete zatražiti na info@budget-line.com.</p>

    <h3>9. Sigurnost podataka</h3>
    <p>Primjenjujemo tehničke i organizacijske mjere primjerene riziku obrade:</p>
    <ul>
    <li>Šifriranje prijenosa podataka (HTTPS / TLS) na cijeloj web stranici</li>
    <li>Dvofaktorska autentifikacija na poslovnim korisničkim računima</li>
    <li>Pristup podacima ograničen na ovlaštene osobe obvezane na povjerljivost</li>
    <li>Redovito ažuriranje sustava i provjera pružatelja usluga</li>
    <li>Sigurnosne kopije podataka</li>
    </ul>
    <p>U slučaju povrede osobnih podataka koja može prouzročiti visok rizik za vaša prava, obavijestit ćemo vas bez nepotrebnog odgađanja te o povredi izvijestiti Agenciju za zaštitu osobnih podataka u roku od 72 sata.</p>

    <h3>10. Vaša prava</h3>
    <p>U skladu s Općom uredbom o zaštiti podataka imate sljedeća prava:</p>
    <ul>
    <li><strong>Pravo na pristup</strong> — saznati obrađujemo li vaše podatke i dobiti njihov primjerak</li>
    <li><strong>Pravo na ispravak</strong> — zatražiti ispravak netočnih ili dopunu nepotpunih podataka</li>
    <li><strong>Pravo na brisanje</strong> („pravo na zaborav") — zatražiti brisanje podataka u okolnostima iz članka 17.</li>
    <li><strong>Pravo na ograničenje obrade</strong> — zatražiti privremeni prekid obrade</li>
    <li><strong>Pravo na prigovor</strong> — prigovoriti obradi koja se temelji na legitimnom interesu</li>
    <li><strong>Pravo na prenosivost</strong> — dobiti podatke u strukturiranom, uobičajeno upotrebljavanom i strojno čitljivom obliku</li>
    <li><strong>Pravo na povlačenje privole</strong> — kada se obrada temelji na privoli, možete je povući u svakom trenutku, bez utjecaja na zakonitost obrade prije povlačenja</li>
    </ul>
    <p>Zahtjev pošaljite na <strong>info@budget-line.com</strong>. Odgovorit ćemo bez nepotrebnog odgađanja, a najkasnije u roku od <strong>mjesec dana</strong> od zaprimanja zahtjeva. Taj se rok može produljiti za dodatna dva mjeseca ako je zahtjev složen ili ih je više, o čemu ćemo vas obavijestiti unutar prvog mjeseca. Ostvarivanje prava je besplatno.</p>

    <h3>11. Kolačići i lokalna pohrana</h3>
    <p>Informacije o kolačićima i sličnim tehnologijama nalaze se u <a href="#" data-modal="cookies">Politici kolačića</a>.</p>

    <h3>12. Automatizirano odlučivanje i profiliranje</h3>
    <p>Ne provodimo automatizirano donošenje odluka koje bi proizvodilo pravne učinke za vas ni na sličan način na vas znatno utjecalo, niti provodimo profiliranje u smislu članka 22. Opće uredbe.</p>

    <h3>13. Izmjene politike privatnosti</h3>
    <p>Zadržavamo pravo izmjene ove Politike privatnosti. Sve izmjene objavljujemo na ovoj stranici uz oznaku verzije i datuma zadnje izmjene. Preporučujemo povremenu provjeru.</p>

    <h3>14. Pravo na pritužbu</h3>
    <p>Ako smatrate da su vaša prava povrijeđena, imate pravo podnijeti pritužbu nadzornom tijelu:</p>
    <p><strong>Agencija za zaštitu osobnih podataka</strong><br>
    Selska cesta 136, 10 000 Zagreb<br>
    Telefon: +385 1 4609 000<br>
    E-mail: azop@azop.hr<br>
    Web: azop.hr</p>`,

    cookies: `<h2>Politika kolačića</h2>
    <p><strong>Verzija 2.0</strong> &middot; <strong>Zadnja izmjena:</strong> 27. srpnja 2026.</p>

    <h3>1. Uvod</h3>
    <p>Kolačići su male tekstualne datoteke koje web stranica pohranjuje na vaš uređaj i koje se pri svakom posjetu šalju natrag na poslužitelj. Uz kolačiće postoji i <strong>lokalna pohrana preglednika</strong> (localStorage i sessionStorage) — podaci ostaju isključivo na vašem uređaju i nikada se ne šalju na naš poslužitelj.</p>
    <p><strong>Ova web stranica ne postavlja vlastite kolačiće.</strong> Koristi samo lokalnu pohranu, i to u minimalnom opsegu opisanom niže.</p>

    <h3>2. Što pohranjujemo na vašem uređaju</h3>
    <p>Sve navedene stavke nužne su za osnovno funkcioniranje stranice i ne koriste se za praćenje, analitiku ni oglašavanje:</p>
    <ul>
    <li><strong>bl_cookie_consent</strong> — pamti da ste pročitali obavijest o privatnosti, kako se ne bi prikazivala pri svakom posjetu</li>
    <li><strong>bl_loader_seen</strong> — pamti da je uvodna animacija već prikazana, kako se ne bi ponavljala pri svakom učitavanju stranice (briše se zatvaranjem preglednika)</li>
    </ul>
    <p>Ove podatke možete u svakom trenutku obrisati gumbom <strong>„Obriši kolačiće i analitiku"</strong> u podnožju stranice ili brisanjem podataka preglednika.</p>

    <h3>3. Sadržaji trećih strana</h3>
    <p>Ne koristimo alate za praćenje kao što su Google Analytics, Facebook Pixel ili oglasne mreže. Stranica sadrži sljedeće ugrađene sadržaje koji mogu postavljati vlastite kolačiće ili bilježiti tehničke podatke:</p>
    <ul>
    <li><strong>Google Maps</strong> — ugrađena karta lokacije ureda u podnožju stranice</li>
    <li><strong>Google Fonts</strong> — učitavanje fonta Manrope</li>
    </ul>
    <p>Na te kolačiće nemamo utjecaja. Više informacija: <a href="https://policies.google.com/privacy" target="_blank" rel="noopener">Googleova politika privatnosti</a>.</p>
    <p>Ako želite izbjeći učitavanje Googleovih sadržaja, možete koristiti dodatke za blokiranje sadržaja trećih strana ili postavke preglednika opisane u točki 4.</p>

    <h3>4. Upravljanje kolačićima u pregledniku</h3>
    <p>Većinu preglednika možete postaviti tako da blokiraju kolačiće ili vas upozore prije njihova postavljanja. Onemogućavanje može utjecati na funkcionalnost stranica koje posjećujete.</p>
    <ul>
    <li><strong>Google Chrome:</strong> Postavke &rarr; Privatnost i sigurnost &rarr; Kolačići i ostali podaci web-lokacija</li>
    <li><strong>Mozilla Firefox:</strong> Postavke &rarr; Privatnost i sigurnost &rarr; Kolačići i podaci web-lokacija</li>
    <li><strong>Microsoft Edge:</strong> Postavke &rarr; Kolačići i dozvole web-lokacija</li>
    <li><strong>Safari:</strong> Postavke &rarr; Privatnost &rarr; Kolačići i podaci web-lokacija</li>
    </ul>

    <h3>5. Izmjene</h3>
    <p>Zadržavamo pravo izmjene ove Politike kolačića uz oznaku verzije i datuma. Preporučujemo povremenu provjeru.</p>

    <h3>6. Kontakt</h3>
    <p><strong>BUDGET LINE j.d.o.o.</strong><br>
    Ulica Kralja Zvonimira 38, 21260 Imotski<br>
    E-mail: info@budget-line.com<br>
    Telefon: +385 99 797 2273</p>`
};

// Delegirano — hvata i poveznice koje se ubace u sam modal
// (npr. "Politika kolačića" unutar teksta politike privatnosti,
//  koja prije nije imala nikakav handler i nije radila).
document.addEventListener('click', e => {
    const trigger = e.target.closest('[data-modal]');
    if (!trigger) return;
    e.preventDefault();
    if (modalContent) modalContent.innerHTML = legalTexts[trigger.dataset.modal] || '';
    modal?.classList.add('open');
    if (modal) modal.setAttribute('aria-hidden', 'false');
});

function closeModal() {
    modal?.classList.remove('open');
    modal?.setAttribute('aria-hidden', 'true');
}

modalClose?.addEventListener('click', closeModal);

modal?.addEventListener('click', e => {
    if (e.target === modal) closeModal();
});

document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && modal?.classList.contains('open')) closeModal();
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
   ADMIN PRISTUP — dvostruki klik na logo u podnožju vodi na admin.html.

   VAŽNO — ovo NIJE sigurnosna zaštita:
   - admin.html je javno dostupan svakome tko pogodi ili sazna URL
   - "security through obscurity" ne štiti podatke
   - jedina stvarna zaštita je autentifikacija na razini servera

   PREPORUKA ZA PRODUKCIJU:
   Cloudflare Zero Trust → Access → Application za /admin.html
   (prijava e-mailom, bez ikakvih izmjena u kodu stranice).

   SEO: admin.html je označen s noindex, nofollow, noarchive u <head>
   i dodatno kroz X-Robots-Tag u datoteci _headers. Nije u sitemap.xml.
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

