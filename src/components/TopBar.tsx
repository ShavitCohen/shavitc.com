import { hero } from "@/content";

export function TopBar() {
  return (
    <header className="topbar">
      <p className="type-meta topbar__name">{hero.name}</p>
      <a className="type-meta topbar__contact" href="#contact">
        Contact
      </a>
    </header>
  );
}
