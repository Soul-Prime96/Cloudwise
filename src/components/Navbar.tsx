import Link from "next/link";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/estimate", label: "Estimate" },
  { href: "/how-we-decide", label: "How we decide" },
  { href: "/scenarios", label: "My scenarios" },
  { href: "/compare", label: "Compare" },
] as const;

export function Navbar() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <nav className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Link href="/" className="text-lg font-semibold tracking-tight text-slate-900">
          CloudWise
        </Link>
        <ul className="flex items-center gap-6 text-sm font-medium text-slate-600">
          {NAV_LINKS.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="transition-colors hover:text-slate-900"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
