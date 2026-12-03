# FitMyFeat

The frontend for FitMyFeat, a gym SaaS.

```bash
pnpm install
pnpm dev
```

The app runs at http://localhost:3001. Set `NEXT_PUBLIC_API_URL` to the FitMyFeat API.

```bash
pnpm test
pnpm lint
pnpm exec tsc --noEmit
pnpm build
```

## Deploy

Jenkins runs on every push to `main`: install, test, typecheck, lint, build, then `scripts/release.sh`. Each release goes into `/home/ssm-user/fitmyfeat-deploy/releases`, and the service runs the one that `current` points at. If the site does not answer after the restart, `current` goes back to the previous release. The last five are kept.

- One-time server setup: `sudo bash scripts/install-service.sh`
- Go back one release: `scripts/rollback.sh`
- Go back to a specific release: `scripts/rollback.sh <name from releases/>`

## Roles

A super admin lands on `/admin`. A gym owner lands on `/owner`. A staff member with a member flag lands on `/owner/members`. A disabled staff member lands on `/staff-disabled`.
