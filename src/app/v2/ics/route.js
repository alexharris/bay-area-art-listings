// Serves one .ics file, looked up by slug or id so only real listings can be served.
//   /v2/ics?show=<slug>&date=opening|closing|run
//   /v2/ics?event=<_id>
// Linking straight to a text/calendar response (rather than building a file in the
// browser) is what makes iOS open its "Add to Calendar" sheet.
import { getV2Show, getV2Events, getV2Locations } from "../lib/data";
import { exhibitionOptions, eventOptions, icsFile } from "../lib/calendar";

const withAddress = (name, address) => (name && address ? `${name}, ${address}` : name || address || "");

export async function GET(request) {
  const params = request.nextUrl.searchParams;
  let entry = null;
  let uid = null;

  if (params.get("show")) {
    const show = await getV2Show(params.get("show"));
    const option = show && exhibitionOptions(show).find((o) => o.key === params.get("date"));
    if (option) {
      entry = { ...option, location: withAddress(show.locationName, show.venue?.address) };
      uid = `${show._id}-${option.key}`;
    }
  } else if (params.get("event")) {
    const [events, locations] = await Promise.all([getV2Events(), getV2Locations()]);
    const event = events.find((e) => e._id === params.get("event"));
    if (event) {
      const venue = locations.find((l) => l.name === event.locationName);
      entry = { ...eventOptions(event)[0], location: withAddress(event.locationName, venue?.address) };
      uid = event._id;
    }
  }

  if (!entry) return new Response("Not found", { status: 404 });

  const filename = `${entry.title.replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-").slice(0, 60) || "event"}.ics`;
  return new Response(icsFile({ ...entry, uid }), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "public, max-age=300",
    },
  });
}
