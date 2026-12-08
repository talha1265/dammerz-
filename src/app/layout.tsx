import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DAMMERZ CRM | India's AI-Powered Construction & Enterprise CRM",
  description: "Advanced Indian Construction & Project CRM with Multi-Site Inventory, Labor Attendance, WhatsApp Executive Access, Staged AI Approvals, and Autonomous Multi-Agent Workspace.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "DAMMERZ CRM",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#0f172a",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#fbfbfc] text-slate-900 antialiased selection:bg-slate-900 selection:text-white">
        {children}
      </body>
    </html>
  );
}
