import "./globals.css";
import { ReactNode } from "react";
import { Manrope } from "next/font/google";

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata = {
  title: "War Room Semanal",
  description: "Dashboard semanal por setor",
  icons: {
    icon: "https://assets.vercel.com/image/upload/front/favicon/vercel/32x32.png",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className={manrope.className}>{children}</body>
    </html>
  );
}
