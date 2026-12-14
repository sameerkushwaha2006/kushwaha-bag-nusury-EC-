const apiBase = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

export async function getCatalog(path, signal) {
  const response = await fetch(`${apiBase}${path}`, { credentials: 'omit', signal });
  if (!response.ok) throw new Error('Could not load the product catalog');
  return response.json();
}
