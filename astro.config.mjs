import { defineConfig } from 'astro/config';
import remarkBreaks from 'remark-breaks';

export default defineConfig({
  site: 'https://tobewy.cn',
  markdown: {
    remarkPlugins: [remarkBreaks],
  },
});
