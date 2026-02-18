import Footer from "./components/Footer";
import Header from "./components/Header";
import Menu from "./components/Menu";
import "./globals.css";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr">
      <body>
        <Header />
          <div style={{ display: "flex", flex: 1 }}>
            {/* Sidebar à gauche */}
            <Menu />

            {/* Contenu de page */}
            <main style={{ flex: 1, padding: "1rem" }}>
              {children}
            </main>
          </div>
        <Footer />
      </body>
    </html>
  );
}
