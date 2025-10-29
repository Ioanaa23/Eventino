# EventApp2 - Aplicație de Management Evenimente 🎫

Aplicație full-stack pentru gestionarea evenimentelor, rezervări bilete și sistem de plăți online.

## 📋 Tehnologii folosite

### Backend
- **Node.js** + **Express.js** + **TypeScript**
- **PostgreSQL** (bază de date)
- **Redis** (caching - opțional)
- **Prisma ORM** (database management)
- **JWT** (autentificare)
- **Stripe** (plăți online)

### Frontend
- **Angular 17**
- **Angular Material**
- **Tailwind CSS**
- **RxJS**

---

## 🚀 Setup local - Pași de instalare

### Prerequisite

Înainte de a începe, asigură-te că ai instalate:

1. **Node.js** (v18 sau mai nou) - [Download](https://nodejs.org/)
2. **npm** (vine cu Node.js)
3. **Docker Desktop** - [Download](https://www.docker.com/products/docker-desktop/)
4. **Git** - [Download](https://git-scm.com/)

### 📥 Pasul 1: Clonare repository

```bash
git clone https://github.com/Ioanaa23/Eventino
cd Eventino
```

---

## 🔧 Setup Backend

### 1. Navighează în directorul backend

```bash
cd events-backend
```

### 2. Instalează dependințele

```bash
npm install
```

### 3. Pornește baza de date PostgreSQL și Redis

**Pentru Windows:**
```bash
start-postgres.bat
```

**Pentru Linux/Mac:**
```bash
docker-compose -f docker-compose.dev.yml up -d postgres redis
```

Acest lucru va porni:
- PostgreSQL pe port **5432**
- Redis pe port **6379**

### 4. Creează fișierul de configurare `.env`

**Pentru Windows:**
```bash
create-env.bat
```

**Pentru Linux/Mac:**

Creează manual fișierul `.env` în directorul `events-backend` cu următorul conținut:

```env
# Server Configuration
NODE_ENV=development
PORT=3000

# Database Configuration
DATABASE_URL="postgresql://events_user:events_password@localhost:5432/events_db?schema=public"

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=7d

# Redis Configuration (optional)
REDIS_HOST=localhost
REDIS_PORT=6379

# Stripe Configuration (opțional - pentru plăți)
STRIPE_SECRET_KEY=your-stripe-secret-key
STRIPE_PUBLISHABLE_KEY=your-stripe-publishable-key
STRIPE_WEBHOOK_SECRET=your-stripe-webhook-secret

# Upload Configuration
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=5242880

# Rate Limiting
RATE_LIMIT_WINDOW=15
RATE_LIMIT_MAX_REQUESTS=100
```

### 5. Generează Prisma Client și rulează migrațiile

```bash
npx prisma generate
npx prisma migrate dev
```

### 6. (Opțional) Populează baza de date cu date de test

```bash
npm run prisma:seed
```

### 7. Pornește backend-ul

**Pentru Windows:**
```bash
start-dev.bat
```

**Pentru Linux/Mac:**
```bash
npm run dev
```

✅ Backend-ul va rula pe **http://localhost:3000**

---

## 🎨 Setup Frontend

### 1. Deschide un nou terminal și navighează în directorul frontend

```bash
cd events-angular
```

### 2. Instalează dependințele

```bash
npm install
```

### 3. (Opțional) Configurează API URL

Dacă backend-ul rulează pe un alt port sau host, editează fișierul:
`src/environments/environment.ts`

```typescript
export const environment = {
  production: false,
  apiUrl: 'http://localhost:3000/api'
};
```

### 4. Pornește frontend-ul

```bash
npm start
```

sau

```bash
ng serve
```

✅ Frontend-ul va rula pe **http://localhost:4200**

---

## 🎯 Verificare instalare

1. **Backend API**: Accesează http://localhost:3000/api/health
2. **Frontend**: Accesează http://localhost:4200
3. **Prisma Studio** (opțional - pentru vizualizare bază de date):
   ```bash
   cd events-backend
   npm run prisma:studio
   ```
   Se va deschide pe http://localhost:5555

---

## 📦 Comenzi utile

### Backend

| Comandă | Descriere |
|---------|-----------|
| `npm run dev` | Pornește backend-ul în modul development |
| `npm run build` | Compilează TypeScript în JavaScript |
| `npm start` | Pornește backend-ul în modul production |
| `npm test` | Rulează testele |
| `npm run prisma:studio` | Deschide Prisma Studio (UI pentru baza de date) |
| `npm run prisma:migrate` | Creează o nouă migrație |
| `npm run prisma:seed` | Populează baza de date cu date de test |

### Frontend

| Comandă | Descriere |
|---------|-----------|
| `npm start` sau `ng serve` | Pornește frontend-ul |
| `ng build` | Build pentru production |
| `ng test` | Rulează testele |
| `ng generate component nume` | Generează un nou component |

### Docker

| Comandă | Descriere |
|---------|-----------|
| `start-postgres.bat` (Windows) | Pornește PostgreSQL și Redis |
| `stop-postgres.bat` (Windows) | Oprește PostgreSQL și Redis |
| `docker-compose -f docker-compose.dev.yml up -d` | Pornește toate serviciile |
| `docker-compose -f docker-compose.dev.yml down` | Oprește toate serviciile |
| `docker-compose logs postgres` | Vezi logurile PostgreSQL |

---

## 🐛 Troubleshooting

### Backend nu pornește

1. **Verifică dacă PostgreSQL este pornit:**
   ```bash
   docker ps
   ```
   Ar trebui să vezi `events-postgres-dev`

2. **Verifică fișierul `.env`:**
   Asigură-te că există și conține configurația corectă

3. **Regenerează Prisma Client:**
   ```bash
   npx prisma generate
   ```

### Erori de migrație Prisma

```bash
npx prisma migrate reset
npx prisma migrate dev
```

⚠️ **Atenție:** Acest lucru va șterge toate datele din baza de date!

### Frontend nu se conectează la backend

1. Verifică dacă backend-ul rulează pe http://localhost:3000
2. Verifică configurația CORS în backend (`src/middleware/cors.ts`)
3. Verifică console-ul browser-ului pentru erori

### Port-ul este deja ocupat

**Backend (port 3000):**
```bash
# Windows
netstat -ano | findstr :3000

# Linux/Mac
lsof -i :3000
```

**Frontend (port 4200):**
Rulează Angular pe un alt port:
```bash
ng serve --port 4300
```

---

## 🔑 Credențiale de test (după seed)

După rularea `npm run prisma:seed`, vei avea următorii utilizatori:

- **User**: `user@example.com` / `password123`
- **Admin**: `admin@example.com` / `password123`

---

## 📱 Funcționalități principale

- ✅ Autentificare și autorizare (JWT)
- ✅ Gestionare evenimente
- ✅ Sistem de rezervări bilete
- ✅ Hartă locuri pentru evenimente (seat map)
- ✅ Plăți online cu Stripe
- ✅ Sistem de puncte de loialitate
- ✅ Wishlist pentru evenimente
- ✅ Caching cu Redis
- ✅ Rate limiting
- ✅ Upload imagini

---

## 📞 Contact

Pentru întrebări sau probleme, deschide un issue pe GitHub.
