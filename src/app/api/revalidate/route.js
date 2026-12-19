import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { parseBody } from 'next-sanity/webhook';

// Called by a Sanity webhook when a document is published, so the homepage (a cached
// page that otherwise rebuilds only nightly, see /api/cron/rebuild) shows the change.
// The webhook signs each call with SANITY_REVALIDATE_SECRET; unsigned calls are refused,
// since every rebuild stores a new ~3.6 MB copy of the page (Vercel ISR writes).
export async function POST(req) {
  const secret = process.env.SANITY_REVALIDATE_SECRET;
  if (!secret) {
    return NextResponse.json({ message: 'SANITY_REVALIDATE_SECRET is not set' }, { status: 500 });
  }

  try {
    // Also waits a moment so the published change is readable before the page rebuilds
    const { isValidSignature, body } = await parseBody(req, secret);
    if (!isValidSignature) {
      return NextResponse.json({ message: 'Invalid signature' }, { status: 401 });
    }

    revalidatePath('/');
    return NextResponse.json({ revalidated: ['/'], type: body?._type ?? null, now: Date.now() });
  } catch (err) {
    console.error('Revalidate webhook failed:', err);
    return NextResponse.json({ message: 'Error revalidating' }, { status: 500 });
  }
}
