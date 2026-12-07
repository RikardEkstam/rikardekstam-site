# Production smoke and rollback

Manual checks only. This does not add a monitor, alert, analytics, telemetry,
repository setting, or production change.

## After an approved deployment

1. Note the rollout time, deployment ID or immutable URL, exact commit and
   previous known-good deployment. Confirm which deployment the custom domain
   serves; a dashboard status alone is not proof.
2. Run the following from the checkout. Each of the three HTTPS GET requests
   has a ten-second timeout. The homepage, Homelab hub, and network article
   must each return HTTP 200 and show the expected main content.

       node scripts/check-production-smoke.mjs

3. At a mobile width around 390px, navigate from Home to Projects, Homelab and
   the network article. Verify the About contact links go to the agreed company
   domains. Investigate partner-domain failures separately; the script only
   checks site-owned pages.

## Failure threshold

Record the failing URL, expected and actual symptom, UTC time and deployment ID
without capturing response bodies. Repeat the check once after two minutes,
ideally from a second connection if the failure looks network-related. Escalate
if the same checkpoint fails both times. Handle safety or privacy incidents
immediately through the existing review process rather than waiting for the
retry. If only the custom domain fails, investigate routing before proposing a
rollback.

## Manual rollback proposal

- Compare the current deployment with the previous immutable one. Give the
  owner the affected paths, evidence, proposed known-good commit or deployment,
  and which recent changes a rollback would remove.
- Obtain explicit production approval. Only then may an authorized person
  use the hosting dashboard's production rollback mechanism. If unavailable,
  agree on a reviewed revert and redeployment rather than forcing a push.
- Re-run the public smoke check and mobile click-through. Record the deployment,
  time and checks. If the checkpoint still fails, escalate rather than repeatedly
  rolling back.

To check the script without contacting the live site:

    node --test tests/production-smoke.test.mjs
