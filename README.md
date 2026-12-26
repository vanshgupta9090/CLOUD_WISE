# CloudWise

## Project overview

**Name:** VANSH GUPTA  
**Roll number:** 2500320101287  
**Problem:** 2 — CloudWise  
**Summary:** Compare cloud costs, recommend architectures, and simulate elastic startup workloads.

The dashboard includes a what-if lab for traffic and user sensitivity, metric sparklines, and an hourly capacity inspector. Applying a preview updates the current workspace. Save it to create a shareable scenario.

## System parameters

All rate card values, templates and system parameters are in [config.js](config.js).

| Parameter | Value |
|---|---|
| Target utilisation | 70% |
| Minimum instances | 1 per hour |
| Scale-up delay | 1 hour |
| Month | 30 days / 720 hours |
| IaaS Small | ₹4/hour, 100 req/s, 2 vCPU, 4 GB |
| IaaS Medium | ₹8/hour, 200 req/s, 4 vCPU, 8 GB |
| IaaS Large | ₹16/hour, 400 req/s, 8 vCPU, 16 GB |
| Reserved IaaS | 40% discount, 720 hours |
| PaaS | ₹6/hour, 150 req/s |
| SaaS | ₹150/user/month, unlimited capacity |
| On-premise | ₹240,000/server over 36 months, ₹3,000/server/month upkeep, 400 req/s |
| Storage | ₹2/GB-month |
| Transfer out | ₹5/GB |

Prices are fictional and all costs are simulated. Each 24-hour curve repeats for 30 days. VM size is chosen by the lowest peak hourly cost, with fewer instances breaking ties. Scaled compute bills desired instances per hour. Available capacity reflects a one-hour scale-up delay and immediate scale-down. The previous day's final hour supplies initial capacity. An SLA breach means traffic exceeds available capacity at the target utilisation. Reserved IaaS provisions the peak for the whole month. The mixed plan evaluates the demand breakpoints and zero reserved instances. Break-even uses upfront capital and upkeep against the cheapest IaaS or PaaS monthly total. SaaS assumes a suitable existing product.

## Technical architecture

![CloudWise architecture](architecture.png)

The browser serves the responsive HTML, CSS and JavaScript interface. The Node.js API runs the recommendation, pricing, simulation and report engine. On Vercel the API runs as a serverless PaaS function. Supabase Postgres provides managed database PaaS for durable scenarios. No object storage is needed. Vercel provides managed frontend hosting. The local development fallback uses SQLite, stored in the ignored `scenarios.db` file. Production requires Supabase so a restart or redeploy cannot lose saved data.

The service model recommendation uses OS control, custom application needs and ready-made software. Deployment recommendations use campus residency and shared institutional governance. Hybrid overflow is intended for non-sensitive traffic only. The in-app **How we decide** page explains the rules.

## Proof of zero cost

Use Vercel Hobby and Supabase Free only if eligible. No card or paid plan is needed for the local application. Before submission, confirm your actual deployed services and add your truthful declaration that no card was entered and no paid plan was started. Stop if a platform requests a card. No paid service is configured in this repository.

## Scaling to 800 users

The estimator is stateless and performs small bounded calculations. With 800 simultaneous users, serverless concurrency, function invocation limits and database connection or REST rate limits can become bottlenecks. Static assets can be cached at the edge. Serverless instances can scale with demand within free-tier quotas. Supabase's REST layer manages database connections. Scenario list responses are limited to 200 rows. Monitor latency and errors, apply rate limits and pagination if load grows, and verify actual free-tier limits before deployment. Cold starts can increase initial latency.

## Setup and API

Requires Node.js 22.13 or newer.

```sh
cp .env.example .env
npm start
# Open http://localhost:3000
npm test
```

No dependencies need installation. For local cloud persistence, set `SUPABASE_URL` and `SUPABASE_SERVICE_KEY` in `.env`. Create a free Supabase project and run [schema.sql](schema.sql) in its SQL editor. Keep the service role key on the server only. The schema enables row-level security. The server uses the service role for its API requests. Never commit credentials.

On Vercel, import the repository, use the repository root, select the Other framework preset, and configure the variables below. Run the SQL schema in Supabase first. The included Vercel configuration routes requests to the Node function. Verify `/health`, scenario saving and reopening after deployment.

| Variable | Purpose |
|---|---|
| SUPABASE_URL | Supabase project URL |
| SUPABASE_SERVICE_KEY | Server-only service role key |
| ROLL_NO | Your university roll number for health output |
| COMMIT_SHA | Optional commit SHA for non-Vercel hosts |
| PORT | Local port, default 3000 |
| HF_TOKEN | Optional Hugging Face inference token |
| HF_MODEL | Optional supported chat model ID |

Vercel supplies `VERCEL_GIT_COMMIT_SHA` automatically. Local health reports `local` until a commit SHA is configured. `SQLITE_PATH` optionally overrides the local database path. `HOST` optionally changes the local bind address.

| Method and endpoint | Purpose |
|---|---|
| GET /health | Roll number, problem 2 and commit |
| GET /api/config | Rate card, defaults and traffic templates |
| POST /api/estimate | Validate workload and return full estimate |
| POST /api/describe | Extract a workload from a text description for review |
| POST /api/report | Download a PDF report for a workload |
| POST /api/scenarios | Save a workload and return its ID |
| GET /api/scenarios | List up to 200 saved scenarios |
| GET /api/scenarios/{id} | Retrieve a saved scenario |
| GET /scenario/{id} | Open the shareable scenario page |

Example request body for estimate, report or scenario creation

```json
{
  "name": "Campus ERP",
  "users": 500,
  "traffic": [20,12,8,6,8,15,35,65,110,135,150,140,105,115,145,135,110,85,55,42,35,28,24,20],
  "storage": 250,
  "transfer": 100,
  "osControl": false,
  "campus": true,
  "community": false,
  "productReady": true
}
```

Invalid inputs return HTTP 400 with an error message. Saved scenarios and their list are public through the API. Do not enter private or sensitive information. There is no evaluator login. The evaluator can use the public workspace and share links.

The Describe tool uses local parsing by default. With both HF variables configured, it sends the description to Hugging Face Inference Providers. Use only free included credits, avoid purchasing credits, and verify model availability. The user reviews the populated form before applying it.

## Important links

- Live demo — https://cloudwise-flax.vercel.app
- Health — https://cloudwise-flax.vercel.app/health
- GitHub repository — https://github.com/vanshgupta9090/CLOUD_WISE
- Demo video — https://drive.google.com/file/d/1Lckg24CGPJDirfRp9XGfQUOvjCXLauwD/view?usp=drivesdk


## Declaration

I confirm this submission is my own individual work completed within the 48-hour hackathon window, and I can explain every part of the codebase. AI tools used: Antigravity (AI coding assistant) for UI enhancements, Vercel deployment configuration, and README updates.
