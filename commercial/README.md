# PiggySteps — commercial MVP
Existing ChatGPT-hosted private site continues to use device-local storage. This directory prepares the separate standalone commercial edition: Supabase Auth + Postgres, Cloudflare Pages static deployment. Do not publish the existing private Site publicly or enable a second authentication stack within it.
 
## Provisioning
1. Create a Supabase project. Share its project URL and publishable key (never an admin/service-role key). Apply the SQL migration on a fresh project and confirm it succeeds.
2. Enable email/password with email verification. Configure password reset, email confirmation, and a production SMTP sender. Enable Google as a provider using the Google Cloud OAuth web client; put the Google client secret only in the Supabase dashboard. Register Supabase's callback URL at Google. Set the Cloudflare Pages origin as the Supabase Site URL and allow the exact callback URL.
3. Build standalone using npm install and npm run build from this directory; deploy the dist output on Cloudflare Pages. Configure VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY. Only public credentials belong in the front-end. Cloudflare Pages build command: npm run build (with this directory as root, retaining parent dist sources).
4. Before accepting real user data: test email confirmation, Google, reset, signout and two independent accounts; verify RLS rejects anonymous and cross-account reads/writes; verify family invitation only works for the verified intended email; test conflict handling from two devices, delete account and privacy disclosures. No paid subscriptions or bank links are activated.

## Data model
Personal plans are preserved in their versioned state document, including marks, opening balance, limits, and actuals. Conditional revision updates prevent silent conflicting writes. Family goals have independent membership, per-member contributions, and seven-day single-use email-bound invitations. Family totals are separate from personal plan totals to avoid double counting. 
