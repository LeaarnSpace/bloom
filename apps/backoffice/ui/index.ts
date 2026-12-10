// Back-office UI kit. Shared pieces come from @bloom/app-ui (the files here set
// their compact back-office look and keep the names pages already use); the
// rest are back-office only.
export { AppShell, type NavItem } from "./AppShell";
export { BrandLockup } from "./BrandLockup";
export { Badge, RiskBadge, StatusBadge, type BadgeTone } from "./Badge";
export { Button, ButtonLink, type ButtonSize, type ButtonVariant } from "./Button";
export { Card, CardHeader } from "./Card";
export { Change } from "./Change";
export { ClickableCard } from "./ClickableCard";
export { ConfirmDialog } from "./ConfirmDialog";
export { DataTable, type Column } from "./DataTable";
export { DescriptionList, type Description } from "./DescriptionList";
export { EmptyState, Notice } from "./Feedback";
export { Checkbox, ChoiceGroup, SelectField, TextArea, TextField, type Choice } from "./Field";
export { FileDrop } from "./FileDrop";
export { FormDialog } from "./FormDialog";
export { FilterTabs, type FilterTab } from "./FilterTabs";
export { NavIcon, type NavIconName } from "./NavIcon";
export { PageBody, SplitLayout } from "./PageBody";
export { PageHeader } from "./PageHeader";
export { SearchForm } from "./SearchForm";
export { RowTitle } from "./RowTitle";
export { StatCard, StatGrid } from "./StatCard";
export { SubmitButton } from "./SubmitButton";
// Shared with the provider app as they are.
export {
  LineChart,
  Spinner,
  TrendChart,
  type ChartDay,
  type ChartTone,
  type LineSeries,
  type ChartTone as LineTone,
  type TrendDatum,
} from "@bloom/app-ui";
