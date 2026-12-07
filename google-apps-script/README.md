# Chadwick contact email setup

The form sends name, email, phone, selected service, message and consent versions to `Code.gs`, which emails **rozelramos17@gmail.com** for testing. The recipient is fixed on the server. Existing public Chadwick email links retain the company's address.

The owner email uses Chadwick's navy, amber and cream colors, a service badge, Toronto receipt time, inquiry reference, contact details, travel message, consent record and a **Reply to guest** button. The inbox Reply action also addresses the guest. A plain-text alternative is included.

The client also receives a separate branded **We received your inquiry** confirmation at the email address entered on the form. It greets them by name, confirms their service and reference, explains that the team will follow up, and provides a **Reply to our team** button. It does not confirm a booking or promise a response deadline. Replies go to `CONTACT_CONFIG.recipient` (currently the testing inbox). Each submission uses quota for two email recipients. If the owner notification succeeds but client confirmation fails, the submission remains accepted; a retry with the same request ID retries only the client receipt.

## Update the existing deployment

Replace the entire code in your existing Apps Script project with the updated `Code.gs`. Save, then choose **Deploy → Manage deployments → Edit → New version → Deploy**. Keep the same deployment so the website URL stays connected. Updating local files does not update the Google-hosted script. Submit a new test inquiry after deployment and check both the owner notification and client confirmation, including Spam.

## Authorize and deploy

1. Open [Google Apps Script](https://script.google.com/) using the Google account that should send notifications. Create a project named **Chadwick Contact Inquiries**.
2. Replace the default `Code.gs` with this folder's `Code.gs` and save.
3. Select **sendTestEmail** and click **Run**. Review and grant email permission to your own script. This sends one clearly marked sample to **rozelramos17@gmail.com**. Check the inbox and Spam folder to review the actual email.
4. Choose **Deploy → New deployment → Web app**. Set **Execute as: Me** and **Who has access: Anyone**. Deploy. If a Workspace administrator disables public deployment, use an account that permits it.
5. Copy the web app URL ending in **/exec**. Do not use the editor or `/dev` URL.
6. Create `.env.local` in the website root:

   ```dotenv
   VITE_GOOGLE_SCRIPT_URL=https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec
   ```

7. Restart Vite. For hosting, set the same variable in the build environment and rebuild using `npm run build`. The URL is public, not a secret.

The sender is the Google account authorizing the script, with display name **Chadwick Website Inquiries**. It does not impersonate the company's Gmail account.

## Verify the complete connection

Open Contact, enter your own details, select a service, add a clearly marked test message, accept the terms/privacy checkbox and submit. Confirm the success dialog and the matching email in **rozelramos17@gmail.com**. Check the mobile layout and reply action.

Success is displayed only after `{ "ok": true }` following MailApp acceptance; this does not guarantee inbox placement. On failure the form retains its contents and offers a Gmail draft. Check Apps Script **Executions**, deployment access, the `/exec` URL, mail quota and Spam before retrying. A timeout can occur after email acceptance.

The URL-encoded POST has no custom headers. Fetch follows Google's ContentService redirect to `script.googleusercontent.com`. Do not switch to `mode: "no-cors"`: its unreadable response cannot confirm acceptance. Verify delivery from the deployed site's browser because account access policies or hosting policies can affect requests.

## Going live

- Set `CONTACT_CONFIG.recipient` to the owner's approved inbox when testing is finished.
- After script changes, use **Deploy → Manage deployments → Edit → New version → Deploy**. Saving alone does not update a deployment. Keeping the deployment preserves the URL.
- If `inquiryOptions` in `src/data.ts` changes, also update `CONTACT_CONFIG.services`.
- Required fields, length limits, service selection, consent and the hidden bot field are checked on the server. The same email is limited to one inquiry per minute. Successful request IDs are cached for up to six hours to reduce retry duplicates. Google may evict cache entries early; deduplication is not permanent.
- This public endpoint has basic abuse controls, not authentication or CAPTCHA. Varying email addresses can bypass its limiter. Google mail quotas apply; monitor executions/quota when public. A browser API key would not protect a public endpoint.
- No spreadsheet/database is required. Message content goes to the inbox and is not written to execution logs. Short-lived cache entries store hashes rather than message bodies.

## Local checks

Run `node scripts/test-contact.mjs` for server validation, escaping, fixed-recipient, Reply-To, retry, quota and browser acceptance/failure checks with mocked Google services and intercepted requests. No real email is sent. The generated `email-preview.html` and `client-email-preview.html` show both renderers locally. **sendTestEmail** checks the owner design in the real inbox; **sendTestClientEmail** checks the client design, also addressed to the testing inbox.

Google references: [web app deployment](https://developers.google.com/apps-script/guides/web), [ContentService redirects](https://developers.google.com/apps-script/guides/content#redirects), [MailApp HTML body and Reply-To](https://developers.google.com/apps-script/reference/mail/mail-app).
