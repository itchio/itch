import classNames from "classnames";
import React from "react";
import labelStyles from "renderer/pages/PreferencesPage/Label.module.css";
import styles from "renderer/pages/PreferencesPage/SettingsGroup.module.css";

export const SettingsGroup = ({
  className,
  ...rest
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div {...rest} className={classNames(styles.settingsGroup, className)} />
);

interface RowProps extends React.HTMLAttributes<HTMLDivElement> {
  active?: boolean;
}

/** looks like Label, for rows that hold something other than one control */
export const SettingsGroupRow = ({ active, className, ...rest }: RowProps) => (
  <div
    {...rest}
    className={classNames(
      labelStyles.label,
      active && labelStyles.active,
      className
    )}
  />
);
