"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { academicYearLabel } from "@/utils/formatters";

const footerColumns = [
  {
    heading: "Newsroom Bureaus",
    links: [
      { label: "Events & Symposia", href: "/events" },
      { label: "School Bulletin", href: "/bulletin" },
      { label: "Faculty Dispatches", href: "/personnel" },
      { label: "Pioneers Ledger", href: "/pioneers" },
    ],
  },
  {
    heading: "Campus Registry",
    links: [
      { label: "Home", href: "/home" },
      { label: "Sign In", href: "/sign-in" },
    ],
  },
];

export default function Footer() {
  const pathname = usePathname();

  const isSetup =
    pathname.startsWith("/personnel/setup") || pathname.startsWith("/student/setup");
  if (isSetup) return null;

  return (
    <footer className="mt-16 border-t-8 border-foreground bg-card text-foreground font-[family-name:var(--font-teletype)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-10 pb-8">
        {/* Top colophon grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
          {/* Brand column */}
          <div className="space-y-3">
            <h5 className="font-[family-name:var(--font-grotesque)] font-bold uppercase text-xl tracking-wider text-primary">
              The CIT Chronicle
            </h5>
            <p className="font-[family-name:var(--font-press-serif)] text-xs text-muted-foreground leading-relaxed">
              The authoritative collegiate portal of CIT. Published continuously since
              establishment at the Central Campus.
            </p>
            <div className="text-[10px] text-muted-foreground uppercase tracking-wider">
              DIRECT LINE: CIT HUB PORTAL • AY {academicYearLabel()}
            </div>
          </div>

          {/* Nav columns */}
          {footerColumns.map((col) => (
            <div key={col.heading} className="space-y-2">
              <h6 className="font-bold uppercase tracking-wider border-b-2 border-foreground pb-1 text-foreground text-xs">
                {col.heading}
              </h6>
              <ul className="space-y-1">
                {col.links.map(({ label, href }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      className="text-xs text-muted-foreground hover:text-primary transition-colors"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom rule + copyright */}
        <div className="border-t-2 border-foreground pt-5 flex flex-col sm:flex-row items-center justify-between text-[11px] text-muted-foreground gap-2">
          <div>
            © {new Date().getFullYear()} THE CIT CHRONICLE EDITORIAL GUILD • ALL WIRE RIGHTS
            RESERVED.
          </div>
          <div className="flex items-center gap-4">
            <span className="inline-block border-2 border-primary text-primary font-bold text-[10px] tracking-widest px-2.5 py-1 uppercase bg-accent">
              CIT PRESS IMPRIMATUR
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
