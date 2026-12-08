import { NextResponse, type NextRequest } from 'next/server';

const NO_INDEX_HEADERS: Record<string, string> = {
  'X-Robots-Tag': 'noindex, nofollow, noarchive, nosnippet, noimageindex',
  'Cache-Control': 'no-store, private',
};

function safeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const bufA = enc.encode(a);
  const bufB = enc.encode(b);
  const len = Math.max(bufA.length, bufB.length);
  let diff = bufA.length ^ bufB.length;
  for (let i = 0; i < len; i++) {
    diff |= (bufA[i] ?? 0) ^ (bufB[i] ?? 0);
  }
  return diff === 0;
}

function withNoIndex(res: NextResponse): NextResponse {
  for (const [k, v] of Object.entries(NO_INDEX_HEADERS)) {
    res.headers.set(k, v);
  }
  return res;
}

export function middleware(req: NextRequest) {
  if (req.nextUrl.pathname.startsWith('/api')) {
    return withNoIndex(NextResponse.next());
  }

  const expectedPass = process.env.INTERNAL_PORTAL_PASSWORD || '';
  if (!expectedPass) {
    return withNoIndex(new NextResponse('Internal access is not configured.', { status: 503 }));
  }

  const expectedUser = process.env.INTERNAL_PORTAL_USER || 'scalifts';
  const authHeader = req.headers.get('authorization') || '';

  if (authHeader.startsWith('Basic ')) {
    try {
      const decoded = atob(authHeader.slice(6).trim());
      const sep = decoded.indexOf(':');
      if (sep !== -1) {
        const user = decoded.slice(0, sep);
        const pass = decoded.slice(sep + 1);
        if (safeEqual(user, expectedUser) && safeEqual(pass, expectedPass)) {
          return withNoIndex(NextResponse.next());
        }
      }
    } catch {
      // Malformed base64 falls through to 401
    }
  }

  const res = new NextResponse('Authentication required.', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="Scalifts Internal", charset="UTF-8"' },
  });
  return withNoIndex(res);
}

export const config = {
  matcher: ['/ops-portal-9k2x/:path*', '/api/:path*'],
};
