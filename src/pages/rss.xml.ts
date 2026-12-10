import rss from '@astrojs/rss';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import type { APIContext } from 'astro';
import { getCollection, render } from 'astro:content';
import { splitPostId } from '../data/posts';

export async function GET(context: APIContext) {
  const site = context.site ?? 'https://www.tobewy.cn';
  const origin = new URL(site).origin;

  const posts = (await getCollection('posts')).sort(
    (a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf(),
  );

  const container = await AstroContainer.create();
  const items = [];

  for (const post of posts) {
    const { category, slug } = splitPostId(post.id);
    const { Content } = await render(post);
    const html = (await container.renderToString(Content)).replace(
      /(\s(?:src|href))="\/(?!\/)/g,
      `$1="${origin}/`,
    );

    items.push({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.pubDate,
      link: `/${category}/${slug}/`,
      content: html,
    });
  }

  return rss({
    title: 'wuyou的秘密基地',
    description: '记录与思考',
    site,
    items,
    customData: `<language>zh-cn</language><image><url>${origin}/avatar.jpg</url><title>wuyou的秘密基地</title><link>${origin}/</link></image>`,
  });
}
