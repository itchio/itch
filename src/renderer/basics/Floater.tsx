import classNames from "classnames";
import styles from "./Floater.module.css";

export default function Floater(props: { tiny?: boolean }) {
  const { tiny } = props;
  return (
    <div className={classNames(styles.floater, tiny && styles.tiny)}>
      <div />
      <div />
      <div />
    </div>
  );
}
