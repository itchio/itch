import { Game } from "common/butlerd/messages";
import { T } from "renderer/t";
import styles from "renderer/pages/common/StandardSaleRibbon.module.css";

export default ({ game }: { game: Game }) => (
  <>
    {game.sale ? (
      <div className={styles.ribbon}>
        <div className={styles.rate}>{game.sale.rate.toFixed()}%</div>
        <div className={styles.label}>{T(["game.sale.off"])}</div>
      </div>
    ) : null}
  </>
);
