# ShopSphere — Multi-Category E-Commerce Platform

ShopSphere is an international multi-category e-commerce platform built from the completed Google Stitch UI/UX export (**57 screens**: 36 customer, 21 admin).

> **Status:** Phase 1 — Workspace Initialization Complete (awaiting approval before implementing screens).

## Workspace Architecture

```text
CodeAlpha_ShopSphere/
├── frontend/                  # Next.js 16 + App Router + TypeScript + Tailwind CSS v4 + Lucide + Motion
│   ├── public/images/         # 16 canonical PNG assets copied from assets/images/
│   └── src/
│       ├── app/
│       │   ├── (storefront)/  # Public customer storefront route group
│       │   ├── (auth)/        # Customer authentication route group
│       │   ├── (account)/     # Protected customer account route group
│       │   └── (admin)/       # Isolated admin management suite route group
│       ├── components/ui/     # Reusable design-token primitives (Button, Badge, Card, Input)
│       ├── lib/               # Typed API client, env config, class utility
│       └── types/             # Shared domain TypeScript interfaces
├── backend/                   # Node.js 24 + Express 5 + TypeScript + PostgreSQL + Prisma ORM
│   ├── prisma/
│   │   └── schema.prisma      # Normalized e-commerce data model
│   └── src/
│       ├── config/            # Zod-validated environment configuration
│       ├── lib/               # Prisma singleton, bcrypt password helpers, JWT cookie helpers
│       ├── middleware/        # Authentication, RBAC role guards, error handler
│       └── routes/            # API v1 router (/api/v1/health; feature routes added in Phase 2+)
├── docs/
│   ├── shopsphere_design_system.md
│   ├── shopsphere_developer_handoff_audit.md
│   ├── SCREEN_INVENTORY.md
│   └── stitch-tailwind.config.reference.js
├── assets/
│   └── images/                # 16 deduplicated canonical PNG assets from Stitch export
├── .gitignore
├── package.json               # Root convenience scripts
└── README.md
```

## Technology Stack

- **Frontend:** Next.js `16.5.3` (App Router), React 19, TypeScript `5.9.x`, Tailwind CSS `v4`, Lucide React, Motion
- **Backend:** Node.js `>=24`, Express `5.x`, TypeScript `5.9.x`, PostgreSQL, Prisma ORM `6.19.3`
- **Auth & Security:** JWT (`jsonwebtoken`), HTTP-only cookies (`cookie-parser`), `bcrypt`, RBAC (`customer`, `store_admin`, `ops_manager`), `helmet`, `cors`, `zod`

## Environment Setup

1. Copy environment templates:
   ```powershell
   Copy-Item frontend\.env.example frontend\.env.local
   Copy-Item backend\.env.example backend\.env
   ```
2. Fill in `DATABASE_URL` and generate a strong `JWT_ACCESS_SECRET` in `backend/.env`:
   ```powershell
   node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
   ```
3. Never commit `.env` or `.env.local` files.

## Development Commands

Run from `CodeAlpha_ShopSphere/`:

| Command | Description |
| :--- | :--- |
| `npm run dev:frontend` | Start Next.js 16 dev server on `http://localhost:3000` |
| `npm run dev:backend` | Start Express API dev server with `tsx watch` on `http://localhost:5000` |
| `npm run build` | Build both frontend and backend |
| `npm run lint` | Run ESLint across both frontend and backend |
| `npm run typecheck` | Run TypeScript checks across both frontend and backend |
| `npm run prisma:validate` | Validate `backend/prisma/schema.prisma` |
| `npm run prisma:generate` | Generate Prisma Client |

Database migrations (once PostgreSQL is running and `backend/.env` is configured):

```powershell
npm --prefix backend run prisma:migrate:dev
```

## Documentation & Audit References

- [Design System](docs/shopsphere_design_system.md)
- [Developer Handoff & Final Audit](docs/shopsphere_developer_handoff_audit.md)
- [Screen & Asset Inventory](docs/SCREEN_INVENTORY.md)
- [Original Stitch Tailwind Config Reference](docs/stitch-tailwind.config.reference.js)
