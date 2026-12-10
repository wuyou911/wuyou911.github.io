import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getCollection } from 'astro:content';
import { splitPostId } from '../data/posts';

export async function GET(context: APIContext) {
  const posts = (await getCollection('posts')).sort(
    (a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf(),
  );

  return rss({
    title: 'wuyou的秘密基地',
    description: '记录与思考',
    site: context.site ?? 'https://www.tobewy.cn',
    items: posts.map((post) => {
      const { category, slug } = splitPostId(post.id);
      return {
        title: post.data.title,
        description: post.data.description,
        pubDate: post.data.pubDate,
        link: `/${category}/${slug}/`,
      };
    }),
    customData: '<language>zh-cn</language>',
  });
}
