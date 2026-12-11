import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";

export default function NotFound() {
  return (
    <div className="page-top not-found">
      <SiteHeader />
      <main className="wrap">
        <h1>No squares match</h1>
        <p className="page-subtitle">That page doesn’t exist, or it moved.</p>
        <Link href="/" className="button">Back to the start</Link>
      </main>
    </div>
  );
}
