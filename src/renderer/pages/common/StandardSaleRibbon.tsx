import { Game } from "common/butlerd/messages";
import styles from "renderer/pages/common/StandardSaleRibbon.module.css";

export default ({ game }: { game: Game }) => (
  <>
    {game.sale ? (
      <div className={styles.ribbon}>
        <div className={styles.rate}>{game.sale.rate.toFixed()}%</div>
        <div className={styles.label}>off</div>
      </div>
    ) : null}
  </>
);
