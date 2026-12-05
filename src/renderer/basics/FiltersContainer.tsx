import classNames from "classnames";
import React from "react";
import NavigationBar from "renderer/basics/NavigationBar";
import styles from "renderer/basics/FiltersContainer.module.css";

// also the height in FiltersContainer.module.css
export const filtersContainerHeight = 40;

export const FiltersContainerDiv = ({
  className,
  ...rest
}: React.HTMLAttributes<HTMLElement>) => (
  <section
    {...rest}
    className={classNames(styles.filtersContainer, className)}
  />
);

interface Props {
  loading: boolean;
  children?: JSX.Element | JSX.Element[] | null;
  className?: string;
  hideAddressBar?: boolean;
}

const FiltersContainer = ({
  loading,
  children,
  className,
  hideAddressBar,
}: Props) => {
  return (
    <FiltersContainerDiv
      className={classNames(className, loading && styles.loading)}
    >
      <NavigationBar loading={loading} showAddressBar={!hideAddressBar} />
      {children}
    </FiltersContainerDiv>
  );
};

export default React.memo(FiltersContainer);
