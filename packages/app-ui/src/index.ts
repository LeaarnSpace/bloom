// Shared UI for the signed-in apps, built from Figma "Bloom Version 2 -
// Provider" (section 676:14621, "V5 system"). Import "@bloom/app-ui/tokens.css"
// once in the app's root layout.

export { Button, ButtonLink, buttonClass } from "./actions/Button";
export type {
  ButtonProps,
  ButtonLinkProps,
  ButtonStyleProps,
  ButtonVariant,
  ButtonSize,
  ButtonDensity,
} from "./actions/Button";
export { SubmitButton } from "./actions/SubmitButton";
export { TextLink, TextButton } from "./actions/TextLink";
export type { TextLinkStyle } from "./actions/TextLink";

export { BloomLockup, BloomLogo } from "./brand/Brand";

export { ActivityCard } from "./display/ActivityCard";
export type { ActivityCardProps } from "./display/ActivityCard";
export { Avatar, initials } from "./display/Avatar";
export { Card, SideCard, BulletList } from "./display/Card";
export type { CardVariant } from "./display/Card";
export { Checklist, ChecklistRow } from "./display/ChecklistRow";
export type { ChecklistState } from "./display/ChecklistRow";
export { EmptyState } from "./display/EmptyState";
export { CardHeading, Eyebrow, Lead, PageIntro, PageTitle } from "./display/Heading";
export { LockedCard } from "./display/LockedCard";
export { Pill } from "./display/Pill";
export { PromoBanner } from "./display/PromoBanner";
export type { PillTone, PillDensity } from "./display/Pill";
export { StatRow, StatTile } from "./display/StatTile";
export { Sparkline } from "./display/Sparkline";
export { TrendChart } from "./display/TrendChart";
export { labelIndexes, niceTicks, smoothPath } from "./display/chart-scale";
export type { ChartTone, TrendDatum } from "./display/TrendChart";
export { LineChart } from "./display/LineChart";
export type { ChartDay, LineSeries } from "./display/LineChart";
export { BarList } from "./display/BarList";
export type { BarListItem } from "./display/BarList";

export { Alert } from "./feedback/Alert";
export { Spinner } from "./feedback/Spinner";

export { ChipOption, ChoiceGroup, FileRow, OptionCard, UploadZone } from "./forms/Choice";
export { CodeInput } from "./forms/CodeInput";
export { FieldFrame, FieldRow, FormHint, FormSectionLabel, SelectField, TextAreaField, TextField } from "./forms/Field";
export type { SelectOption, SelectOptions } from "./forms/Field";

export { Icon } from "./icons/Icon";
export type { IconName, IconProps } from "./icons/Icon";

export { AccountMenu, AccountMenuAction, AccountMenuItem } from "./layout/AccountMenu";
export { AppHeader, HeaderLink } from "./layout/AppHeader";
export { Menu } from "./layout/Menu";
export { NavLinks } from "./layout/NavLinks";
export type { NavItem } from "./layout/NavLinks";
export { SideNav } from "./layout/SideNav";
export type { SideNavItem } from "./layout/SideNav";
export { ButtonRow, Section, SplitLayout, Stack } from "./layout/Section";
export type { SectionSpacing } from "./layout/Section";
export { SiteFooter } from "./layout/SiteFooter";

export { Breadcrumbs } from "./navigation/Breadcrumbs";
export type { Crumb } from "./navigation/Breadcrumbs";
export { UnderlineTabs } from "./navigation/UnderlineTabs";
export { ChipMenu } from "./navigation/ChipMenu";
export type { ChipMenuOption } from "./navigation/ChipMenu";
export { ChipTabs } from "./navigation/Tabs";
export type { TabItem } from "./navigation/Tabs";
export { Stepper } from "./navigation/Stepper";
export type { Step } from "./navigation/Stepper";

export * from "./format";

// Prop types for every component, so apps can wrap or re-type them.
import type { ComponentProps } from "react";
import type { TextButton, TextLink } from "./actions/TextLink";
import type { BloomLockup, BloomLogo } from "./brand/Brand";
import type { Avatar } from "./display/Avatar";
import type { BulletList, Card, SideCard } from "./display/Card";
import type { Checklist, ChecklistRow } from "./display/ChecklistRow";
import type { EmptyState } from "./display/EmptyState";
import type { CardHeading, Eyebrow, Lead, PageIntro, PageTitle } from "./display/Heading";
import type { Pill } from "./display/Pill";
import type { PromoBanner } from "./display/PromoBanner";
import type { Alert } from "./feedback/Alert";
import type { ChipOption, ChoiceGroup, FileRow, OptionCard, UploadZone } from "./forms/Choice";
import type { CodeInput } from "./forms/CodeInput";
import type {
  FieldFrame,
  FieldRow,
  FormHint,
  FormSectionLabel,
  SelectField,
  TextAreaField,
  TextField,
} from "./forms/Field";
import type { AccountMenu, AccountMenuAction, AccountMenuItem } from "./layout/AccountMenu";
import type { AppHeader, HeaderLink } from "./layout/AppHeader";
import type { Menu } from "./layout/Menu";
import type { NavLinks } from "./layout/NavLinks";
import type { ButtonRow, Section, SplitLayout, Stack } from "./layout/Section";
import type { SiteFooter } from "./layout/SiteFooter";
import type { Stepper } from "./navigation/Stepper";
import type { ChipTabs } from "./navigation/Tabs";
export type AccountMenuProps = ComponentProps<typeof AccountMenu>;
export type AccountMenuActionProps = ComponentProps<typeof AccountMenuAction>;
export type AccountMenuItemProps = ComponentProps<typeof AccountMenuItem>;
export type AlertProps = ComponentProps<typeof Alert>;
export type AppHeaderProps = ComponentProps<typeof AppHeader>;
export type AvatarProps = ComponentProps<typeof Avatar>;
export type BloomLockupProps = ComponentProps<typeof BloomLockup>;
export type BloomLogoProps = ComponentProps<typeof BloomLogo>;
export type BulletListProps = ComponentProps<typeof BulletList>;
export type ButtonRowProps = ComponentProps<typeof ButtonRow>;
export type CardProps = ComponentProps<typeof Card>;
export type CardHeadingProps = ComponentProps<typeof CardHeading>;
export type ChecklistProps = ComponentProps<typeof Checklist>;
export type ChecklistRowProps = ComponentProps<typeof ChecklistRow>;
export type ChipOptionProps = ComponentProps<typeof ChipOption>;
export type ChipTabsProps = ComponentProps<typeof ChipTabs>;
export type ChoiceGroupProps = ComponentProps<typeof ChoiceGroup>;
export type CodeInputProps = ComponentProps<typeof CodeInput>;
export type EmptyStateProps = ComponentProps<typeof EmptyState>;
export type EyebrowProps = ComponentProps<typeof Eyebrow>;
export type FieldFrameProps = ComponentProps<typeof FieldFrame>;
export type FieldRowProps = ComponentProps<typeof FieldRow>;
export type FileRowProps = ComponentProps<typeof FileRow>;
export type FormHintProps = ComponentProps<typeof FormHint>;
export type FormSectionLabelProps = ComponentProps<typeof FormSectionLabel>;
export type HeaderLinkProps = ComponentProps<typeof HeaderLink>;
export type LeadProps = ComponentProps<typeof Lead>;
export type MenuProps = ComponentProps<typeof Menu>;
export type NavLinksProps = ComponentProps<typeof NavLinks>;
export type OptionCardProps = ComponentProps<typeof OptionCard>;
export type PageIntroProps = ComponentProps<typeof PageIntro>;
export type PageTitleProps = ComponentProps<typeof PageTitle>;
export type PillProps = ComponentProps<typeof Pill>;
export type PromoBannerProps = ComponentProps<typeof PromoBanner>;
export type SectionProps = ComponentProps<typeof Section>;
export type SelectFieldProps = ComponentProps<typeof SelectField>;
export type SideCardProps = ComponentProps<typeof SideCard>;
export type SiteFooterProps = ComponentProps<typeof SiteFooter>;
export type SplitLayoutProps = ComponentProps<typeof SplitLayout>;
export type StackProps = ComponentProps<typeof Stack>;
export type StepperProps = ComponentProps<typeof Stepper>;
export type TextAreaFieldProps = ComponentProps<typeof TextAreaField>;
export type TextButtonProps = ComponentProps<typeof TextButton>;
export type TextFieldProps = ComponentProps<typeof TextField>;
export type TextLinkProps = ComponentProps<typeof TextLink>;
export type UploadZoneProps = ComponentProps<typeof UploadZone>;
import type { LockedCard } from "./display/LockedCard";
import type { ChipMenu } from "./navigation/ChipMenu";
export type LockedCardProps = ComponentProps<typeof LockedCard>;
export type ChipMenuProps = ComponentProps<typeof ChipMenu>;
import type { StatRow, StatTile } from "./display/StatTile";
import type { Breadcrumbs } from "./navigation/Breadcrumbs";
import type { UnderlineTabs } from "./navigation/UnderlineTabs";
export type StatRowProps = ComponentProps<typeof StatRow>;
export type StatTileProps = ComponentProps<typeof StatTile>;
export type BreadcrumbsProps = ComponentProps<typeof Breadcrumbs>;
export type UnderlineTabsProps = ComponentProps<typeof UnderlineTabs>;
import type { BarList } from "./display/BarList";
import type { Sparkline } from "./display/Sparkline";
import type { TrendChart } from "./display/TrendChart";
export type BarListProps = ComponentProps<typeof BarList>;
export type SparklineProps = ComponentProps<typeof Sparkline>;
export type TrendChartProps = ComponentProps<typeof TrendChart>;
import type { SubmitButton } from "./actions/SubmitButton";
import type { LineChart } from "./display/LineChart";
import type { Spinner } from "./feedback/Spinner";
export type SubmitButtonProps = ComponentProps<typeof SubmitButton>;
export type LineChartProps = ComponentProps<typeof LineChart>;
export type SpinnerProps = ComponentProps<typeof Spinner>;
import type { SideNav } from "./layout/SideNav";
export type SideNavProps = ComponentProps<typeof SideNav>;
