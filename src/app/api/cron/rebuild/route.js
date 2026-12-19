import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';

// Nightly homepage rebuild (vercel.json: 08:05 UTC, just after midnight Pacific). Parts
// of the page depend on the date, not on edits: "On view today" (show dates and the
// venue's hours for the day), and which shows have ended. Publishing also rebuilds it,
// via the Sanity webhook at /api/revalidate.
// Vercel sends CRON_SECRET as a bearer token; anything else is refused, since every
// rebuild stores a new ~3.6 MB copy of the page (Vercel ISR writes).
export async function GET(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  revalidatePath('/');
  return NextResponse.json({ revalidated: ['/'], now: Date.now() });
}
