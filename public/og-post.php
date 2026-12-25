<?php
declare(strict_types=1);

/**
 * Crawler-only dynamic Open Graph metadata endpoint for /posts/<slug>.
 * Invoked via .htaccess ONLY for social preview bots (Facebook, Messenger,
 * Twitter/X, Discord, Slack, WhatsApp, LinkedIn, Telegram).
 */

$siteUrl = 'https://johiacubao.com';
$defaultTitle = 'JOHIA Cubao';
$defaultDesc = 'Weekly sermon recaps, reflections, and inspirational devotionals from the pulpit of JOHIA Cubao.';
$defaultImage = $siteUrl . '/images/general/og-image.png';

function load_og_config(): array
{
    $url = '';
    $anonKey = '';

    $cfgFile = __DIR__ . '/og-config.php';
    if (is_file($cfgFile)) {
        $loaded = require $cfgFile;
        if (is_array($loaded)) {
            $url = trim((string)($loaded['SUPABASE_URL'] ?? ''));
            $anonKey = trim((string)($loaded['SUPABASE_ANON_KEY'] ?? ''));
        }
    }

    if ($url === '') {
        $envUrl = getenv('VITE_SUPABASE_URL') ?: getenv('SUPABASE_URL');
        if ($envUrl !== false) {
            $url = trim($envUrl);
        }
    }

    if ($anonKey === '') {
        $envKey = getenv('VITE_SUPABASE_PUBLISHABLE_KEY')
            ?: getenv('VITE_SUPABASE_ANON_KEY')
            ?: getenv('SUPABASE_ANON_KEY');
        if ($envKey !== false) {
            $anonKey = trim($envKey);
        }
    }

    return [
        'SUPABASE_URL' => rtrim($url, '/'),
        'SUPABASE_ANON_KEY' => $anonKey,
    ];
}

function esc_attr(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

$slug = strtolower(trim((string)($_GET['slug'] ?? '')));
$isValidSlug = preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/', $slug) === 1;

$title = $defaultTitle;
$description = $defaultDesc;
$image = $defaultImage;
$canonicalUrl = $isValidSlug ? ($siteUrl . '/posts/' . $slug) : ($siteUrl . '/posts');

if ($isValidSlug) {
    $cfg = load_og_config();
    if ($cfg['SUPABASE_URL'] !== '' && $cfg['SUPABASE_ANON_KEY'] !== '' && function_exists('curl_init')) {
        $apiUrl = $cfg['SUPABASE_URL']
            . '/rest/v1/cms_posts?slug=eq.' . rawurlencode($slug)
            . '&status=eq.published&select=title,excerpt,thumbnail_url&limit=1';

        $ch = curl_init($apiUrl);
        if ($ch !== false) {
            curl_setopt_array($ch, [
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_HTTPHEADER => [
                    'apikey: ' . $cfg['SUPABASE_ANON_KEY'],
                    'Accept: application/json',
                ],
                CURLOPT_TIMEOUT => 6,
                CURLOPT_CONNECTTIMEOUT => 3,
                CURLOPT_SSL_VERIFYPEER => true,
                CURLOPT_SSL_VERIFYHOST => 2,
            ]);

            $body = curl_exec($ch);
            $status = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
            curl_close($ch);

            if ($status === 200 && is_string($body)) {
                $rows = json_decode($body, true);
                if (is_array($rows) && count($rows) > 0 && is_array($rows[0])) {
                    $row = $rows[0];
                    $rawTitle = trim((string)($row['title'] ?? ''));
                    if ($rawTitle !== '') {
                        $title = str_contains($rawTitle, 'JOHIA Cubao')
                            ? $rawTitle
                            : ($rawTitle . ' | JOHIA Cubao');
                    }
                    $rawExcerpt = trim((string)($row['excerpt'] ?? ''));
                    if ($rawExcerpt !== '') {
                        $description = $rawExcerpt;
                    }
                    $rawThumb = trim((string)($row['thumbnail_url'] ?? ''));
                    if ($rawThumb !== '') {
                        if (str_starts_with($rawThumb, 'http://') || str_starts_with($rawThumb, 'https://')) {
                            $image = $rawThumb;
                        } else {
                            $image = $siteUrl . '/' . ltrim($rawThumb, '/');
                        }
                    }
                }
            }
        }
    }
}

header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: public, max-age=300');
?>
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title><?= esc_attr($title) ?></title>
    <meta name="description" content="<?= esc_attr($description) ?>" />
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="JOHIA Cubao" />
    <meta property="og:title" content="<?= esc_attr($title) ?>" />
    <meta property="og:description" content="<?= esc_attr($description) ?>" />
    <meta property="og:image" content="<?= esc_attr($image) ?>" />
    <meta property="og:image:secure_url" content="<?= esc_attr($image) ?>" />
    <meta property="og:url" content="<?= esc_attr($canonicalUrl) ?>" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="<?= esc_attr($title) ?>" />
    <meta name="twitter:description" content="<?= esc_attr($description) ?>" />
    <meta name="twitter:image" content="<?= esc_attr($image) ?>" />
    <link rel="canonical" href="<?= esc_attr($canonicalUrl) ?>" />
  </head>
  <body>
    <p><a href="<?= esc_attr($canonicalUrl) ?>"><?= esc_attr($title) ?></a></p>
  </body>
</html>
