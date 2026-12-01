// A field people never see; bots that fill it in are quietly ignored (as on
// the main site's sign-up form).
export function Honeypot() {
  return (
    <div
      aria-hidden="true"
      style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)" }}
    >
      <label>
        Website
        <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
      </label>
    </div>
  );
}
