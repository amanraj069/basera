# Basera

Basera gets a person sleeping outside in Delhi into a free night shelter bed, and counts that person as sheltered only when their crew drops them at the shelter, which takes one of the free beds the shelter set tonight.

Delhi's rescue vans go out every winter night from 22:00 to 04:00. A pickup is not a bed. A van can drive someone to a shelter that is full, a person can refuse, or someone can need a doctor and not a bed. Basera follows each person from the first report to the drop at the shelter, and it never lets a stop go quiet.

Basera is independent. It has no tie up with DUSIB or with any government body. It reads public pages only.

Live site: https://basera.aman-raj.me. The first visit after a quiet spell can take up to a minute while the free host wakes.

![Architecture](docs/architecture.png)

## What it does

**The night.** Anyone can report a person sleeping outside with a pin, a short landmark note and a count. Basera picks the nearest shelter with free beds by drive time and groups the stops into vans. The night officer approves the plan. A crew accepts its van, or the van is offered to a backup crew. At each stop the crew taps one of three outcomes.

| Crew taps              | What happens next                                                                                                                                                                 |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Picked up              | At the shelter the crew taps "Dropped at shelter" or "Shelter full". Full, or no answer in time, sends the van to the next shelter, and after two tries it is escalated by email. |
| Refused, blanket given | The crew records a reason. On a severe night the workflow queues a revisit at 02:00.                                                                                              |
| Needs a doctor         | The screen shows Call 112. The stop is logged as a medical handoff and leaves the shelter flow. It is never counted as sheltered.                                                 |

In the morning the officer sees where people refused and why, by area and reason.

**The cold check.** Every day at 18:00 Basera reads tonight's forecast minimum for Safdarjung and compares it with the 1991 to 2020 normal for the date, using the IMD rule for the plains. The result is mild, cold or severe. The night runs at every level. Severity only decides whether refusals get a 02:00 revisit and how the crew briefing reads. Basera says "cold night by the IMD threshold" and never that IMD declared a cold wave. The log of live checks is in [docs/live-nights.md](docs/live-nights.md).

**Blanket Run.** Donated blankets and jackets sit as bundles at collection points. Each caretaker says how many the shelter needs tonight. A volunteer claims one bundle, picks it up and drops it at a shelter that still needs it. Two volunteers can never hold the same bundle. A claim that is not picked up in time goes back on the board. If the caretaker lowers the ask while a bundle is on the way, the bundle is sent to the next shelter that needs it.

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

## AWS services

| Service                               | Used for                                                                                                                                                        |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Step Functions (Standard)             | The night as one state machine: plan, approval, crew accept, each stop, reroute, escalation, the 02:00 revisit and the tally. Human steps are task token waits. |
| DynamoDB                              | One table, on demand, with point in time recovery and TTL. Conditional writes and transactions guard every decision, claim and drop.                            |
| Lambda and API Gateway (HTTP API)     | The API handlers in `functions/`, behind a Cognito JWT authorizer.                                                                                              |
| Cognito                               | Sign in for the officer, crews, caretakers and volunteers, with one group per seat.                                                                             |
| Amazon Location                       | A route matrix for drive time from each report to nearby shelters, Places for shelters with no usable coordinates, and the map tiles.                           |
| Bedrock (Nova Micro) with a Guardrail | Writes the Hindi crew briefing from the plan's facts.                                                                                                           |
| Polly                                 | Speaks the briefing in Hindi and the public summary in Hindi or English.                                                                                        |
| Rekognition                           | Finds every face in a report photo so code can cover it before the photo is saved.                                                                              |
| S3                                    | The frozen shelter board pages, climate normals, briefing audio and saved replays. The static site.                                                             |
| CloudFront                            | Serves the site from S3 with origin access control.                                                                                                             |
| EventBridge Scheduler                 | The 18:00 cold check, the 22:00 start and the 04:00 close, in Asia/Kolkata time.                                                                                |
| SNS                                   | Escalation emails.                                                                                                                                              |
| CloudWatch                            | A dashboard for the last night and an alarm on any failed or timed out run.                                                                                     |
| SSM Parameter Store                   | Passwords of the seeded demo accounts.                                                                                                                          |
| CDK with cdk-nag                      | Everything is deployed from `infra/`, and cdk-nag runs on every synth in CI.                                                                                    |

### Deployment status

The AWS account used here is new and still under verification with AWS Support. Until that clears, the account cannot create Lambda functions or CloudFront distributions, and Bedrock refuses model calls. Everything else is deployed and in use: the state machine, the table, the buckets, the user pool, the map key, the guardrail, the topic, the dashboard and the alarm.

So that the product works today, two small programs stand in for the held services.

- `scripts/dev-api.ts` hosts the same handlers that become Lambda functions, with the same event shapes, and checks Cognito tokens the way the JWT authorizer does.
- `scripts/worker.ts` polls two Step Functions activities and runs the same step functions. The real state machine in the real account still drives every night.
- `scripts/serve.ts` runs both in one process, for a host that gives a single service. Start it with `pnpm start`.
- The live link above is that process and the static site on a free host, standing in for Lambda and CloudFront. They sign in to AWS as the `basera-backend` user from `infra/lib/host-stack.ts`, which can do only what the handlers do.

While Bedrock refuses calls, the briefing step asks a second writer when one is set in `.env` (`WRITER_URL`, `WRITER_KEY` and `WRITER_MODEL`, any chat completions endpoint). Bedrock is always asked first, and each saved briefing records which model wrote it. The live site has `gpt-4o-mini` set as the second writer, and it writes the briefings there today. The Guardrail only covers Bedrock, so the second writer relies on the same check in `functions/briefing/check.ts` as every other draft. With no second writer set, or a draft with a wrong number, the template is spoken and the screen says why.

Nothing changes in the handlers when the hold is lifted. The API and web stacks are already written in `infra/lib/api-stack.ts` and `infra/lib/web-stack.ts`.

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

With Lambda and CloudFront available, `pnpm exec cdk deploy --all` deploys the API and the site as well.

To fill the screens for a demo:

```sh
pnpm demo:history 2026-12-15 2026-12-16   # SIMULATED past nights
pnpm demo:blankets                        # a SIMULATED Blanket Run for tonight
pnpm demo:night --severe                  # one full night on the test table, with checks
```

## Tests

```sh
pnpm lint    # eslint, prettier and two type checks
pnpm test    # 202 unit tests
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
| `docs/`      | The architecture diagram and the live cold check log                                                       |

## Data sources

- Delhi shelter board public occupancy pages, saved on 17 Dec 2026 and refreshed on 20 Dec. Contact names, phone numbers and emails are removed before anything is written.
- Open-Meteo forecast and historical data for the cold check.
