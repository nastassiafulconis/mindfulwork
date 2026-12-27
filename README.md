# MindfulWork

Site of Adélaïde Fulconis (MindfulWork SASU), Paris: a static one-page site (French + English) with a contact form.

- `index.html`: the page (FR/EN toggle, saved in the browser)
- `mentions-legales.html`: legal notice and privacy policy (French)
- `api/contact.js`: Vercel serverless function that emails the contact form via Gmail

## Vercel settings
- Framework preset: **Other** (no build step)
- Environment variables:
  - `GMAIL_USER`: the Gmail address that sends the emails
  - `GMAIL_APP_PASSWORD`: an app password for that account (https://myaccount.google.com/apppasswords)
  - `CONTACT_TO`: who receives the messages (comma-separated), e.g. afmindfulwork@gmail.com
