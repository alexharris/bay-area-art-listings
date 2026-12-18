// The phone art line. Twilio calls this when someone dials the number, and again after each
// keypress. Callers enter a zip code (or star for anywhere) and hear one open show at a time:
// 1 to hear its description, 2 for another show, 3 to repeat, star for a new zip.
//
// No state is stored: each step's zip and position travel in the action URLs, and the show
// order is rebuilt from a seed made from Twilio's CallSid, so it stays the same within a call.
// Setup notes: docs/phone-line.md
import { AsyncLocalStorage } from "node:async_hooks";
import { getPhoneShows, ZIP_COUNTIES } from "@/lib/phone/data";
import { nowPT } from "@/lib/phone/hours";
import { buildPlaylist, zipCenter } from "@/lib/phone/playlist";
import { describeShow, spokenDescription, spokenTitle, spokenZip } from "@/lib/phone/speech";
import { gather, hangup, isFromTwilio, pause, redirect, say, twiml } from "@/lib/phone/twilio";

export const dynamic = "force-dynamic";

const PATH = "/api/phone";

// Query parameters carried from the first request into every later step's URL. Vercel
// preview deployments behind Deployment Protection need ?x-vercel-protection-bypass=<secret>
// on each request, and Twilio only knows the URLs this route hands it.
const KEPT_PARAMS = ["x-vercel-protection-bypass"];
const kept = new AsyncLocalStorage();
const url = (params) => `${PATH}?${new URLSearchParams({ ...params, ...kept.getStore() })}`;

const GOODBYE = [say("Thanks for calling Art Board. Goodbye."), hangup()];
const MENU_PROMPT =
  "Press 1 to hear more about this show, 2 for another show, 3 to hear it again, or star for a new zip code.";

function askForZip(tries) {
  const prompt =
    tries === 0
      ? "Welcome to the Art Board phone line. Enter your five-digit zip code to hear an art show near you, or press star for anywhere in the Bay Area."
      : "Enter a five-digit zip code, or press star for anywhere in the Bay Area.";
  return twiml(
    gather({ numDigits: 5, timeout: 6, finishOnKey: "#", action: url({ step: "zip" }) }, say(prompt)),
    // Reached only if the caller entered nothing
    ...(tries < 2 ? [say("Sorry, I didn't get that."), redirect(url({ step: "start", t: tries + 1 }))] : GOODBYE)
  );
}

// After a description, "hear more" would just repeat it, so the prompt leaves it out. The
// keys mean the same thing either way; m=1 in the URL keeps the shorter prompt if the menu
// is offered again after silence or a wrong key.
const AFTER_MORE_PROMPT = "Press 2 for another show, 3 to hear the show's details again, or star for a new zip code.";

// The menu, listening for a key while `spoken` (the show or its description) and then the
// prompt play. Anything inside the Gather can be interrupted, so callers who know the keys
// can press 2 to skip a show, or 1 for its description, without waiting for the prompt.
function menu(zip, i, { tries = 0, afterMore = false, spoken = [] } = {}) {
  const m = afterMore ? { m: 1 } : {};
  return [
    gather(
      { numDigits: 1, timeout: 6, action: url({ step: "menu", zip, i, ...m }) },
      ...spoken,
      say(afterMore ? AFTER_MORE_PROMPT : MENU_PROMPT)
    ),
    redirect(url({ step: "menu", zip, i, ...m, t: tries + 1 })),
  ];
}

// Says show number i of the caller's playlist, or with `more`, that show's description
async function showStep({ zip, i, callSid, lead = "", more = false }) {
  const shows = await getPhoneShows();
  const now = nowPT();
  let center = zip === "any" ? null : zipCenter(zip, shows, ZIP_COUNTIES);
  let intro = lead;
  if (zip !== "any" && !center) {
    // Said in place of the usual "Here's a show..." intro below
    intro += "That zip code is outside our area, so here's a show from anywhere in the Bay Area. ";
    lead = intro;
    zip = "any";
  }

  const playlist = buildPlaylist(shows, {
    zip: zip === "any" ? null : zip,
    center,
    now,
    seed: `${callSid}:${zip}:${now.ymd}`,
  });
  if (!playlist.items.length) {
    return twiml(say(`${intro}Sorry, we don't have any shows open today or tomorrow.`), ...GOODBYE);
  }

  const count = playlist.items.length;
  const index = i % count;
  if (more) {
    const item = playlist.items[index];
    const description = spokenDescription(item.description);
    const text = description
      ? `More about ${spokenTitle(item.title)}. ${description}`
      : "Sorry, we don't have any more about this show.";
    return twiml(...menu(zip, index, { afterMore: true, spoken: [say(text), pause(1)] }));
  }

  if (i >= count) intro += "That's every show we have. Starting again from the top. ";
  if (i === 0 && !lead) {
    const near = zip === "any" ? "in the Bay Area" : `near ${spokenZip(zip)}`;
    intro +=
      playlist.when === "today"
        ? `Here's a show open today ${near}. `
        : `Nothing ${near} is open the rest of today, so here's a show open tomorrow. `;
  }

  const text = describeShow(playlist.items[index], { when: playlist.when, day: playlist.day, nowMinutes: now.minutes });
  return twiml(...menu(zip, index, { spoken: [say(intro + text), pause(1)] }));
}

async function handle(request) {
  const params = Object.fromEntries((await request.formData()).entries());

  // Only Twilio may call this: it costs money per call and reads out our data
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (token ? !isFromTwilio(request, params, token) : process.env.NODE_ENV === "production") {
    return new Response("Forbidden", { status: 403 });
  }

  const query = new URL(request.url).searchParams;
  const step = query.get("step") ?? "start";
  const tries = Number(query.get("t") ?? 0);
  const zip = query.get("zip");
  const i = Number(query.get("i") ?? 0);
  const digits = params.Digits ?? "";
  const callSid = params.CallSid ?? "test";

  if (step === "zip") {
    if (digits.includes("*")) return showStep({ zip: "any", i: 0, callSid });
    if (/^\d{5}$/.test(digits)) return showStep({ zip: digits, i: 0, callSid });
    return twiml(say("Sorry, that didn't look like a zip code."), redirect(url({ step: "start", t: 1 })));
  }

  if (step === "menu" && zip) {
    if (digits === "1") return showStep({ zip, i, callSid, more: true });
    if (digits === "2") return showStep({ zip, i: i + 1, callSid });
    if (digits === "3") return showStep({ zip, i, callSid, lead: "Again. " });
    if (digits === "*") return askForZip(1);
    // No key, or a key we don't use: offer the menu again, then say goodbye
    if (tries >= 2) return twiml(...GOODBYE);
    const afterMore = query.get("m") === "1";
    const sorry = digits ? [say("Sorry, that's not an option.")] : [];
    return twiml(...menu(zip, i, { tries, afterMore, spoken: sorry }));
  }

  return askForZip(Math.min(tries, 2));
}

export async function POST(request) {
  const query = new URL(request.url).searchParams;
  const keep = Object.fromEntries(KEPT_PARAMS.filter((k) => query.has(k)).map((k) => [k, query.get(k)]));
  try {
    return await kept.run(keep, () => handle(request));
  } catch (error) {
    console.error("Phone line failed:", error);
    return twiml(say("Sorry, Art Board phone line is having trouble right now. Please try again later."), hangup());
  }
}
