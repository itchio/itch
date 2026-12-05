import classNames from "classnames";
import React from "react";
import { FiltersContainerDiv } from "renderer/basics/FiltersContainer";
import Icon from "renderer/basics/Icon";
import styles from "renderer/pages/common/SortsAndFilters.module.css";

export const SortsAndFilters = ({
  children,
}: {
  children?: React.ReactNode;
}) => (
  <FiltersContainerDiv className={styles.sortsAndFilters}>
    {children}
  </FiltersContainerDiv>
);

export const FilterGroup = ({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) => <div className={classNames(styles.group, className)}>{children}</div>;

// for things that sit in a group as a segment but aren't a link or button
export const filterOptionClass = (active?: boolean) =>
  classNames(styles.option, active && styles.active);

interface FilterOptionLinkProps
  extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  active?: boolean;
  disabled?: boolean;
}

export const FilterOptionLink = ({
  active,
  disabled,
  className,
  ...rest
}: FilterOptionLinkProps) => (
  <a
    {...rest}
    className={classNames(
      filterOptionClass(active),
      disabled && styles.disabled,
      className
    )}
  />
);

interface FilterOptionButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
}

export const FilterOptionButton = ({
  active,
  className,
  ...rest
}: FilterOptionButtonProps) => (
  <button
    {...rest}
    type="button"
    className={classNames(
      filterOptionClass(active),
      styles.optionButton,
      className
    )}
  />
);

export const FilterOptionIcon = ({
  icon,
  inactive,
}: {
  icon: string;
  inactive?: boolean;
}) => (
  <Icon
    icon={icon}
    className={classNames(styles.icon, inactive && styles.inactive)}
  />
);

export const FilterSpacer = () => <div className={styles.spacer} />;
