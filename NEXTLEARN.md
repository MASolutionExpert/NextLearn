# NextLearn development reference

See [README.md](README.md) for deployment, the interactive installer and upgrades. The sections below describe the original local development workflow and architecture. Optional modules depend on administrator settings.

## Quick start

Runs locally on macOS, Linux or Windows. Full guide: [docs/development-setup.md](docs/development-setup.md). Environment variable reference: [docs/configuration.md](docs/configuration.md).

**Prerequisites:** Node.js >= 24.22 (see `.tool-versions`), pnpm 10, Docker + Docker Compose, [Caddy](https://caddyserver.com/) 2.8.4.

```bash
git clone https://github.com/MASolutionExpert/NextLearn.git
cd NextLearn
pnpm setup:unix    # Windows: pnpm setup:win
pnpm dev
```

`setup` verifies tooling, configures HTTPS via Caddy, installs dependencies, writes `.env` files, starts the Docker services (PostgreSQL + pgvector, Redis, MinIO, Mailhog), runs migrations and seeds a three-tenant demo environment.

Then open **https://tenant1.lms.localhost** and sign in:

| Role            | Email                                | Password   |
| --------------- | ------------------------------------ | ---------- |
| Admin           | `admin+tenant1@example.com`          | `password` |
| Content creator | `contentcreator+tenant1@example.com` | `password` |
| Learner         | `student+tenant1@example.com`        | `password` |

API and Swagger docs: `https://tenant1.lms.localhost/api` · Mail catcher: `https://mailbox.lms.localhost`

Deploying to a server: [docs/deployment.md](docs/deployment.md) (worked example on Hetzner Cloud + AWS Route 53/ECR).

### Deploy on AWS

Do not want to build anything? NextLearn is listed on the [AWS Marketplace](https://aws.amazon.com/marketplace/pp/prodview-dgkpxqyvmyxbw) as a container image with a CloudFormation template that provisions ECS, RDS and ElastiCache for you.

- **No software charge.** The listing is free with no end date - you pay only for the AWS resources the stack creates.
- **Runs in your own AWS account**, in the region you choose. Learner data never leaves it.
- Subscribe, launch the stack, point a domain at it.

<!-- ETAP 5: listing na Marketplace stoi na v4.9.0, repo jest na v4.18.0 - zaktualizować obraz kontenera przed promowaniem tego linku -->

---

## Architecture

Component diagram, multi-tenancy model and how the AI mentor pipeline fits together: [docs/architecture.md](docs/architecture.md). Environment variable reference: [docs/configuration.md](docs/configuration.md).

<!-- ETAP 3: diagram (Mermaid) - web/API/worker, Postgres+pgvector, Redis, S3, provider AI, LiveKit -->

**Apps**

| App                  | What it is                                                                              |
| -------------------- | --------------------------------------------------------------------------------------- |
| `apps/api`           | NestJS API - domain logic, auth, AI orchestration, background jobs (BullMQ), WebSockets |
| `apps/web`           | Remix single-page app (Vite) - learner, content-creator and admin interfaces            |
| `apps/reverse-proxy` | Caddy config providing local domains and HTTPS in development                           |

**Packages**

| Package                                          | What it is                                               |
| ------------------------------------------------ | -------------------------------------------------------- |
| `@repo/shared`                                   | Types and helpers shared by API and web                  |
| `@repo/prompts`                                  | Versioned AI prompt sources and generation               |
| `@repo/scorm-export-generator`                   | Node-side SCORM 1.2 export package generator             |
| `@repo/scorm-export-runtime`                     | Standalone browser runtime for exported SCORM packages   |
| `@repo/email-templates`                          | Transactional email templates                            |
| `@nextlearn/performance-tests`                    | k6 suite - load, stress, spike, soak and mixed scenarios |
| `@repo/eslint-config`, `@repo/typescript-config` | Shared tooling configuration                             |

**What it costs to run**

<!-- ETAP 3 (DevOps): podać realny footprint zmierzony k6, np. "500 aktywnych użytkowników = 4 vCPU / 8 GB RAM / 50 GB SSD, ~40 EUR/mies. na Hetznerze".
     To jest liczba, której nie podaje żaden konkurencyjny projekt open source - warto ją mieć. -->

The repository ships a k6 performance suite (`pnpm perf:load`, `perf:stress`, `perf:spike`, `perf:soak`) so you can size your own deployment before committing to it.

---

## Licence

MIT - see [LICENSE](LICENSE). You may run, modify, white-label and resell NextLearn, including commercially, without a copyleft obligation to publish your changes.

Original software copyright © 2024 Selleo. See [LICENSE](LICENSE).
