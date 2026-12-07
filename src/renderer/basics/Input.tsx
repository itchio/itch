import classNames from "classnames";
import React from "react";
import styles from "renderer/basics/Input.module.css";

const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...rest }, ref) => (
  <input {...rest} ref={ref} className={classNames(styles.input, className)} />
));

export default Input;
