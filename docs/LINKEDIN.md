# LinkedIn publishing

You write an article once in the admin panel. From its editor you can publish it to the **portfolio**, to **LinkedIn**, or to **both**.
Each platform gets its own result, so a LinkedIn failure never unpublishes the portfolio article.

## 1. LinkedIn app

The app lives at https://www.linkedin.com/developers/apps.

- **Products:** add _Sign In with LinkedIn using OpenID Connect_ and _Share on LinkedIn_. These grant the scopes `openid profile email w_member_social`.
- **Auth → Authorized redirect URLs:**
  - `http://localhost:4000/linkedin/callback` (development)
  - `https://api.azamjon.io/linkedin/callback` (production)

## 2. API environment (`apps/api/.env`)

| Key                      | Required | Notes                                                                                     |
| ------------------------ | -------- | ----------------------------------------------------------------------------------------- |
| `LINKEDIN_CLIENT_ID`     | yes      | From the app's Auth tab                                                                   |
| `LINKEDIN_CLIENT_SECRET` | yes      | From the app's Auth tab. Never commit it                                                  |
| `LINKEDIN_TOKEN_KEY`     | yes      | Any random string of 32+ characters. It encrypts the stored token (AES-256-GCM)           |
| `LINKEDIN_REDIRECT_URI`  | no       | Default: `APP_URL/linkedin/callback`. Must match one of the app's redirect URLs exactly   |
| `SITE_URL`               | no       | Public site used in post links. Default: `FRONTEND_URL`. Production: `https://azamjon.io` |
| `LINKEDIN_API_VERSION`   | no       | `YYYYMM`, default `202606`. Raise it when LinkedIn retires a version                      |

Generate a token key:

```sh
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

If you change `LINKEDIN_TOKEN_KEY`, the stored token can no longer be read. Connect LinkedIn again afterwards.

## 3. Web environment (`apps/web`)

`SITE_URL` (default `https://azamjon.io`) sets the canonical and `og:url` of `/journal/[slug]`.
Link previews read `og:title`, `og:description` and `og:image` from that page. The page is regenerated every 5 minutes.

## 4. Using it

1. **Admin → Settings → LinkedIn → Connect LinkedIn.** You sign in on LinkedIn and come back to Settings.
2. **Open an article (save it first) → Publishing:**
   1. Choose where it goes: Portfolio, LinkedIn or Both.
   2. Choose the post format:
      - **Link post:** title, excerpt, a link to the article and an article card. The article must be public on the portfolio.
      - **Custom text:** your own text, with the link added at the end.
   3. Add hashtags (default: the article's tags, at most 5).
   4. Check the live preview. The 3000-character limit is counted.
   5. Click **Publish**, then confirm. LinkedIn posts are public immediately.
3. **If the LinkedIn post fails:** the error is shown with **Retry** and **Don't post**. The portfolio article is not affected.
4. **History:** every attempt is logged per article and in Settings.

## 5. How it is protected

- **OAuth:** a random `state` is stored in an httpOnly cookie for 10 minutes and compared in constant time. The connect and callback routes require the admin cookie.
- **Token:** the access token is encrypted in `linkedin_accounts`. It is never sent to the browser.
- **Expiry:** tokens last 60 days and cannot be refreshed. Settings warns 7 days before expiry; reconnect then.
- **No double posts:** an atomic lock moves the article to `PENDING` before calling LinkedIn. A second click gets "already sending". A post that is already `PUBLISHED` is not sent again. A lock older than 2 minutes counts as stuck and may be retried.
- **Statuses:** `DRAFT → PENDING → PUBLISHED | FAILED`, plus `CANCELLED` (Don't post). Editing a cancelled post makes it `DRAFT` again.

## 6. Known limits

- In development the article link is `localhost`, so LinkedIn cannot load its card. Test link previews only after deploy.
- The cover is uploaded to LinkedIn only when the article is not public. Otherwise LinkedIn shows the article card. If the upload fails, the post goes out without the picture.
- Disconnecting revokes the token at LinkedIn (best effort) and deletes it locally.
