import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '..');
const dataDirectory = path.join(__dirname, 'data');

// Osigurava da backend/data mapa postoji.
fs.mkdirSync(dataDirectory, { recursive: true });

const db = new Database(
    path.join(dataDirectory, 'budgt-line.db')
);

db.pragma('journal_mode = WAL');

db.exec(`
    CREATE TABLE IF NOT EXISTS leads (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        company TEXT NOT NULL,
        email TEXT NOT NULL,
        phone TEXT NOT NULL,
        service TEXT NOT NULL,
        message TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS analytics_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        event_type TEXT NOT NULL,
        metadata TEXT,
        path TEXT,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS admins (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
`);

const adminEmail = (
    process.env.ADMIN_EMAIL ||
    'barbaragrabovac@gmail.com'
).toLowerCase();

const adminPassword =
    process.env.ADMIN_PASSWORD ||
    'promijeni-ovu-lozinku';

const existingAdmin = db
    .prepare('SELECT id FROM admins WHERE email = ?')
    .get(adminEmail);

if (!existingAdmin) {
    const passwordHash = bcrypt.hashSync(adminPassword, 12);

    db.prepare(`
        INSERT INTO admins (email, password_hash)
        VALUES (?, ?)
    `).run(adminEmail, passwordHash);

    console.log('Administratorski račun je napravljen.');
}

const app = express();
const port = Number(process.env.PORT || 3000);

app.use(
    helmet({
        contentSecurityPolicy: false
    })
);

app.use(cors({
    origin: ['http://localhost:5500', 'http://127.0.0.1:5500', 'http://localhost:3000'],
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(
    express.json({
        limit: '100kb'
    })
);

app.use(
    rateLimit({
        windowMs: 15 * 60 * 1000,
        limit: 150,
        standardHeaders: true,
        legacyHeaders: false
    })
);

// Posluživanje index.html, CSS-a, JS-a, slika i videa.
app.use(express.static(root));

const clean = (value) => String(value ?? '').trim();

const emailOk = (value) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

const auth = (req, res, next) => {
    try {
        const authorization = req.headers.authorization || '';

        const token = authorization.startsWith('Bearer ')
            ? authorization.slice(7)
            : '';

        if (!token) {
            return res.status(401).json({
                error: 'Nedostaje token za prijavu.'
            });
        }

        req.admin = jwt.verify(
            token,
            process.env.JWT_SECRET ||
            'development-secret-change-me'
        );

        next();
    } catch (error) {
        return res.status(401).json({
            error: 'Neovlašten pristup.'
        });
    }
};

// Spremanje kontaktnog upita.
const formLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 10,
    message: { error: 'Previše upita. Pokušajte kasnije.' }
});

app.post('/api/leads', (req, res) => {
    console.log('Primljen kontaktni upit:', req.body);
    console.log('Name:', req.body.name);
    console.log('Company:', req.body.company);
    console.log('Email:', req.body.email);
    console.log('Phone:', req.body.phone);
    console.log('Service:', req.body.service);
    console.log('Message:', req.body.message);

    const escapeHtml = (text) => String(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

    const lead = {
        name: clean(req.body.name),
        company: clean(req.body.company),
        email: clean(req.body.email).toLowerCase(),
        phone: clean(req.body.phone),
        service: clean(req.body.service),
        message: escapeHtml(clean(req.body.message))
    } 

    if (
        !lead.name ||
        !lead.company ||
        !emailOk(lead.email) ||
        lead.phone.length < 8 ||
        !lead.service ||
        lead.message.length < 10
    ) {
        console.log('Upit nije prošao provjeru:', lead);

        return res.status(400).json({
            error: 'Provjerite unesene podatke.'
        });
    }

    const info = db.prepare(`
        INSERT INTO leads (
            name,
            company,
            email,
            phone,
            service,
            message
        )
        VALUES (
            @name,
            @company,
            @email,
            @phone,
            @service,
            @message
        )
    `).run(lead);

    console.log(
        'Upit spremljen pod ID-em:',
        info.lastInsertRowid
    );

    return res.status(201).json({
        ok: true,
        id: Number(info.lastInsertRowid)
    });
});

// Spremanje analitičkog događaja.
app.post('/api/analytics', (req, res) => {
    const type = clean(req.body.type);
    const eventPath = clean(req.body.path);
    const metadata = JSON.stringify(req.body.meta || {});

    if (!type) {
        return res.status(400).json({
            error: 'Nedostaje tip događaja.'
        });
    }

    const info = db.prepare(`
        INSERT INTO analytics_events (
            event_type,
            metadata,
            path
        )
        VALUES (?, ?, ?)
    `).run(type, metadata, eventPath);

    return res.status(201).json({
        ok: true,
        id: Number(info.lastInsertRowid)
    });
});

// Administratorska prijava.
app.post(
    '/api/admin/login',
    rateLimit({
        windowMs: 15 * 60 * 1000,
        limit: 10,
        standardHeaders: true,
        legacyHeaders: false
    }),
    async (req, res) => {
        const email = clean(req.body.email).toLowerCase();
        const password = clean(req.body.password);

        const admin = db
            .prepare('SELECT * FROM admins WHERE email = ?')
            .get(email);

        if (!admin) {
            return res.status(401).json({
                error: 'Pogrešni podaci za prijavu.'
            });
        }

        const passwordMatches = await bcrypt.compare(
            password,
            admin.password_hash
        );

        if (!passwordMatches) {
            return res.status(401).json({
                error: 'Pogrešni podaci za prijavu.'
            });
        }

        const token = jwt.sign(
            {
                sub: admin.id,
                email: admin.email
            },
            process.env.JWT_SECRET ||
            'development-secret-change-me',
            {
                expiresIn: '8h'
            }
        );

        return res.json({
            token
        });
    }
);

// Administratorski podaci.
app.get('/api/admin/dashboard', auth, (req, res) => {
    const leads = db.prepare(`
        SELECT *
        FROM leads
        ORDER BY id DESC
        LIMIT 200
    `).all();

    const events = db.prepare(`
        SELECT *
        FROM analytics_events
        ORDER BY id DESC
        LIMIT 500
    `).all();

    const leadCount = db
        .prepare('SELECT COUNT(*) AS count FROM leads')
        .get().count;

    const eventCount = db
        .prepare(`
            SELECT COUNT(*) AS count
            FROM analytics_events
        `)
        .get().count;

    return res.json({
        stats: {
            leads: leadCount,
            events: eventCount
        },
        leads,
        events
    });
});

// Nepostojeće API adrese moraju vratiti JSON grešku.
app.use('/api', (req, res) => {
    return res.status(404).json({
        error: 'API ruta nije pronađena.'
    });
});

// Početna stranica.
app.get('/', (req, res) => {
    return res.sendFile(
        path.join(root, 'index.html')
    );
});

// Fallback za ostale frontend GET adrese.
// Ispravan Express 5 wildcard.
app.get('/{*splat}', (req, res) => {
    return res.sendFile(
        path.join(root, 'index.html')
    );
});

// Centralna obrada neočekivanih grešaka.
app.use((error, req, res, next) => {
    console.error('Greška servera:', error);

    return res.status(500).json({
        error: 'Dogodila se neočekivana greška na serveru.'
    });
});

app.listen(port, () => {
    console.log(
        `BUDGT LINE radi na http://localhost:${port}`
    );
});