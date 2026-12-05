import type { Metadata } from "next";
import { Archivo, Barlow_Condensed, Inter } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], weight: ["800"], variable: "--font-archivo" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const barlow = Barlow_Condensed({ subsets: ["latin"], weight: ["600"], variable: "--font-barlow" });

export const metadata: Metadata = {
  title: "Gestoría Automotor Online",
  description: "Consultá multas y deuda de patentes de tu vehículo, pagá con Mercado Pago y recibí el informe en PDF.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-AR" className={`${archivo.variable} ${inter.variable} ${barlow.variable}`}>
      <body>
        <header className="top">
          <div className="wrap nav">
            <Link href="/" className="logo" style={{ textDecoration: "none" }}>
              <Logo /> Gestoría Automotor Online
            </Link>
            <Link className="navlink" href="/#servicios">Servicios</Link>
            <Link className="navlink" href="/#faq">Preguntas frecuentes</Link>
          </div>
        </header>
        {children}
        <footer>
          <div className="wrap">
            <span>Gestoría Automotor Online · Plataforma privada de consultas, no es un organismo oficial.</span>
            <span>
              <Link href="/terminos">Términos y privacidad</Link>
            </span>
          </div>
        </footer>
      </body>
    </html>
  );
}

function Logo() {
  return (
    <svg viewBox="0 0 34 34" aria-hidden="true">
      <rect x="1" y="7" width="32" height="20" rx="4" fill="#fff" />
      <rect x="1" y="7" width="32" height="5" rx="2" fill="#1f3f9a" />
      <path d="M8 21h18" stroke="#10263D" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
