import Link from 'next/link';
import { useState } from 'react';
import { Logo } from '@/components/ui';
import { useVocaby } from '@/lib/useVocaby';
import { LANGUAGES } from '@/lib/data/languages';

const NAV = [
  { href: '/home', label: 'Home', emoji: '🏠' },
  { href: '/learn', label: 'Learn', emoji: '📚' },
  { href: '/practice', label: 'Practice', emoji: '💬' },
  { href: '/tutor', label: 'Tutor', emoji: '🧑‍🏫' },
  { href: '/vocabulary', label: 'Vocabulary', emoji: '🧠' },
  { href: '/library', label: 'Library', emoji: '📄' },
  { href: '/daily', label: 'Daily Challenge', emoji: '🎯' },
  { href: '/progress', label: 'Progress', emoji: '📊' },
  { href: '/settings', label: 'Settings', emoji: '⚙️' },
];

const BOTTOM = [
  { href: '/home', label: 'Home', emoji: '🏠' },
  { href: '/learn', label: 'Learn', emoji: '📚' },
  { href: '/practice', label: 'Practice', emoji: '💬' },
  { href: '/tutor', label: 'Tutor', emoji: '🧑‍🏫' },
];

export default function Layout({ children, active }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const moreItems = NAV.filter((n) => !BOTTOM.some((b) => b.href === n.href));

  return (
    <div className="app">
      {/* Desktop sidebar */}
      <aside className="sidebar">
        <Link href="/home">
          <Logo />
        </Link>
        <nav className="nav">
          {NAV.slice(0, 4).map((n) => (
            <NavLink key={n.href} item={n} active={active === n.href} />
          ))}
          <div className="nav-sep" />
          {NAV.slice(4).map((n) => (
            <NavLink key={n.href} item={n} active={active === n.href} />
          ))}
        </nav>
        <SidebarUser />
      </aside>

      {/* Mobile top bar */}
      <div className="mobile-top">
        <Link href="/home" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div className="logo-mark" style={{ width: 30, height: 30, fontSize: 15, borderRadius: 9 }}>
            V
          </div>
          <b style={{ fontFamily: 'var(--font-display)', fontSize: 18 }}>Vocaby</b>
        </Link>
        <SidebarUser />
      </div>

      <main className="main">
        <div className="page">{children}</div>
      </main>

      {/* Mobile bottom nav */}
      <nav className="mobile-nav">
        {BOTTOM.map((n) => (
          <Link key={n.href} href={n.href} className={active === n.href ? 'active' : ''}>
            <span className="m-emoji">{n.emoji}</span>
            {n.label}
          </Link>
        ))}
        <button className={moreOpen ? 'active' : ''} onClick={() => setMoreOpen(true)}>
          <span className="m-emoji">⋯</span>
          More
        </button>
      </nav>

      {moreOpen && (
        <div className="modal-overlay" onClick={() => setMoreOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="mb16">Explore</h3>
            <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
              {moreItems.map((n) => (
                <Link key={n.href} href={n.href} onClick={() => setMoreOpen(false)}>
                  <div className="card hoverable" style={{ padding: 14 }}>
                    <div style={{ fontSize: 22 }}>{n.emoji}</div>
                    <b className="small">{n.label}</b>
                  </div>
                </Link>
              ))}
            </div>
            <button className="btn ghost block mt16" onClick={() => setMoreOpen(false)}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function NavLink({ item, active }) {
  return (
    <Link href={item.href} className={`nav-item ${active ? 'active' : ''}`}>
      <span className="nav-emoji">{item.emoji}</span>
      {item.label}
    </Link>
  );
}

function SidebarUser() {
  const { state } = useVocaby();
  const p = state && state.profile;
  const lang = p && LANGUAGES[p.language];
  const initial = p && p.name ? p.name.trim()[0].toUpperCase() : 'V';
  return (
    <div className="sidebar-user">
      <div className="avatar">{initial || 'V'}</div>
      <div className="grow" style={{ minWidth: 0 }}>
        <b style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p ? p.name : 'Learner'}</b>
        <span>{lang ? `${lang.flag} ${lang.name}` : 'Your AI teacher'}</span>
      </div>
    </div>
  );
}
