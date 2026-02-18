import Image from "next/image";

export default function Header() {
  return (
    <header className="header">
        <div className="header-content">
            <Image
            src="/livre.webp"
            alt="Logo Livre"
            width={500}
            height={300}
            priority
            />
        </div>
        <p>Bienvenue sur notre Interface Web de créations d'histoires épiques et immersives avec l'IA</p>
    </header>
  );
}
