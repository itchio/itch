import classNames from "classnames";
import React from "react";
import styles from "renderer/pages/common/ItemList.module.css";

const ItemList = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...rest }, ref) => (
  <div {...rest} ref={ref} className={classNames(styles.itemList, className)} />
));

export default ItemList;
