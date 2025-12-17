import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { headers } from 'next/headers';
import React from 'react';

import { DIProvider } from '@/core/di/DIContext';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'MedOS - Healthcare Platform',
  description: 'HIPAA-compliant healthcare management system',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // ✅ Extract nonce from middleware headers
  const nonce = headers().get('x-nonce') ?? '';

  return (
    <html lang="en">
      <head>
        {/* ✅ CSP nonce meta tag for client-side access */}
        {nonce && <meta property="csp-nonce" content={nonce} />}
      </head>
      <body className={inter.className}>
        {/* ✅ DIProvider wraps all children */}
        <DIProvider>{children}</DIProvider>

        {/* ✅ Next.js 14 automatically adds nonce to its bundled scripts */}
        {/* Any custom inline scripts would need nonce attribute */}
      </body>
    </html>
  );
}
