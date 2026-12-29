import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const webRoot = path.resolve(__dirname, '..');
const postsDir = path.join(webRoot, 'src', 'content', 'posts');
const galleryDataPath = path.join(webRoot, 'src', 'data', 'defaultGalleryPhotos.js');
const outputSqlPath = path.resolve(
  webRoot,
  '..',
  '..',
  'johia-backend',
  'johia-database',
  'supabase',
  'seed_cms.sql'
);

const ALLOWED_CATEGORIES = new Set(['Sermon Notes', 'Events', 'Devotionals', 'Journals']);
const ALLOWED_MOODS = new Set(['joy', 'peace', 'fire', 'reflection', 'default']);
const ALLOWED_GALLERY_CATEGORIES = new Set(['Sundays', 'Community', 'Events']);

function sqlStr(value) {
  if (value === null || value === undefined) return "''";
  return `'${String(value).replace(/\r\n/g, '\n').replace(/'/g, "''")}'`;
}

function sqlTextArray(values) {
  if (!Array.isArray(values) || values.length === 0) {
    return "ARRAY[]::text[]";
  }
  return `ARRAY[${values.map((v) => sqlStr(v)).join(', ')}]::text[]`;
}

function parseFrontmatterAndBody(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) {
    return { fm: {}, body: raw.trim() };
  }
  const fmBlock = match[1];
  const body = match[2].trim();
  const fm = {};

  for (const line of fmBlock.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx === -1) continue;
    const key = trimmed.slice(0, colonIdx).trim();
    let val = trimmed.slice(colonIdx + 1).trim();

    if (val === 'true') {
      fm[key] = true;
    } else if (val === 'false') {
      fm[key] = false;
    } else if (val.startsWith('[') && val.endsWith(']')) {
      try {
        fm[key] = JSON.parse(val);
      } catch {
        fm[key] = val
          .slice(1, -1)
          .split(',')
          .map((item) => item.trim().replace(/^["']|["']$/g, ''))
          .filter(Boolean);
      }
    } else if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      fm[key] = val.slice(1, -1).replace(/\\"/g, '"');
    } else {
      fm[key] = val;
    }
  }

  return { fm, body };
}

function normalizeSlug(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function toTimestamptz(dateStr) {
  const s = String(dateStr || '').trim();
  if (!s) return '2026-01-01T00:00:00Z';
  if (s.includes('T')) return s;
  return `${s}T02:00:00Z`;
}

function extractGalleryPhotos(gallerySource) {
  const arrayMatch = gallerySource.match(/export\s+const\s+defaultGalleryPhotos\s*=\s*\[([\s\S]*?)\];/);
  if (!arrayMatch) {
    throw new Error('Could not locate defaultGalleryPhotos array in src/data/defaultGalleryPhotos.js');
  }
  const body = arrayMatch[1];
  const itemRegex = /\{\s*src:\s*"([^"]+)"\s*,\s*category:\s*"([^"]+)"\s*,\s*alt:\s*"([^"]*)"(?:\s*,\s*caption:\s*"([^"]*)")?\s*\}/g;
  const photos = [];
  let m;
  while ((m = itemRegex.exec(body)) !== null) {
    photos.push({
      image_url: m[1],
      category: ALLOWED_GALLERY_CATEGORIES.has(m[2]) ? m[2] : 'Community',
      alt_text: m[3],
      caption: m[4] || '',
    });
  }
  return photos;
}

const DEFAULT_LINKS = {
  social: {
    facebook: 'https://facebook.com/johiacubaoph',
    facebookHandle: '@johiacubaoph',
    instagram: 'https://www.instagram.com/johiacubao',
    instagramHandle: '@johiacubao',
    youtube: 'https://youtube.com/@JOHIA_Cubao',
    youtubeHandle: '@JOHIA_Cubao',
    wildfireFacebook: 'https://www.facebook.com/WildfireJOHIA',
    wildfireHandle: '@WildfireJOHIA',
    lincFacebook: 'https://www.facebook.com/linc.johia',
    lincHandle: '@linc.johia',
  },
  contact: {
    email: 'johiacubao.info@gmail.com',
    phone: '270018356',
    address: '#15 Cambridge St. Cubao, Quezon City, Philippines',
    officeHours: 'Tuesdays to Thursdays (9AM to 6PM)',
    serviceSchedule: 'Sundays, 10AM',
  },
  ministries: {
    joinGroupUrl: 'https://forms.gle/m7bG335UM4sdxx5V9',
    volunteerFormUrl: 'https://forms.gle/2fQkXUqxVWYwbfv98',
    techPortalUrl: 'https://tech.johiacubao.com/',
    creativesPortalUrl: 'https://creatives.johiacubao.com/',
  },
  give: {
    accounts: [
      {
        id: 'tithes-current',
        title: 'Tithes & Offerings',
        badge: 'Current Account',
        currency: 'PHP',
        desc: 'Support our ongoing ministry, Sunday gatherings, and general operations.',
        bank: 'BPI',
        accountName: 'Jesus Our Hope International Assemblies',
        accountType: 'Current Account',
        accountNumber: '0120-1245-28',
        rawNumber: '0120124528',
      },
      {
        id: 'tugon-ng-puso',
        title: 'Tugon ng Puso',
        badge: 'Youth Scholars',
        currency: 'PHP',
        desc: 'Our scholarship fund dedicated to empowering deserving youth scholars through tuition assistance and mentorship.',
        bank: 'BPI',
        accountName: 'Jesus Our Hope International Assemblies',
        accountType: 'Savings Account',
        accountNumber: '0123-4711-48',
        rawNumber: '0123471148',
      },
      {
        id: 'tithes-dollar',
        title: 'Tithes & Offerings',
        badge: 'Dollar Account',
        currency: 'USD',
        desc: 'For global mission partners, overseas members, and international supporters giving in US Dollars.',
        bank: 'BPI',
        accountName: 'Jesus Our Hope International Assemblies',
        accountType: 'Dollar Account',
        accountNumber: '0124-0324-07',
        rawNumber: '0124032407',
      },
    ],
  },
};

function main() {
  const mdxFiles = fs
    .readdirSync(postsDir)
    .filter((f) => f.endsWith('.mdx'))
    .sort((a, b) => a.localeCompare(b));

  const posts = mdxFiles.map((file) => {
    const raw = fs.readFileSync(path.join(postsDir, file), 'utf-8');
    const { fm, body } = parseFrontmatterAndBody(raw);
    const inferredSlug = file.replace(/\.mdx$/, '');
    const slug = normalizeSlug(fm.slug || inferredSlug);
    const category = ALLOWED_CATEGORIES.has(fm.category) ? fm.category : 'Sermon Notes';
    const mood = ALLOWED_MOODS.has(fm.mood) ? fm.mood : 'default';
    const tags = Array.isArray(fm.tags)
      ? fm.tags.map((t) => String(t).trim()).filter(Boolean)
      : [];

    return {
      slug,
      title: String(fm.title || inferredSlug).trim(),
      excerpt: String(fm.excerpt || '').trim(),
      body_markdown: body,
      category,
      mood,
      tags,
      thumbnail_url: String(fm.thumbnail || '').trim(),
      pinned: Boolean(fm.pinned),
      status: 'published',
      published_at: toTimestamptz(fm.date),
      author_name: 'JOHIA Cubao',
    };
  });

  const gallerySource = fs.readFileSync(galleryDataPath, 'utf-8');
  const galleryPhotos = extractGalleryPhotos(gallerySource);

  const lines = [];
  lines.push('-- ============================================================================');
  lines.push('-- JOHIA Cubao Website CMS Seed Data (Idempotent)');
  lines.push(`-- Generated by johia-cubao-web/scripts/export-cms-seed.mjs`);
  lines.push(`-- Posts: ${posts.length} | Gallery Items: ${galleryPhotos.length}`);
  lines.push('-- Run AFTER supabase/migrations/0009_website_cms.sql');
  lines.push('-- ============================================================================');
  lines.push('');
  lines.push('BEGIN;');
  lines.push('');

  lines.push('-- 1. Seed CMS Posts');
  for (const post of posts) {
    lines.push(
      `INSERT INTO public.cms_posts (slug, title, excerpt, body_markdown, category, mood, tags, thumbnail_url, pinned, status, published_at, author_name, created_by, updated_by)`
    );
    lines.push(
      `VALUES (${sqlStr(post.slug)}, ${sqlStr(post.title)}, ${sqlStr(post.excerpt)}, ${sqlStr(post.body_markdown)}, ${sqlStr(post.category)}, ${sqlStr(post.mood)}, ${sqlTextArray(post.tags)}, ${sqlStr(post.thumbnail_url)}, ${post.pinned ? 'true' : 'false'}, ${sqlStr(post.status)}, ${sqlStr(post.published_at)}::timestamptz, ${sqlStr(post.author_name)}, 'seed', 'seed')`
    );
    lines.push(`ON CONFLICT (slug) DO NOTHING;`);
    lines.push('');
  }

  lines.push('-- 2. Seed CMS Gallery Items');
  galleryPhotos.forEach((photo, idx) => {
    const sortOrder = idx + 1;
    lines.push(
      `INSERT INTO public.cms_gallery_items (image_url, alt_text, caption, category, sort_order, is_published, created_by, updated_by)`
    );
    lines.push(
      `SELECT ${sqlStr(photo.image_url)}, ${sqlStr(photo.alt_text)}, ${sqlStr(photo.caption)}, ${sqlStr(photo.category)}, ${sortOrder}, true, 'seed', 'seed'`
    );
    lines.push(
      `WHERE NOT EXISTS (SELECT 1 FROM public.cms_gallery_items WHERE image_url = ${sqlStr(photo.image_url)});`
    );
  });
  lines.push('');

  lines.push('-- 3. Seed Default Site Settings Singleton');
  lines.push(
    `INSERT INTO public.cms_site_settings (id, spotlight_enabled, spotlight_youtube_url, spotlight_title, spotlight_subtitle, maintenance_mode, maintenance_headline, maintenance_message, links, updated_by)`
  );
  lines.push(
    `VALUES ('main', false, '', '', '', false, 'Setting the Table.', 'We''re making a few thoughtful updates to our digital home. We''ll be right back — in the meantime, stay connected with your JOHIA Cubao family below.', ${sqlStr(JSON.stringify(DEFAULT_LINKS, null, 2))}::jsonb, 'seed')`
  );
  lines.push(`ON CONFLICT (id) DO NOTHING;`);
  lines.push('');
  lines.push('COMMIT;');
  lines.push('');

  fs.mkdirSync(path.dirname(outputSqlPath), { recursive: true });
  fs.writeFileSync(outputSqlPath, lines.join('\n'), 'utf-8');

  console.log(`Generated ${outputSqlPath}`);
  console.log(`  Posts: ${posts.length}`);
  console.log(`  Gallery items: ${galleryPhotos.length}`);
}

main();
