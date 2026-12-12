import Image from "next/image";
import Link from "next/link";
import { siteConfig } from "@/config/site";
import logo from "@/app/apple-icon.png";

export default function SiteHeader() {
  return (
    <header className="site-header wrap">
      <Link href="/" aria-label="Jeremy Traini, home">
        <Image src={logo} alt="" width={48} height={48} />
      </Link>
      <nav aria-label="Main">
        {siteConfig.navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            data-analytics-click="nav_click"
            data-analytics-props={JSON.stringify({ label: item.label, href: item.href, source: "header" })}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
