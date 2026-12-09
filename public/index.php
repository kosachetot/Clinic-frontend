<?php
/*
 * Serves the app page (index.html, made by "npm run build") with its Content-Security-Policy.
 *
 * Every request gets a new random nonce. Only <style> tags that carry it may run, so the
 * policy does not need style-src 'unsafe-inline'. Vuetify and ApexCharts read the nonce
 * from <meta property="csp-nonce"> (see src/utils/cspNonce.ts).
 *
 * Settings come from the server's Apache config (SetEnv), so internal addresses stay out of git:
 *   CLINIC_API_ORIGIN   backend API address(es), must match VITE_API_URL
 *   CLINIC_CSP_STRICT   1 = enforce the nonce policy.
 *                       Anything else = keep the old policy (style-src 'unsafe-inline') and only
 *                       report what the nonce policy would block (browser console, "[Report Only]").
 */

function clinic_env(string $name): string
{
    // After a rewrite Apache passes variables with a REDIRECT_ prefix
    return (string) ($_SERVER[$name] ?? $_SERVER['REDIRECT_'.$name] ?? getenv($name) ?: '');
}

$nonce = base64_encode(random_bytes(18));
$api = clinic_env('CLINIC_API_ORIGIN');
$fonts = 'https://fonts.googleapis.com';

$common = "default-src 'self'; script-src 'self'; font-src 'self' data: https://fonts.gstatic.com; "
    ."img-src 'self' data: blob:; connect-src 'self' data: blob: $api; worker-src 'self' blob:; "
    ."frame-src 'none'; frame-ancestors 'none'; object-src 'none'; base-uri 'self'; "
    ."form-action 'self'; manifest-src 'self'";

// <style> tags need the nonce. style="..." attributes stay allowed: the charts and the
// UI library set them, and they cannot run scripts.
$noncePolicy = "$common; style-src 'self' 'nonce-$nonce' $fonts; style-src-attr 'unsafe-inline'";
$oldPolicy = "$common; style-src 'self' 'unsafe-inline' $fonts";

if (clinic_env('CLINIC_CSP_STRICT') === '1') {
    header("Content-Security-Policy: $noncePolicy");
} else {
    header("Content-Security-Policy: $oldPolicy");
    header("Content-Security-Policy-Report-Only: $noncePolicy");
}

// Always fetch the latest build
header('Cache-Control: no-cache');
header('Content-Type: text/html; charset=UTF-8');

echo str_replace('__CSP_NONCE__', $nonce, (string) file_get_contents(__DIR__.'/index.html'));
