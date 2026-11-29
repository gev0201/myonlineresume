"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Menu, Settings, User, X } from "lucide-react";
import { callApi } from "@/lib/api";
import type { Role } from "@/lib/types";

interface Props {
  user: { firstName: string; lastName: string; role: Role } | null;
}

const HOME = { href: "/", label: "Home" };
const ABOUT = { href: "/about", label: "About Project" };

const LINKS: Record<Role | "guest", { href: string; label: string }[]> = {
  guest: [HOME, { href: "/resumes", label: "Public Resumes" }, ABOUT],
  candidate: [
    HOME,
    { href: "/build-resume", label: "Build Resume" },
    { href: "/my-resumes", label: "My Resumes" },
    { href: "/jobs", label: "Search Job" },
    { href: "/applied", label: "Applied By Me" },
    ABOUT,
  ],
  recruiter: [HOME, { href: "/candidates", label: "Find Candidate" }, ABOUT],
};

const linkClass = (active: boolean) =>
  `text-sm font-medium transition-colors hover:text-[var(--txt)] ${
    active ? "text-[var(--txt)]" : "text-[var(--txt2)]"
  }`;

export default function NavbarMenu({ user }: Props) {
  const [open, setOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const router = useRouter();
  const links = LINKS[user?.role ?? "guest"];

  useEffect(() => {
    if (!accountOpen) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      const outside = e instanceof MouseEvent && !accountRef.current?.contains(e.target as Node);
      if (outside || (e instanceof KeyboardEvent && e.key === "Escape")) setAccountOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [accountOpen]);

  const closeAll = () => {
    setOpen(false);
    setAccountOpen(false);
  };

  const handleLogout = async () => {
    const result = await callApi("/api/auth/logout", "POST");
    if (!result.success) return;
    closeAll();
    router.push("/");
    router.refresh();
  };

  const accountItems = user && (
    <>
      <Link href="/account" onClick={closeAll} className="flex items-center gap-2 px-4 py-2.5 text-sm text-[var(--txt2)] hover:text-[var(--txt)] hover:bg-[var(--bg2)] rounded-xl transition-colors">
        <User size={16} /> Personal Info
      </Link>
      <Link href="/account/settings" onClick={closeAll} className="flex items-center gap-2 px-4 py-2.5 text-sm text-[var(--txt2)] hover:text-[var(--txt)] hover:bg-[var(--bg2)] rounded-xl transition-colors">
        <Settings size={16} /> Settings
      </Link>
      <button onClick={handleLogout} className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-[var(--txt2)] hover:text-[var(--txt)] hover:bg-[var(--bg2)] rounded-xl transition-colors">
        <LogOut size={16} /> Log Out
      </button>
    </>
  );

  return (
    <nav className="sticky top-0 z-50 bg-white/98 backdrop-blur-md border-b border-[var(--border)] shadow-sm">
      <div className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between gap-4">
        <Link href="/" className="font-serif text-2xl tracking-tight text-[var(--txt)] hover:opacity-80 transition-opacity">
          MyOnline<span className="text-[var(--amber)]">Resume</span>.am
        </Link>

        {/* Desktop */}
        <div className="hidden lg:flex items-center gap-5">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={linkClass(pathname === l.href)}>
              {l.label}
            </Link>
          ))}
          {user ? (
            <div className="relative" ref={accountRef}>
              <button
                onClick={() => setAccountOpen(!accountOpen)}
                aria-label="Account menu"
                aria-expanded={accountOpen}
                title={`Signed in as ${user.firstName} ${user.lastName}`}
                className="relative w-10 h-10 rounded-full bg-gradient-to-br from-[var(--amber)] to-[#d4944f] text-white text-sm font-semibold flex items-center justify-center hover:opacity-85 transition-opacity"
              >
                {user.firstName.charAt(0)}
                {user.lastName.charAt(0)}
                <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-green-500 border-2 border-white" />
              </button>
              {accountOpen && (
                <div className="absolute right-0 mt-3 w-56 bg-white border border-[var(--border)] rounded-2xl shadow-lg p-2">
                  <p className="px-4 py-2 text-sm font-semibold text-[var(--txt)] truncate">
                    {user.firstName} {user.lastName}
                  </p>
                  {accountItems}
                </div>
              )}
            </div>
          ) : (
            <>
              <Link href="/sign-in" className="text-sm font-medium uppercase tracking-wider text-[var(--txt2)] hover:text-[var(--txt)] px-4 py-2.5 rounded-xl hover:bg-[var(--bg2)] transition-all">
                Sign In
              </Link>
              <Link href="/sign-up" className="text-sm font-semibold uppercase tracking-wider bg-[var(--accent)] text-white px-6 py-2.5 rounded-xl hover:bg-[var(--txt)] transition-all shadow-md hover:shadow-lg">
                Sign Up
              </Link>
            </>
          )}
        </div>

        {/* Mobile toggle */}
        <button aria-label="Menu" aria-expanded={open} className="lg:hidden relative p-2 rounded-lg hover:bg-[var(--bg2)] transition-colors" onClick={() => setOpen(!open)}>
          {open ? <X size={22} /> : <Menu size={22} />}
          {user && <span className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-green-500 border border-white" />}
        </button>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="lg:hidden border-t border-[var(--border)] bg-white px-6 py-4 flex flex-col gap-3">
          {links.map((l) => (
            <Link key={l.href} href={l.href} onClick={closeAll} className={`py-2.5 ${linkClass(pathname === l.href)}`}>
              {l.label}
            </Link>
          ))}
          {user ? (
            <div className="border-t border-[var(--border)] pt-3">
              <p className="px-4 py-2 text-sm font-semibold">{user.firstName} {user.lastName}</p>
              {accountItems}
            </div>
          ) : (
            <>
              <Link href="/sign-in" className="text-sm font-medium py-2.5 text-[var(--txt2)] hover:text-[var(--txt)] transition-colors" onClick={closeAll}>
                Sign In
              </Link>
              <Link href="/sign-up" className="text-sm font-semibold uppercase tracking-wider bg-[var(--accent)] text-white text-center py-3 rounded-xl hover:bg-[var(--txt)] transition-all" onClick={closeAll}>
                Sign Up
              </Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
}
