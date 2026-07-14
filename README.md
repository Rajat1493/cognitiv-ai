# Platform UI

Enterprise web application built with Next.js 15, React 19, and Carbon Design System.

## Tech Stack

- **Framework**: Next.js 15 (App Router) + React 19 + TypeScript 5.8
- **UI**: Carbon Design System (`@carbon/react`)
- **State Management**: Redux Toolkit
- **Data Fetching**: SWR + Axios (client-side), native fetch (server-side)
- **i18n**: next-intl (en/de locales)
- **Styling**: Sass + Carbon tokens
- **Testing**: Vitest + React Testing Library (unit), Playwright (E2E)
- **Linting**: ESLint 9 (airbnb-extended) + Prettier
- **Git Hooks**: Husky + lint-staged + Commitlint (conventional commits)
- **Env Validation**: @t3-oss/env-nextjs + Zod
- **Deployment**: Docker (multi-stage, standalone output)

## Getting Started

### Prerequisites

- Node.js 22+
- npm 10+

### Installation

```bash
npm install
```

### Environment Variables

Copy the example file and fill in values:

```bash
cp .env.example .env.local
```

See `.env.example` for the full list with comments. Quick reference:

| Variable                       | Scope  | Description                                          |
| ------------------------------ | ------ | ---------------------------------------------------- |
| `NEXT_PUBLIC_APP_URL`          | Client | Public-facing app URL                                |
| `NEXT_PUBLIC_ENVIRONMENT`      | Client | Display label (development/sandbox/qa/production)    |
| `NEXT_PUBLIC_PLATFORM_VERSION` | Client | Display label                                        |
| `NEXT_PUBLIC_CANVAS_ENABLED`   | Client | Feature flag for the canvas service integration      |
| `IDENTITY_SERVICE_URL`         | Server | Backend identity service (proxied)                   |
| `BLUEPRINT_SERVICE_URL`        | Server | Blueprint service (proxied via `/api/blueprint`)     |
| `ONTOLOGY_SERVICE_URL`         | Server | Ontology service (proxied via `/api/ontology`)       |
| `UI_SERVICE_URL`               | Server | UI service (proxied via `/api/ui-service`)           |
| `CANVAS_SERVICE_URL`           | Server | Canvas service (proxied via `/api/canvas`)           |
| `SMART_AUTHORING_SERVICE_URL`  | Server | Smart authoring (proxied via `/api/smart-authoring`) |
| `AUTH0_*`                      | Server | Auth0 SDK configuration                              |

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — automatically redirects to `/en`.

### Available Scripts

| Script                  | Description                  |
| ----------------------- | ---------------------------- |
| `npm run dev`           | Start development server     |
| `npm run build`         | Production build             |
| `npm run start`         | Start production server      |
| `npm run lint`          | Run ESLint                   |
| `npm run lint:fix`      | Run ESLint with auto-fix     |
| `npm run format`        | Format code with Prettier    |
| `npm run format:check`  | Check Prettier formatting    |
| `npm run typecheck`     | Run TypeScript type checking |
| `npm run test`          | Run unit tests (Vitest)      |
| `npm run test:watch`    | Run unit tests in watch mode |
| `npm run test:coverage` | Run unit tests with coverage |
| `npm run test:e2e`      | Run E2E tests (Playwright)   |

## Project Structure

```
src/
├── app/[locale]/          # App Router pages (locale-prefixed)
│   ├── layout.tsx         # Root layout (providers + Carbon shell)
│   ├── page.tsx           # Home page
│   ├── dashboard/page.tsx # Dashboard (Redux counter demo)
│   └── not-found.tsx
├── components/
│   ├── carbon/            # Carbon UI components (AppShell, ThemeProvider)
│   └── providers/         # Client providers (Redux, SWR)
├── i18n/                  # next-intl routing and request config
├── lib/
│   ├── api/               # Axios instance + SWR fetcher
│   ├── env.ts             # Environment validation
│   └── store/             # Redux Toolkit store + slices
├── messages/              # i18n translation files (en.json, de.json)
├── styles/                # Global SCSS (Carbon imports)
└── types/                 # Shared TypeScript types
tests/
├── unit/                  # Vitest + RTL tests
├── e2e/                   # Playwright tests
└── setup.ts               # Test setup (jest-dom matchers)
```

## Architecture Decisions

- **Redux store as factory**: `makeStore()` creates a new store per request to prevent cross-request state leakage in App Router
- **Axios client-side only**: Server Components use native `fetch` for Next.js caching/revalidation benefits
- **Carbon 'use client' boundary**: AppShell is the main client boundary; pages can remain Server Components where possible
- **next-intl**: Chosen over next-i18next for full App Router + Server Component support

## Docker

```bash
# Build
docker build -t platform-ui .

# Run
docker run -p 3000:3000 \
  -e NEXT_PUBLIC_APP_URL=http://localhost:3000 \
  -e IDENTITY_SERVICE_URL=http://localhost:8080/api \
  -e BLUEPRINT_SERVICE_URL=http://localhost:8081 \
  -e ONTOLOGY_SERVICE_URL=http://localhost:8086 \
  platform-ui
```

### Push to AWS ECR (manual)

```bash
# Set these first
export AWS_REGION=us-east-1
export AWS_ACCOUNT_ID=123456789012
export ECR_REPO=platform-ui
export IMAGE_TAG=local

# (Optional) Create the repo once
aws ecr create-repository --repository-name "$ECR_REPO" --region "$AWS_REGION"

# Login Docker to ECR
aws ecr get-login-password --region "$AWS_REGION" \
  | docker login --username AWS --password-stdin \
  "$AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com"

# Build (use buildx/--platform if your target is linux/amd64)
docker build -t "$ECR_REPO:$IMAGE_TAG" .

# Tag + push
docker tag "$ECR_REPO:$IMAGE_TAG" \
  "$AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/$ECR_REPO:$IMAGE_TAG"
docker push "$AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/$ECR_REPO:$IMAGE_TAG"
```

## CI/CD (GitHub Actions → ECR → EKS)

Workflow: `.github/workflows/ecr-eks-deploy.yml`

Required GitHub repository secrets:

- `AWS_ROLE_TO_ASSUME` (optional if set in workflow `env`): IAM role ARN that GitHub Actions assumes via OIDC (must allow ECR push + EKS access)
- `EKS_CLUSTER_NAME` (optional if set in workflow `env`): EKS cluster name to deploy to

## Commit Convention

This project uses [Conventional Commits](https://www.conventionalcommits.org/). Commitlint enforces this via a Husky commit-msg hook.

```
feat: add user authentication
fix: resolve sidebar navigation bug
docs: update README
```
