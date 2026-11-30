import Link from "next/link";
import type { ReactNode } from "react";
import { Avatar } from "../display/Avatar";
import { Menu } from "./Menu";
import s from "./Layout.module.css";

// Figma "Account menu" (921:28 Free / 921:2 Pro): who is signed in, then
// bordered rows. Rows are links or, for "Log out", a form button passed in.
export function AccountMenu({ name, detail, children }: { name: string; detail?: string; children: ReactNode }) {
  return (
    <Menu label="Account menu" trigger={<Avatar name={name} size={44} />}>
      <div className={s.account}>
        <Avatar name={name} size={48} />
        <div className={s.accountWho}>
          <p className={s.accountName}>{name}</p>
          {detail && <p className={s.accountDetail}>{detail}</p>}
        </div>
      </div>
      <ul className={s.menuList}>{children}</ul>
    </Menu>
  );
}

export function AccountMenuItem({
  href,
  title,
  description,
  extra,
  footer,
}: {
  href: string;
  title: ReactNode;
  description?: ReactNode;
  extra?: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <li>
      <Link href={href} className={s.menuItem}>
        <span className={s.menuItemTitle}>
          {title}
          {extra}
        </span>
        {description && <span className={s.menuItemDesc}>{description}</span>}
        {footer && <span className={s.menuItemFooter}>{footer}</span>}
      </Link>
    </li>
  );
}

// Wraps a form (e.g. sign out) as the last, red menu row.
export function AccountMenuAction({ children }: { children: ReactNode }) {
  return <li className={s.menuAction}>{children}</li>;
}
