export interface PostPath {
  category: string;
  slug: string;
}

export function splitPostId(id: string): PostPath {
  const parts = id.split('/');
  if (parts.length === 1) return { category: 'blog', slug: parts[0] };
  return { category: parts[0], slug: parts.slice(1).join('/') };
}
