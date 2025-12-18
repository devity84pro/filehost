# Frontend Entry Point - Step by Step Guide

## 🚀 Complete Flow from Server Start to UI Render

---

## **STEP 1: Server Initialization** 
📁 `server.js` (Line 29-30)

```javascript
const nextApp = next({ dev });
const handle = nextApp.getRequestHandler();
```

- **What happens**: Node.js starts the Express server
- **Next.js App**: Initializes Next.js application instance
- **Request Handler**: Creates handler for all Next.js routes
- **Entry Command**: `npm run dev` → executes `node server.js`

---

## **STEP 2: Next.js Preparation**
📁 `server.js` (Line 222)

```javascript
nextApp.prepare().then(async () => {
  // Server setup continues...
});
```

- **What happens**: Next.js compiles and prepares the application
- **Builds**: React components, pages, and routes
- **Waits for**: All async initialization to complete

---

## **STEP 3: Express Server Starts**
📁 `server.js` (Line 223, 842)

```javascript
const app = express();
// ... API routes ...
app.listen(PORT, () => console.log(`Voltzy Server running on port ${PORT}`));
```

- **What happens**: Express server starts listening on port 3000
- **API Routes**: Custom Express routes for `/api/*` endpoints
- **Fallback**: Line 809 - `app.all('*', (req, res) => handle(req, res))` catches all other routes

---

## **STEP 4: Route Matching**
📁 `server.js` (Line 809)

```javascript
app.all('*', (req, res) => handle(req, res));
```

- **What happens**: All non-API routes are passed to Next.js
- **Examples**: 
  - `/` → Next.js handles → `app/page.tsx`
  - `/login` → Next.js handles → `app/login/page.tsx`
  - `/d/[id]` → Next.js handles → `app/d/[id]/page.tsx`

---

## **STEP 5: Root Layout Renders**
📁 `app/layout.tsx` (Line 27-42)

```typescript
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${interFont.variable} ${monoFont.variable} font-sans ...`}>
        <div className="flex-grow">
          {children}  {/* ← Page content renders here */}
        </div>
        <Footer />
      </body>
    </html>
  )
}
```

- **What happens**: 
  - Loads global CSS (`globals.css`)
  - Configures fonts (Inter + SF Pro system fonts)
  - Wraps all pages with consistent layout
  - Adds Footer component to every page

---

## **STEP 6: Page Component Selection**

### **Route: `/` (Home Page)**
📁 `app/page.tsx` (Line 11-55)

```typescript
export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  // Checks localStorage for user session
  // If no user → redirects to /login
  // If user exists → renders Dashboard
}
```

**Flow:**
1. Checks `localStorage` for `voltzy_user`
2. **If logged in**: Renders `<Dashboard>` component
3. **If not logged in**: Redirects to `/login`

---

### **Route: `/login` (Login Page)**
📁 `app/login/page.tsx` (Line 10-28)

```typescript
export default function LoginPage() {
  // Checks if already logged in
  // If logged in → redirects to /
  // If not → renders Login component
}
```

**Flow:**
1. Checks if user already logged in
2. **If logged in**: Redirects to `/`
3. **If not**: Renders `<Login>` component

---

## **STEP 7: Component Rendering**

### **Dashboard Component** (When logged in)
📁 `components/Dashboard.tsx`

- **Renders**: File upload interface, file list, analytics
- **Uses**: `Header` component for navigation
- **State**: Manages files, uploads, admin data

### **Login Component** (When not logged in)
📁 `components/Login.tsx`

- **Renders**: Email input, authenticate button
- **Handles**: User authentication via `/api/auth/login`
- **On Success**: Saves user to localStorage, redirects to `/`

---

## **STEP 8: Client-Side Navigation**
📁 `app/page.tsx` (Line 25, 33)

```typescript
const router = useRouter();
router.push('/login');  // Client-side navigation
```

- **What happens**: Uses Next.js `useRouter` for client-side routing
- **No page reload**: Smooth transitions between pages
- **State preserved**: React state maintained during navigation

---

## **Complete Request Flow Diagram**

```
User visits http://localhost:3000/
    ↓
Express Server (server.js) receives request
    ↓
Route doesn't match /api/* → Passes to Next.js handler
    ↓
Next.js matches route to app/page.tsx
    ↓
app/layout.tsx wraps the page
    ↓
app/page.tsx checks localStorage
    ↓
┌─────────────────┬─────────────────┐
│  User Found     │  No User        │
│  ↓              │  ↓              │
│  Dashboard      │  Redirect /login│
│  Component      │  → Login Page   │
└─────────────────┴─────────────────┘
```

---

## **Key Files Summary**

| File | Purpose | Type |
|------|---------|------|
| `server.js` | Server entry point, Express + Next.js setup | Backend |
| `app/layout.tsx` | Root layout, wraps all pages | Frontend |
| `app/page.tsx` | Home page, main dashboard | Frontend |
| `app/login/page.tsx` | Login page | Frontend |
| `components/Dashboard.tsx` | Main application UI | Frontend |
| `components/Login.tsx` | Login form component | Frontend |
| `app/globals.css` | Global styles | Styles |

---

## **Environment Variables Required**

- `MONGODB_URI` - Database connection
- `ADMIN_EMAIL` - Super admin email
- `B2_*` - Backblaze B2 storage credentials
- `PORT` - Server port (default: 3000)

---

## **Quick Start**

1. **Install dependencies**: `npm install`
2. **Configure**: Create `.env` file with required variables
3. **Start server**: `npm run dev`
4. **Access**: Open `http://localhost:3000`
5. **First visit**: Redirects to `/login` (no user session)

