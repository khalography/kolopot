import './globals.css';
import { Archivo, Caveat, IBM_Plex_Mono } from 'next/font/google';

const archivo = Archivo({ subsets: ['latin'], weight: ['500', '600', '700', '800', '900'], variable: '--font-print' });
const caveat = Caveat({ subsets: ['latin'], weight: ['600', '700'], variable: '--font-biro' });
const mono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-ledger' });

export const metadata = {
  title: 'KoloPot — group goal pots on Stellar',
  description: 'Aso-ebi, wedding and school-fees pots with a target, a deadline, transparent receipts, and a treasurer bound by policy: pay the beneficiary, or refund everybody.',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#16283f',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${archivo.variable} ${caveat.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
