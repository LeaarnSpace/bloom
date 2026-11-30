// CSS Modules are compiled by the consuming Next app; this lets the package
// typecheck on its own.
declare module "*.module.css" {
  const classes: Readonly<Record<string, string>>;
  export default classes;
}

declare module "*.css";
