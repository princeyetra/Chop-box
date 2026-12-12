type UnsplashPhotoResult = {
  id: string;
  alt_description: string | null;
  urls: {
    small: string;
    regular: string;
  };
};

type UnsplashSearchResponse = {
  results?: UnsplashPhotoResult[];
};

export async function GET(request: Request): Promise<Response> {
  const query = new URL(request.url).searchParams.get('q')?.trim();
  if (!query) {
    return Response.json({ error: 'Enter a dish name to search for photos.' }, { status: 400 });
  }
  if (query.length > 100) {
    return Response.json({ error: 'Dish name must be 100 characters or fewer.' }, { status: 400 });
  }

  const accessKey = process.env.UNSPLASH_ACCESS_KEY;
  if (!accessKey) {
    return Response.json({ error: 'Photo search is not configured on this server.' }, { status: 503 });
  }

  const endpoint = new URL('https://api.unsplash.com/search/photos');
  endpoint.searchParams.set('query', `${query} food`);
  endpoint.searchParams.set('per_page', '6');
  endpoint.searchParams.set('orientation', 'squarish');

  try {
    const response = await fetch(endpoint, {
      headers: {
        Authorization: `Client-ID ${accessKey}`,
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    if (!response.ok) {
      return Response.json(
        { error: 'Unsplash photo search is temporarily unavailable.' },
        { status: response.status === 429 ? 429 : 502 },
      );
    }

    const result = await response.json() as UnsplashSearchResponse;
    const photos = (result.results || [])
      .filter((photo) => photo.id && photo.urls?.small && photo.urls?.regular)
      .slice(0, 6)
      .map((photo) => ({
        id: photo.id,
        thumb: photo.urls.small,
        full: photo.urls.regular,
        alt: photo.alt_description || '',
      }));

    return Response.json(photos, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json(
      { error: 'Could not reach Unsplash. Please try again.' },
      { status: 502 },
    );
  }
}
