import "./globals.css";

export const metadata = {
  title: "+A | Your Goals. Your Camp.",
  description: "منصة +A لتنظيم الوقت وتحقيق الأهداف."
};

export default function RootLayout({ children }) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
