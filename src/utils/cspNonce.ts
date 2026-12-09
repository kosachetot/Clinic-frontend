// Nonce of the Content-Security-Policy for this page load.
// public/index.php puts a fresh random value in <meta property="csp-nonce"> on every request.
// Libraries that add <style> tags (Vuetify theme, ApexCharts) must put this nonce on them,
// because the policy does not allow inline <style> without it.
// Read through the .nonce property: browsers hide the nonce attribute itself from the page.
export const cspNonce: string | undefined
  = document.querySelector<HTMLMetaElement>('meta[property="csp-nonce"]')?.nonce || undefined
