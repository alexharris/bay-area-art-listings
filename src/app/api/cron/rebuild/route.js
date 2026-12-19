import { revalidatePath, revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { V2_DATA_TAG } from '../../../v2/lib/data';

// Nightly rebuild of the homepage and the v2 pages (vercel.json: 08:05 UTC, just after
// midnight Pacific). Parts of them depend on the date, not on edits: "On view today"
// (show dates and the venue's hours for the day), and which shows have ended.
// Publishing also rebuilds them, via the Sanity webhook at /api/revalidate.
// Vercel sends CRON_SECRET as a bearer token; anything else is refused, since every
// rebuild stores a new ~3.6 MB copy of the page (Vercel ISR writes).
export async function GET(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  revalidatePath('/');
  // v2: its cached data, and every page built from it
  revalidateTag(V2_DATA_TAG);
  return NextResponse.json({ revalidated: ['/', V2_DATA_TAG], now: Date.now() });
}
