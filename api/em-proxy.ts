import type { VercelRequest, VercelResponse } from '@vercel/node';

const EM_API_BASE = 'https://api.electricitymaps.com';

function getPath(queryPath: string | string[] | undefined): string {
  if (!queryPath) return '';
  return Array.isArray(queryPath) ? queryPath.join('/') : queryPath;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const token =
    process.env.ELECTRICITY_MAPS_TOKEN ||
    process.env.VITE_ELECTRICITY_MAPS_TOKEN;

  if (!token) {
    return res.status(500).json({
      error: 'Electricity Maps token is not configured on the server.',
    });
  }

  const path = getPath(req.query.path).replace(/^\/+/, '');
  if (!path) {
    return res.status(400).json({ error: 'Missing upstream path.' });
  }

  const upstreamUrl = new URL(`/v3/${path}`, EM_API_BASE);
  for (const [key, value] of Object.entries(req.query)) {
    if (key === 'path' || value == null) continue;
    if (Array.isArray(value)) {
      value.forEach(v => upstreamUrl.searchParams.append(key, v));
    } else {
      upstreamUrl.searchParams.append(key, value);
    }
  }

  const upstream = await fetch(upstreamUrl.toString(), {
    headers: {
      'auth-token': token,
      accept: 'application/json',
    },
  });

  const body = await upstream.text();
  const contentType = upstream.headers.get('content-type');
  if (contentType) res.setHeader('content-type', contentType);
  res.setHeader('cache-control', 'public, s-maxage=60, stale-while-revalidate=120');
  return res.status(upstream.status).send(body);
}
