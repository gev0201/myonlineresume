import type { ReactNode } from "react";
import Footer from "./Footer";
import Navbar from "./Navbar";

interface Props {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
}

export default function PageShell({ title, subtitle, action, children }: Props) {
  return (
    <>
      <Navbar />
      <main className="min-h-[calc(100vh-73px)] bg-[var(--bg2)] py-12 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-serif text-4xl tracking-tight mb-2">{title}</h1>
              {subtitle && <p className="text-[var(--txt2)]">{subtitle}</p>}
            </div>
            {action}
          </div>
          {children}
        </div>
      </main>
      <Footer />
    </>
  );
}
