import Link from "next/link";
import { Menu } from "../layout/Menu";
import s from "./Navigation.module.css";

export interface ChipMenuOption {
  href: string;
  label: string;
}

// Figma filter chips with a caret ("Last 30 days  ▾", 851:17197): a chip that
// opens a short list of links. The chip shows the current choice.
export function ChipMenu({ label, options, current }: { label: string; options: ChipMenuOption[]; current: string }) {
  const selected = options.find((o) => o.href === current) ?? options[0];
  return (
    <Menu
      compact
      trigger={
        <span className={s.tab}>
          <span className="visually-hidden">{label}: </span>
          {selected?.label}
          <span className={s.caret} aria-hidden="true">
            ▾
          </span>
        </span>
      }
    >
      <ul className={s.options}>
        {options.map((o) => (
          <li key={o.href}>
            <Link href={o.href} className={s.optionLink} aria-current={o.href === selected?.href ? "true" : undefined}>
              {o.label}
            </Link>
          </li>
        ))}
      </ul>
    </Menu>
  );
}
