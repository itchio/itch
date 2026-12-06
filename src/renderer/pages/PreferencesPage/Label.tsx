import classNames from "classnames";
import React from "react";
import styles from "renderer/pages/PreferencesPage/Label.module.css";

interface LabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {
  active?: boolean;
}

/** a row in a settings group, see SettingsGroupRow for one without a control */
const Label = ({ active, className, ...rest }: LabelProps) => (
  <label
    {...rest}
    className={classNames(styles.label, active && styles.active, className)}
  />
);

export default Label;
