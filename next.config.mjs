// Impiden que otra página meta el portal en un marco (el login y el registro piden contraseña), que el navegador
// adivine tipos de archivo y que las direcciones con datos viajen a otros sitios. Son las mismas del panel; la CSP
// trae solo frame-ancestors, que no restringe scripts ni estilos y por eso no afecta a Next en desarrollo.
const CABECERAS_DE_SEGURIDAD = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
]

/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  async headers() {
    return [{ source: '/:path*', headers: CABECERAS_DE_SEGURIDAD }]
  },
}

export default nextConfig
