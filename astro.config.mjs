import { defineConfig } from 'astro/config';
import remarkBreaks from 'remark-breaks';

function rehypeLazyImages() {
  return (tree) => {
    const walk = (node) => {
      if (node.type === 'element' && node.tagName === 'img') {
        node.properties = node.properties || {};
        if (node.properties.loading == null) node.properties.loading = 'lazy';
        if (node.properties.decoding == null) node.properties.decoding = 'async';
      }
      if (node.children) node.children.forEach(walk);
    };
    walk(tree);
  };
}

export default defineConfig({
  site: 'https://www.tobewy.cn',
  build: { inlineStylesheets: 'always' },
  markdown: {
    remarkPlugins: [remarkBreaks],
    rehypePlugins: [rehypeLazyImages],
  },
});
