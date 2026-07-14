# Vercel Deployment & Environment Setup Guide

## Purpose

This document explains how deployments are configured for the **MyBibleIQ Frontend Web** project using Vercel. It is intended to help new developers understand the deployment workflow and avoid accidentally deploying changes to Production.

---


# Repository

```
Repository: MyBibleIQ
```

---

---

# Development Flow

All code changes must go through `qa-frontend-web` first. Nothing merges directly into `development-frontend-web`.

```
feat/my-feature
      │
      │  PR (code review)
      ▼
 qa-frontend-web  ──► [Vercel QA Deploy] ──► QA testing
      │
      │  PR (QA sign-off)
      ▼
 development-frontend-web  ──► [Vercel Production Deploy]
```

## Step by Step

**1. Start a feature or fix**

```bash
git checkout qa-frontend-web
git checkout -b feat/my-feature
# make changes...
git push origin feat/my-feature
```

**2. PR → `qa-frontend-web`**

- Open PR: `feat/my-feature` → `qa-frontend-web`
- Code review, approve, merge
- Vercel automatically deploys to the **QA environment**
- QA team tests at the QA URL

**3. QA passes → PR → `development-frontend-web`**

- Open PR: `qa-frontend-web` → `development-frontend-web`
- Vercel automatically deploys to **Production**

## Branch Purposes

| Branch                     | Environment | Who merges into it                              |
| -------------------------- | ----------- | ----------------------------------------------- |
| `feat/*` / `fix/*`         | No deploy   | Developer creates, targets `qa-frontend-web`    |
| `qa-frontend-web`          | QA          | Merged from feature/fix branches                |
| `development-frontend-web` | Production  | Merged from `qa-frontend-web` after QA sign-off |

---

# Branch Strategy

| Branch                     | Environment                                 | Purpose                 |
| -------------------------- | ------------------------------------------- | ----------------------- |
| `development-frontend-web` | Production                                  | Live production website |
| `qa-frontend-web`          | QA (Pre-Production)                         | QA, UAT, testing        |
| `feature/*`                | No automatic deployment (unless configured) | Feature development     |

# Vercel Environments

## Production

**Environment Name**

```
Production
```

**Tracked Branch**

```
development-frontend-web
```

Every commit or merge into

```
development-frontend-web
```

automatically deploys to the Production environment.

Example:

```
feature/login
        │
        ▼
development-frontend-web
        │
        ▼
Production Deployment
```

---

## QA

**Environment Name**

```
qa
```

**Environment Type**

```
Pre-Production
```

**Tracked Branch**

```
qa-frontend-web
```

Every commit or merge into

```
qa-frontend-web
```

creates a deployment in the QA environment.

Example:

```
feature/login
        │
        ▼
qa-frontend-web
        │
        ▼
QA Deployment
```

This deployment is completely isolated from Production.

---

# Creating a New Environment

Navigate to

```
Vercel
→ Project
→ Settings
→ Environments
→ Create Environment
```

Configure:

```
Environment Name:
qa

Branch Tracking:
Enabled

Branch:
qa-frontend-web
```

Import variables from:

```
Production
```

or another environment as required.

---

# Environment Variables

Environment variables can be configured at

```
Settings
→ Environments
→ Environment Variables
```

Variables can either:

- exist for every environment
- be overridden for QA
- be overridden for Production

Typical examples:

```
NEXT_PUBLIC_API_BASE_URL

NEXT_PUBLIC_STORAGE_ACCESS_TOKEN

NEXT_PUBLIC_STORAGE_REFRESH_TOKEN
```

---

# Branch Tracking

Production

```
development-frontend-web
```

QA

```
qa-frontend-web
```

Branch Tracking determines **which environment receives the deployment**.

---

# Ignored Build Step

To prevent every feature branch from deploying automatically, the project uses a custom Ignored Build Step.

Current configuration:

```sh
[ "$VERCEL_GIT_COMMIT_REF" != "development-frontend-web" ] && \
[ "$VERCEL_GIT_COMMIT_REF" != "qa-frontend-web" ]
```

Behavior:

| Branch                   | Build |
| ------------------------ | ----- |
| development-frontend-web | ✅    |
| qa-frontend-web          | ✅    |
| feature/\*               | ❌    |
| bugfix/\*                | ❌    |
| main                     | ❌    |

This reduces unnecessary deployments.

---

# Deployment Workflow

## Production

```
Developer
      │
      ▼
feature branch
      │
Pull Request
      │
Merge
      ▼
development-frontend-web
      │
Automatic Deployment
      ▼
Production
```

---

## QA

```
Developer
      │
      ▼
feature branch
      │
Pull Request
      │
Merge
      ▼
qa-frontend-web
      │
Automatic Deployment
      ▼
QA
```

---

# Verifying Deployment

Navigate to

```
Deployments
```

Expected results:

| Branch                   | Environment |
| ------------------------ | ----------- |
| development-frontend-web | Production  |
| qa-frontend-web          | QA          |

---

# Common Issues

## Push does not trigger deployment

### Verify branch

```bash
git branch --show-current
```

### Verify latest commit

```bash
git log -1
```

### Push branch

```bash
git push origin qa-frontend-web
```

---

## Deployment not created

Check

```
Settings
→ Environments
```

Ensure:

```
Branch Tracking

Enabled
```

Branch

```
qa-frontend-web
```

---

## Deployment skipped

Verify the Ignored Build Step.

Only these branches should be allowed:

```
development-frontend-web
qa-frontend-web
```

---

## Wrong environment deployed

Verify Branch Tracking.

Production

```
development-frontend-web
```

QA

```
qa-frontend-web
```

These should never point to the same branch.

---

# Adding Another Environment

Example:

```
staging
```

Create a new environment.

Track

```
staging-frontend-web
```

Update the Ignored Build Step:

```sh
[ "$VERCEL_GIT_COMMIT_REF" != "development-frontend-web" ] && \
[ "$VERCEL_GIT_COMMIT_REF" != "qa-frontend-web" ] && \
[ "$VERCEL_GIT_COMMIT_REF" != "staging-frontend-web" ]
```

---

# Best Practices

- Never push directly to `development-frontend-web`.
- Always create a Pull Request.
- Test all changes in the `qa` environment before merging to Production.
- Keep QA environment variables synchronized with Production unless intentional differences are required.
- Use environment-specific API endpoints, secrets, and domains where appropriate.
- Periodically review Branch Tracking and Environment Variables after repository or branch changes.

---

# Quick Reference

| Item                   | Value                                                                 |
| ---------------------- | --------------------------------------------------------------------- |
| Production Branch      | `development-frontend-web`                                            |
| QA Branch              | `qa-frontend-web`                                                     |
| Production Environment | `Production`                                                          |
| QA Environment         | `qa`                                                                  |
| Production Deployment  | Automatic on `development-frontend-web`                               |
| QA Deployment          | Automatic on `qa-frontend-web`                                        |
| Ignored Build Step     | Allows only `development-frontend-web` and `qa-frontend-web` to build |
| Environment Variables  | Vercel → Settings → Environments → Environment Variables              |
| Branch Tracking        | Vercel → Settings → Environments                                      |
