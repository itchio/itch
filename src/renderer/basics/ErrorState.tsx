import styles from "renderer/basics/ErrorState.module.css";

const ErrorState = ({ error }: { error: Error | null | undefined }) => {
  if (!error) {
    return null;
  }

  return (
    <div className={styles.errorState}>
      <span className="icon icon-error" />
      <abbr title={error && error.stack ? error.stack : String(error)}>
        {String(error)}
      </abbr>
    </div>
  );
};

export default ErrorState;
