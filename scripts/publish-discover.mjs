import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { validatePresentation } from '../src/discover-config.js';

// Older clients know placements and schedules, but ignore enabled switches.
// Only change the built feed. The editor must retain every post in the source.
export function publishedSettings(source) {
  const config = validatePresentation(source);
  const posts = [];
  for (const post of source.posts) {
    if (config.featuredEnabled && post.enabled !== false) {
      posts.push(post);
    } else if (post.id === 'gamechangers-ai-christmas-light-show-2026' && post.target.type === 'url') {
      // The song picker recovers its invitation by ID when a browser loses
      // the link fragment. Keep just the lookup, with no card or placement.
      posts.push({ id: post.id, target: post.target, enabled: false, placements: [] });
    }
  }
  return { ...source, posts };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const path = new URL('../dist/featured-posts.json', import.meta.url);
  const source = JSON.parse(readFileSync(path, 'utf8'));
  const published = publishedSettings(source);
  if (published.posts.length !== source.posts.length || published.posts.some((post, i) => post !== source.posts[i])) {
    writeFileSync(path, JSON.stringify(published, null, 2) + '\n');
  }
}
