import { NextResponse, type NextRequest } from 'next/server';

const backendUrl = process.env.BACKEND_URL || 'http://localhost:4000';

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const country = req.headers.get('x-vercel-ip-country') || req.headers.get('cf-ipcountry') || undefined;
  const city = req.headers.get('x-vercel-ip-city') || undefined;

  try {
    const upstream = await fetch(`${backendUrl}/api/analytics/track`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(req.headers.get('user-agent') ? { 'user-agent': req.headers.get('user-agent')! } : {}),
        ...(req.headers.get('x-forwarded-for') ? { 'x-forwarded-for': req.headers.get('x-forwarded-for')! } : {}),
      },
      body: JSON.stringify({
        ...body,
        ...(country ? { country } : {}),
        ...(city ? { city } : {}),
      }),
    });
    return NextResponse.json({ ok: upstream.ok }, { status: upstream.status });
  } catch {
    return NextResponse.json({ ok: false }, { status: 202 });
  }
}
