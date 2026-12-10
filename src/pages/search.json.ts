import type { APIContext } from 'astro';
import { getCollection } from 'astro:content';
import { sectionName } from '../data/sections';
import { splitPostId } from '../data/posts';

function toPlain(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, ' $1 ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, ' $1 ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[#>*_`~]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function GET(_context: APIContext) {
  const posts = await getCollection('posts');
  const items = posts.map((post) => {
    const { category, slug } = splitPostId(post.id);
    return {
      title: post.data.title,
      description: post.data.description ?? '',
      body: toPlain(post.body ?? ''),
      url: `/${category}/${slug}/`,
      category,
      categoryName: sectionName(category),
      date: post.data.pubDate.toISOString().slice(0, 10),
    };
  });

  return new Response(JSON.stringify(items), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
