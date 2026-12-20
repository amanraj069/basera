# Security

Basera handles reports about people in a vulnerable spot, so privacy problems count as security problems here.

## Reporting a problem

Please do not open a public issue for a security or privacy problem. Use GitHub's private vulnerability report on this repository, under the Security tab. Say what you saw, how to see it again and what it exposes.

## What the project already guards

- No names and no phone numbers are stored for the people reported, for donors, for volunteers or for caretakers.
- A report expires after 48 hours. Its exact pin is seen only by the crew assigned to that stop, and every public view rounds the location to 2 decimals.
- A report photo is saved only after every face in it is found and covered. If the faces cannot be checked the photo is not saved.
- Every API route that changes anything sits behind a Cognito token, with one group per seat.
- Secrets live in SSM Parameter Store or in a local `.env` that is never committed. The backend's AWS user can do only what the handlers do, as written in `infra/lib/host-stack.ts`.
- cdk-nag runs on every synth in CI.
