# BUDGT LINE web stranica

## Pokretanje
Otvorite `index.html` dvostrukim klikom ili pokrenite lokalni server:

```bash
python -m http.server 8000
```

Zatim otvorite `http://localhost:8000`.

## Uključeno
- animirani bijeli loading zaslon s logom i imenom Barbara Grabovac
- vlastiti plavi finance MP4 hero video
- responzivna navigacija i gumb „Zatraži ponudu”
- 6 usluga s interaktivnim rubom koji prati miš
- sekcije rokovi / dokumentacija / poslovni uvid, proces, FAQ i kontakt
- obrazac s validacijom, demo potvrdom telefona i matematičkom captcha provjerom
- lokalni chat asistent sa 6 pripremljenih pitanja i odgovora
- cookie privola i osnovna lokalna analitika
- `admin.html` pregled analitike i zaprimljenih demo upita
- Google karta i footer prema dostavljenom primjeru

## Admin demo
- E-mail: `barbaragrabovac@gmail.com`
- PIN: `2273`

Važno: statička HTML stranica ne može sigurno čuvati admin lozinku, slati SMS kodove ni slati obrazac e-mailom bez vanjskog servisa ili backenda. Trenutna verzija je potpuno funkcionalan front-end prototip. Za produkciju spojite:
- obrazac na vlastiti backend, Formspree, EmailJS ili sličan servis
- SMS potvrdu na Twilio, Infobip ili drugi SMS servis
- captcha na Google reCAPTCHA, hCaptcha ili Cloudflare Turnstile
- analitiku na GA4, Plausible ili Matomo uz ažuriranu politiku privatnosti
- admin prijavu na sigurnu serversku autentifikaciju

## Kratki intervju za završnu doradu
1. Je li puni pravni naziv tvrtke zaista „BUDGT LINE j.d.o.o.” i jesu li OIB/MBS iz primjera točni?
2. Želite li da glavni gumb vodi samo na obrazac ili da otvara i zasebnu stranicu za ponudu?
3. Koju uslugu želite istaknuti kao najvažniju ili najprodavaniju?
4. Želite li formalniji ili topliji ton tekstova?
5. Koji servis želite koristiti za slanje upita, SMS potvrdu i captcha zaštitu?
6. Imate li službenu politiku privatnosti i kolačića ili je treba pripremiti od nule?
