import { Button } from "./Button";
import s from "./SearchForm.module.css";

// A GET form, so the search lives in the URL alongside the other filters
// (`keep` carries those through).
export function SearchForm({
  label,
  placeholder,
  defaultValue,
  keep = {},
}: {
  label: string;
  placeholder?: string;
  defaultValue?: string;
  keep?: Record<string, string | undefined>;
}) {
  return (
    <form role="search" className={s.form}>
      {Object.entries(keep).map(
        ([name, value]) => value !== undefined && <input key={name} type="hidden" name={name} value={value} />,
      )}
      <label htmlFor="search-q" className="visually-hidden">
        {label}
      </label>
      <input
        id="search-q"
        type="search"
        name="q"
        className={s.input}
        placeholder={placeholder}
        defaultValue={defaultValue}
      />
      <Button type="submit" variant="secondary">
        Search
      </Button>
    </form>
  );
}
