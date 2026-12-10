import s from "./signup.module.css";

/**
 * A "Website" field people never see. Bots that fill it in are quietly
 * ignored by the sign-up actions. Used by every sign-up form on bloom.ng.
 */
export function Honeypot() {
  return (
    <div className={s.visuallyHidden} aria-hidden="true">
      <label>
        Website
        <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
      </label>
    </div>
  );
}
