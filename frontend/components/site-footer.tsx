import { ArrowUpRight, Camera, MoveUpRight } from "lucide-react";
import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="page-frame footer-top">
        <div className="footer-brand-block">
          <Link className="brand-lockup footer-brand" href="/">
            <span className="brand-mark" aria-hidden="true"><MoveUpRight size={18} strokeWidth={2.4} /></span>
            <span className="brand-name">rove<span>supply</span></span>
          </Link>
          <p>For the miles between here and there.</p>
        </div>
        <div className="footer-links">
          <div>
            <p className="footer-heading">Explore</p>
            <Link href="/shop">Shop all</Link>
            <Link href="/shop">Bags & packs</Link>
            <Link href="/shop">Small things</Link>
          </div>
          <div>
            <p className="footer-heading">Good to know</p>
            <a href="mailto:hello@rovesupply.in">Shipping & returns</a>
            <a href="mailto:hello@rovesupply.in">Care guide</a>
            <a href="mailto:hello@rovesupply.in">Get in touch</a>
          </div>
        </div>
        <div className="footer-note">
          <span className="footer-note-mark"><ArrowUpRight size={15} /></span>
          <p>Useful by design.<br />Ready for real life.</p>
        </div>
      </div>
      <div className="page-frame footer-bottom">
        <span>© 2026 Rove Supply</span>
        <span>Designed for everyday movement, shipped across India.</span>
        <a className="social-link" href="https://www.instagram.com/" target="_blank" rel="noreferrer" aria-label="Rove Supply on Instagram">
          <Camera size={17} />
          <span>Instagram</span>
        </a>
      </div>
    </footer>
  );
}
