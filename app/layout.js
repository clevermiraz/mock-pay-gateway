import "./globals.css";

export const metadata = {
  title: "MockPay demo gateway",
  description: "A demo payment gateway for testing. No real payment.",
  robots: { index: false },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
