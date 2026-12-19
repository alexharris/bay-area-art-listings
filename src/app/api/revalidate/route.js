import { revalidatePath, revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { V2_DATA_TAG } from '../../v2/lib/data';
import { parseBody } from 'next-sanity/webhook';

// Called by a Sanity webhook when a document is published, so the homepage and the v2
// pages (cached, otherwise rebuilt only nightly: see /api/cron/rebuild) show the change.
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
  // v2: its cached data, and every page built from it
  revalidateTag(V2_DATA_TAG);
    return NextResponse.json({ revalidated: ['/', V2_DATA_TAG], type: body?._type ?? null, now: Date.now() });
  } catch (err) {
    console.error('Revalidate webhook failed:', err);
    return NextResponse.json({ message: 'Error revalidating' }, { status: 500 });
  }
}
