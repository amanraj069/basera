<h1 align="center">Basera बसेरा</h1>

<p align="center"><b>Find the free bed before the cold finds them.</b></p>

<p align="center">
  Basera gets a person sleeping outside in Delhi into a free night shelter bed,<br>
  and counts them as sheltered only when a crew drops them at the shelter.
</p>

<p align="center">
  <a href="https://basera.aman-raj.me"><b>Live site</b></a> ·
  <a href="https://www.youtube.com/watch?v=dUSC-bSdPbg"><b>Demo video</b></a> ·
  <a href="#how-a-night-runs">How a night runs</a> ·
  <a href="#built-on-aws">Built on AWS</a> ·
  <a href="#run-it">Run it</a>
</p>

<p align="center">
  <img alt="Region ap-south-1" src="https://img.shields.io/badge/AWS-ap--south--1-1f5f8b">
  <img alt="Step Functions" src="https://img.shields.io/badge/workflow-Step%20Functions-1f5f8b">
  <img alt="Infrastructure as code with CDK and cdk-nag" src="https://img.shields.io/badge/infra-CDK%20%2B%20cdk--nag-2f6b3f">
  <img alt="227 unit tests" src="https://img.shields.io/badge/unit%20tests-227-2f6b3f">
  <img alt="English and Hindi" src="https://img.shields.io/badge/languages-English%20%C2%B7%20%E0%A4%B9%E0%A4%BF%E0%A4%A8%E0%A5%8D%E0%A4%A6%E0%A5%80-555">
</p>

<p align="center">
  <a href="https://www.youtube.com/watch?v=dUSC-bSdPbg">
    <img alt="Watch the Basera demo video on YouTube" src="https://img.youtube.com/vi/dUSC-bSdPbg/maxresdefault.jpg" width="640">
  </a>
</p>

> **Honest by design.** The 383 shelters and their bed counts are real, read from the Delhi shelter board public pages. Demo nights and Blanket Run stock are simulated and tagged SIMULATED from the first report to the morning tally. Basera is independent. It has no tie up with DUSIB or with any government body.

## The problem

Delhi's rescue vans go out every winter night from 22:00 to 04:00. A pickup is not a bed. A van can drive someone to a shelter that is full, a person can refuse, or someone can need a doctor and not a bed. Counting pickups hides all three.

Basera follows each person from the first report to the drop at the shelter, and it never lets a stop go quiet.

## How a night runs

```mermaid
flowchart LR
    A[Passer by reports<br/>a spot] --> B[Plan: nearest free bed<br/>by drive time]
    B --> C[Night officer<br/>approves]
    C --> D[Crew accepts<br/>its van]
    D --> E{At each stop}
    E -->|Picked up| F[Dropped at shelter<br/>takes one free bed]
    E -->|Refused| G[Blanket given<br/>reason recorded]
    E -->|Needs a doctor| H[Call 112<br/>medical handoff]
    F -->|Shelter full| I[Next shelter,<br/>then escalate]
    G -->|Severe night| J[Revisit at 02:00]
```

| Who                   | What they do in Basera                                                                                          |
| --------------------- | --------------------------------------------------------------------------------------------------------------- |
| **Passer by**         | Reports a person sleeping outside with a pin, a short landmark note, a count and an optional photo of the spot  |
| **Night officer**     | Sees tonight's reports on the map, starts the run, approves or turns down the plan, and reads the morning tally |
| **Van crew**          | Accepts the van, hears the briefing in Hindi, and taps one outcome at each stop                                 |
| **Shelter caretaker** | Sets tonight's free beds and asks for the blankets and jackets the shelter needs                                |
| **Volunteer**         | Claims one bundle of donated blankets or jackets, picks it up and drops it at a shelter that asked for it       |

**The cold check.** Every day at 18:00 Basera reads tonight's forecast minimum for Safdarjung and compares it with the 1991 to 2020 normal for the date, using the IMD rule for the plains. The result is mild, cold or severe. The night runs at every level. Severity only decides whether refusals get a 02:00 revisit and how the briefing reads. The log of live checks is in [docs/live-nights.md](docs/live-nights.md).

**Blanket Run.** Donated blankets and jackets sit as bundles at collection points. Two volunteers can never hold the same bundle. A claim that is not picked up in time goes back on the board. If the caretaker lowers the ask while a bundle is on the way, the bundle is sent to the next shelter that needs it.

## Screens

<table>
  <tr>
    <td width="50%"><img src="docs/screens/control.png" alt="The control room with tonight's reports on the map"><br><sub><b>Control room.</b> Tonight's reports, shelters with free beds and the run settings.</sub></td>
    <td width="50%"><img src="docs/screens/crew.png" alt="The van crew screen with the route and the Hindi briefing"><br><sub><b>Van crew.</b> The route, each outcome and the spoken Hindi briefing.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screens/report.png" alt="The report page with a map pin and a landmark note"><br><sub><b>Report.</b> A pin, a landmark and a count. Gone in 48 hours.</sub></td>
    <td><img src="docs/screens/tonight.png" alt="Free beds tonight at the nearest shelters"><br><sub><b>Free beds tonight.</b> The nearest shelters by drive time, for anyone.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screens/shelter.png" alt="The caretaker screen with free beds and arrivals"><br><sub><b>Shelter caretaker.</b> Free beds, who is on the way and who arrived.</sub></td>
    <td><img src="docs/screens/blankets.png" alt="Blanket Run with shelter asks and the leaderboard"><br><sub><b>Blanket Run.</b> What shelters asked for and who carried the most.</sub></td>
  </tr>
</table>

Every screen works in English and Hindi, in light and dark, and on a phone.

## The hard parts

These are the places where the code has to be right, and where to read it.

- **A person is sheltered only when the crew drops them at the shelter.** Every human decision is a Step Functions task token wait with its own timeout. See `infra/lib/night-definition.ts` and `functions/decide/handler.ts`.
- **No stop goes quiet.** A van nobody accepts is reassigned and then escalated. A stop nobody answers is escalated. A shelter that does not confirm loses the stop to the next shelter.
- **Late and repeated taps are safe.** Each wait is answered with one conditional write, so the second tap gets a clear "already answered". The tap deadline closes 2 seconds before the workflow's own timeout, so an accepted tap always reaches the workflow.
- **One run per night.** Starting a night takes it with one conditional write before the execution starts. Two officers tapping at once start one run.
- **One volunteer per bundle.** A claim is one conditional write. Stock is always the sum of bundles and never a separate counter. A drop is one transaction that moves the bundle and raises the shelter's received count only while it is below the ask. See `functions/blankets/store.ts`.
- **Code decides every number.** A model only writes the Hindi crew briefing. `functions/briefing/check.ts` compares every number in the text with the plan. A briefing with a wrong number is thrown away and a template is spoken in its place.
- **Privacy by design.** A report keeps a pin, a note of up to 80 characters, a count and an optional photo of the spot, and it expires after 48 hours. Only the crew assigned to the stop sees the exact pin. The note and the photo are seen only by that crew and the night officer, and the photo opens through a link that lasts 15 minutes. Every public view rounds the location to 2 decimals. Before a photo is saved, Rekognition finds every face and code covers it, the camera data is dropped, and if the faces cannot be checked the photo is not saved at all. No names and no phone numbers are stored, including caretaker contacts from the source pages.

## What is real and what is simulated

Every number on the site carries one of these tags in its markup, where screen readers announce it.

| Tag        | Meaning                                                                                             | Where                                                                                                                                   |
| ---------- | --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| REAL       | From the Delhi shelter board public occupancy pages, saved to S3 on 17 Dec 2026 and again on 20 Dec | 383 shelters, 20,900 beds, 30 past nights                                                                                               |
| ESTIMATE   | Worked out from REAL data                                                                           | Free beds tonight until the caretaker sets them                                                                                         |
| LIVE       | Read or recorded tonight                                                                            | The 18:00 cold check, free beds set by a caretaker, crew outcomes, refusal reasons, blanket asks, every claim, pickup and drop          |
| SIMULATED  | Seeded or replayed for a demo                                                                       | The night replay and demo nights. Blanket Run collection points and their starting stock, because no public source lists real donations |
| AI WRITTEN | Written by a model and checked by code                                                              | The crew briefing                                                                                                                       |

There are no invented shelters. Simulated reports sit at well known public places and are tagged SIMULATED from the report to the morning tally.

## Built on AWS

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/architecture-dark.svg">
  <img src="docs/architecture-light.svg" alt="Basera architecture: CloudFront and API Gateway in front of Lambda handlers, a Step Functions workflow for the night, and DynamoDB, S3, Amazon Location, Rekognition, Bedrock, Polly and SNS behind them" width="100%">
</picture>

| Service                                  | Its job in Basera                                                                                                                                               |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Step Functions** (Standard)            | The night as one state machine: plan, approval, crew accept, each stop, reroute, escalation, the 02:00 revisit and the tally. Human steps are task token waits. |
| **DynamoDB**                             | One table, on demand, with point in time recovery and TTL. Conditional writes and transactions guard every decision, claim and drop.                            |
| **Lambda** and **API Gateway**           | One handler per job in `functions/`, behind an HTTP API with a Cognito JWT authorizer.                                                                          |
| **Cognito**                              | Sign in for the officer, crews, caretakers and volunteers, with one group per seat.                                                                             |
| **Amazon Location**                      | A route matrix for drive time from each report to nearby shelters, road routes for each van, Places for shelters with no usable coordinates, and the map tiles. |
| **Bedrock** (Nova Micro) and a Guardrail | Drafts the Hindi crew briefing from the plan's facts.                                                                                                           |
| **Polly**                                | Speaks the briefing in Hindi and the public summary in Hindi or English.                                                                                        |
| **Rekognition**                          | Finds every face in a report photo so code can cover it before the photo is saved.                                                                              |
| **S3**                                   | The frozen shelter board pages, climate normals, report photos, briefing audio and the static site.                                                             |
| **CloudFront**                           | Serves the site from S3 with origin access control.                                                                                                             |
| **EventBridge Scheduler**                | The 18:00 cold check, the 22:00 start and the 04:00 close, in Asia/Kolkata time.                                                                                |
| **SNS**                                  | Escalation emails.                                                                                                                                              |
| **CloudWatch**                           | A dashboard for the last night and an alarm on any failed or timed out run.                                                                                     |
| **SSM Parameter Store**                  | Passwords of the seeded demo accounts.                                                                                                                          |
| **CDK** with cdk-nag                     | Every stack lives in `infra/`, and cdk-nag runs on every synth in CI.                                                                                           |

**How the live link is served today.** The state machine, the table, the buckets, the user pool, the map key, the guardrail, the topic, the dashboard and the alarm run in AWS. The same handlers that deploy as Lambda functions are also packaged as one small Node process (`pnpm start`), and the live link runs that process and the static site on a free host. That process polls the real state machine through two Step Functions activities, so every night is driven by Step Functions. Nothing in the handlers changes between the two. The API and web stacks are in `infra/lib/api-stack.ts` and `infra/lib/web-stack.ts`.

**The briefing writer.** Bedrock is asked first. When it does not answer, a second writer set in `.env` is asked, and the live site has `gpt-4o-mini` set there. Each saved briefing records which model wrote it. Whoever writes it, `functions/briefing/check.ts` checks every number against the plan and that every word is in Hindi script. A draft that fails is thrown away and a template is spoken.

## Run it

You need Node 22, pnpm 9 and an AWS CLI profile with rights to deploy in ap-south-1.

```sh
pnpm install

# 1. Deploy the stacks
cd infra
pnpm exec cdk bootstrap
pnpm exec cdk deploy BaseraData BaseraAuth BaseraMaps BaseraWorkflow BaseraOps
cd ..

# 2. Write .env and web/.env.local from the stack outputs
pnpm env:write

# 3. Load the data
pnpm freeze          # save the public shelter pages to S3
pnpm harvest         # shelters, 30 past nights and tonight's free beds estimate
pnpm seed            # demo accounts, passwords go to SSM
pnpm seed:blankets   # SIMULATED collection points and stock
pnpm coldcheck       # tonight's cold check

# 4. Start it, each in its own terminal
pnpm dev:api
pnpm worker
pnpm --filter @basera/web dev
```

Open http://localhost:3000. The sign in page has one button for each seat: night officer, van crew, shelter caretaker and volunteer.

Set `AWS_PROFILE` in your shell before these commands if your profile is not the default. To receive escalation emails, put `ALERT_EMAIL=you@example.com` in `.env` before deploying `BaseraWorkflow`.

`pnpm exec cdk deploy --all` also deploys the API stack (Lambda behind API Gateway) and the web stack (S3 behind CloudFront).

To fill the screens for a demo:

```sh
pnpm demo:history 2026-12-15 2026-12-16   # SIMULATED past nights
pnpm demo:blankets                        # a SIMULATED Blanket Run for tonight
pnpm demo:night --severe                  # one full night on the test table, with checks
```

## Tests

```sh
pnpm lint    # eslint, prettier and two type checks
pnpm test    # 227 unit tests
pnpm e2e     # browser tests of every screen in light and dark, with accessibility checks
```

The unit tests cover the cold rule, the plan, every workflow step, late and repeated taps, the briefing check, the Blanket Run claim, expiry and reroute, and the state machine definition itself. CI runs lint, the unit tests and a cdk synth with cdk-nag on every pull request.

## Layout

| Folder       | What is in it                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------- |
| `functions/` | One folder per handler: plan, decide, night, briefing, blankets, harvest, coldcheck, tally, replay, public |
| `shared/`    | Table keys, the cold rule, geo helpers and types used by both sides                                        |
| `infra/`     | CDK stacks and the state machine definition                                                                |
| `web/`       | The Next.js site, static export                                                                            |
| `scripts/`   | Seeding, the demo runs, the local API and the worker                                                       |
| `docs/`      | The architecture diagram, screenshots and the live cold check log                                          |

## Data sources

- Delhi shelter board public occupancy pages, saved on 17 Dec 2026 and refreshed on 20 Dec. Contact names, phone numbers and emails are removed before anything is written.
- Open-Meteo forecast and historical data for the cold check.

## Contributing, security and licence

See [CONTRIBUTING.md](CONTRIBUTING.md) for the checks and the rules the code keeps, and [SECURITY.md](SECURITY.md) for how to report a privacy or security problem. Basera is released under the [MIT licence](LICENSE).
