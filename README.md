# PiggySteps 🐷

Small steps. Big dreams.

A mobile-friendly savings habit tracker. Log amounts you set aside elsewhere and track streaks and milestones. PiggySteps never receives, holds or transfers money. The static edition stores entries locally in the user's browser. No banking credentials or user records are included in this repository.

## Run locally

Serve `dist/` using `python -m http.server 8000 --directory dist`.

## Deployment

The GitHub Pages workflow deploys `dist/` on pushes to main or manual runs. Set **Settings → Pages → Source → GitHub Actions**. Expected site address: https://kritz1723.github.io/piggysteps/.

## Cloud edition

The `commercial/` directory contains the prepared Supabase-backed edition. Configure the project, auth providers, and access policies, then test multi-user isolation and cloud sync before releasing that edition. Do not commit service-role keys, OAuth secrets or real user data.

## Moving existing plans

Browser records are scoped to the current site origin. Export a JSON backup from the old deployment, then restore it on the new one using Settings.
