import "./globals.css";
import { ReactNode } from "react";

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
      <body>{children}</body>
    </html>
  );
}
