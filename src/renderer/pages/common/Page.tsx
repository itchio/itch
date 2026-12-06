import classNames from "classnames";
import React from "react";
import styles from "renderer/pages/common/Page.module.css";

const Page = ({ className, ...rest }: React.HTMLAttributes<HTMLDivElement>) => (
  <div {...rest} className={classNames(styles.page, className)} />
);

export default Page;
