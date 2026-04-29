import AuthProvider from "@/components/AuthProvider";
import "./globals.css";
import QueryProvider from "@/components/QueryProvider";


export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <QueryProvider>
          <AuthProvider>
            {children}
          </AuthProvider>
        </QueryProvider>
      </body>
    </html>
  );
}