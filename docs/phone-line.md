# Phone Art Line

People call a phone number, enter a zip code, and hear one art show open near them. They press **1** to hear the show's description, **2** for another show, **3** to hear it again, or **star** for a new zip code. The keys work while a show or description is still being read, so callers can press 2 to skip ahead without waiting for the menu. The prompt doesn't mention this. Pressing star instead of a zip plays shows from anywhere in the Bay Area.

## How it works

Twilio answers the call and asks this app what to say. The app answers at `/api/phone` (`src/app/api/phone/route.js`) with TwiML, Twilio's XML for "say this, then listen for keys." After each keypress Twilio asks again, and the next step's details (zip code, which show) travel in the URL, so nothing is stored.

- **Which shows:** the site's current listings (`getListings`), filtered to shows on view today at venues open for at least another half hour. If none of those is in the caller's zip or within 5 miles (`NEARBY_MILES` in `playlist.js`), the call plays tomorrow's shows instead: nearby galleries tomorrow are more useful than a show across the Bay tonight. Today's list still includes farther shows, after the nearby ones. If nothing at all is open tomorrow, it plays tonight's farther shows.
- **Order:** venues sorted by distance, with venues in the caller's own zip counted as nearest, then shuffled in groups of seven (`SHUFFLE_GROUP` in `playlist.js`). The first show comes from one of the seven nearest venues, the next six from the rest of those seven, then the next seven, and so on. Each call gets its own shuffle, seeded from Twilio's call ID, so repeat callers hear different shows and pressing 2 never repeats a show within a call. Each venue gets one show before any venue gets a second.
- **Where a zip is:** the middle of the venues in that zip or, for zips with no venues, the middle of that county's venues. That's approximate for some zips. A table of zip centroids, such as the Census Bureau's free ZCTA gazetteer, would make distances more accurate.
- **Hours:** `src/lib/phone/hours.js` reads venue hours strings ("11:00 AM – 6:00 PM", "10AM - 5PM", "Closed"). Venues marked "By appointment", "Check with venue", or with unreadable hours are skipped.
- **Speech:** `src/lib/phone/speech.js` reads addresses aloud ("W Grand Ave" becomes "West Grand Avenue") and swaps "|" and "/" in titles for pauses.

Holiday closures aren't known. Venue hours are weekly, so on a holiday the line may call a closed venue open.

## Security

Only Twilio may call the route. Every request is checked against Twilio's signature (`X-Twilio-Signature`), using `TWILIO_AUTH_TOKEN`. In production, requests are refused if the token isn't set. In local development without a token, the check is skipped.

The signature covers the exact URL Twilio called. If the app is behind a proxy that changes the URL, set `PHONE_PUBLIC_BASE_URL` to the public address, for example `https://artboard.example.com`.

## Environment variables

- `TWILIO_ACCOUNT_SID`: the Twilio account ID. Only test scripts use it.
- `TWILIO_AUTH_TOKEN`: used to check that requests come from Twilio. Required in production.
- `PHONE_PUBLIC_BASE_URL` (optional): the public base URL, if signature checks fail behind a proxy.

## Connecting a phone number

1. In the Twilio console, open **Phone Numbers → Manage → Active numbers** and click the number.
2. Under **Voice Configuration → A call comes in**, choose **Webhook**, enter `https://<your site>/api/phone`, and choose **HTTP POST**.
3. Save, then call the number.

Twilio has to reach the app over the internet, so a local `localhost` server needs a tunnel, such as ngrok or cloudflared.

### Testing on a Vercel preview

Preview deployments usually sit behind Vercel's Deployment Protection, which would block Twilio. To let Twilio through:

1. In Vercel, open the project's **Settings → Deployment Protection** and create a **Protection Bypass for Automation** secret.
2. Make sure `TWILIO_AUTH_TOKEN` is set for the **Preview** environment under **Settings → Environment Variables**, then redeploy. Without it, the route refuses every request.
3. In Twilio, set the number's webhook to `https://<preview URL>/api/phone?x-vercel-protection-bypass=<secret>`.

The route copies `x-vercel-protection-bypass` into every follow-up URL it gives Twilio, so later keypresses get through too. The secret then appears in Twilio's call logs, so regenerate it if those logs are shared. For production, point the webhook at the production domain without the secret.

If a call fails, check **Monitor → Logs → Calls** in the Twilio console, which shows each request Twilio made and the reply.

## Costs

The default `<Say>` voice is used. Twilio charges per minute for incoming calls, plus a monthly fee for the number. Check Twilio's current pricing before choosing other voices, which may cost extra.
