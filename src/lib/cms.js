import { defaultGalleryPhotos } from '../data/defaultGalleryPhotos';
import { defaultSiteSettings } from '../data/defaultSiteSettings';
import { supabaseCms } from './supabase';

// Bundled MDX fallbacks (eager frontmatter + raw text for accurate reading-time calculation)
const mdxPosts = import.meta.glob('../content/posts/*.mdx', { eager: true });
const mdxRawPosts = import.meta.glob('../content/posts/*.mdx', {
  eager: true,
  query: '?raw',
  import: 'default',
});

let postsCache = null;
let galleryCache = null;
let settingsCache = null;

function stripFrontmatter(raw) {
  if (typeof raw !== 'string') return '';
  return raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '').trim();
}

export function extractYouTubeId(url) {
  const raw = String(url || '').trim();
  if (!raw) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(raw)) return raw;

  try {
    const parsed = new URL(raw);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0] || '';
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }

    if (host.endsWith('youtube.com') || host.endsWith('youtube-nocookie.com')) {
      const vParam = parsed.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) return vParam;

      const segments = parsed.pathname.split('/').filter(Boolean);
      const markerIdx = segments.findIndex((seg) =>
        ['embed', 'live', 'shorts', 'v'].includes(seg.toLowerCase())
      );
      if (markerIdx !== -1 && segments[markerIdx + 1]) {
        const candidate = segments[markerIdx + 1];
        return /^[a-zA-Z0-9_-]{11}$/.test(candidate) ? candidate : null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function estimateReadingTime(text) {
  const clean = String(text || '').replace(/[#>*_`[\]()!-]/g, ' ').trim();
  if (!clean) return 1;
  const words = clean.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function getBundledPosts() {
  return Object.keys(mdxPosts)
    .map((filePath) => {
      const mod = mdxPosts[filePath];
      const fm = mod?.frontmatter || mod?.default?.frontmatter;
      if (!fm) return null;
      const inferredSlug = filePath.split('/').pop().replace('.mdx', '');
      const slug = fm.slug || inferredSlug;
      const rawMarkdown = stripFrontmatter(mdxRawPosts[filePath] || '');
      return {
        slug,
        title: fm.title || inferredSlug,
        excerpt: fm.excerpt || '',
        category: fm.category || 'Sermon Notes',
        mood: fm.mood || 'default',
        tags: Array.isArray(fm.tags) ? fm.tags : fm.tags ? [fm.tags] : [],
        thumbnail: fm.thumbnail || '',
        pinned: Boolean(fm.pinned),
        date: fm.date || '',
        author_name: 'JOHIA Cubao',
        body_markdown: rawMarkdown,
        source: 'bundled',
      };
    })
    .filter(Boolean)
    .sort((a, b) => {
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      const timeA = a.date ? new Date(a.date).getTime() || 0 : 0;
      const timeB = b.date ? new Date(b.date).getTime() || 0 : 0;
      return timeB - timeA;
    });
}

function mapCmsPostRow(row) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt || '',
    category: row.category || 'Sermon Notes',
    mood: row.mood || 'default',
    tags: Array.isArray(row.tags) ? row.tags : [],
    thumbnail: row.thumbnail_url || '',
    pinned: Boolean(row.pinned),
    date: row.published_at || '',
    author_name: row.author_name || 'JOHIA Cubao',
    body_markdown: row.body_markdown || '',
    source: 'cms',
  };
}

export async function fetchCmsPosts() {
  if (postsCache) return postsCache;
  const fallback = getBundledPosts();
  if (!supabaseCms) return fallback;

  try {
    const { data, error } = await supabaseCms
      .from('cms_posts')
      .select(
        'id, slug, title, excerpt, body_markdown, category, mood, tags, thumbnail_url, pinned, published_at, author_name'
      )
      .eq('status', 'published')
      .order('pinned', { ascending: false })
      .order('published_at', { ascending: false });

    if (error || !Array.isArray(data) || data.length === 0) {
      return fallback;
    }

    const mapped = data.map(mapCmsPostRow);
    postsCache = mapped;
    return mapped;
  } catch {
    return fallback;
  }
}

export async function fetchCmsPostBySlug(slug) {
  if (!slug) return null;
  if (postsCache) {
    const hit = postsCache.find((p) => p.slug === slug);
    if (hit) return hit;
  }

  const fallback = getBundledPosts().find((p) => p.slug === slug) || null;
  if (!supabaseCms) return fallback;

  try {
    const { data, error } = await supabaseCms
      .from('cms_posts')
      .select(
        'id, slug, title, excerpt, body_markdown, category, mood, tags, thumbnail_url, pinned, published_at, author_name'
      )
      .eq('slug', slug)
      .eq('status', 'published')
      .maybeSingle();

    if (error || !data) {
      return fallback;
    }
    return mapCmsPostRow(data);
  } catch {
    return fallback;
  }
}

export async function fetchCmsGalleryItems() {
  if (galleryCache) return galleryCache;
  if (!supabaseCms) return defaultGalleryPhotos;

  try {
    const { data, error } = await supabaseCms
      .from('cms_gallery_items')
      .select('id, image_url, alt_text, caption, category, sort_order')
      .eq('is_published', true)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false });

    if (error || !Array.isArray(data) || data.length === 0) {
      return defaultGalleryPhotos;
    }

    const mapped = data.map((row) => ({
      id: row.id,
      src: row.image_url,
      alt: row.alt_text || '',
      caption: row.caption || '',
      category: row.category || 'Community',
    }));
    galleryCache = mapped;
    return mapped;
  } catch {
    return defaultGalleryPhotos;
  }
}

export function mergeSiteSettings(row) {
  if (!row) return defaultSiteSettings;
  const rawLinks = row.links || {};
  return {
    id: 'main',
    spotlight_enabled: Boolean(row.spotlight_enabled),
    spotlight_youtube_url: String(row.spotlight_youtube_url || ''),
    spotlight_title: String(row.spotlight_title || ''),
    spotlight_subtitle: String(row.spotlight_subtitle || ''),
    maintenance_mode: Boolean(row.maintenance_mode),
    maintenance_headline: String(
      row.maintenance_headline || defaultSiteSettings.maintenance_headline
    ),
    maintenance_message: String(
      row.maintenance_message || defaultSiteSettings.maintenance_message
    ),
    links: {
      social: { ...defaultSiteSettings.links.social, ...(rawLinks.social || {}) },
      contact: { ...defaultSiteSettings.links.contact, ...(rawLinks.contact || {}) },
      ministries: { ...defaultSiteSettings.links.ministries, ...(rawLinks.ministries || {}) },
      give: {
        accounts:
          Array.isArray(rawLinks.give?.accounts) && rawLinks.give.accounts.length > 0
            ? rawLinks.give.accounts
            : defaultSiteSettings.links.give.accounts,
      },
    },
  };
}

export async function fetchCmsSiteSettings() {
  if (settingsCache) return settingsCache;
  if (!supabaseCms) return defaultSiteSettings;

  try {
    const { data, error } = await supabaseCms
      .from('cms_site_settings')
      .select(
        'id, spotlight_enabled, spotlight_youtube_url, spotlight_title, spotlight_subtitle, maintenance_mode, maintenance_headline, maintenance_message, links'
      )
      .eq('id', 'main')
      .maybeSingle();

    if (error || !data) {
      return defaultSiteSettings;
    }

    const merged = mergeSiteSettings(data);
    settingsCache = merged;
    return merged;
  } catch {
    return defaultSiteSettings;
  }
}
