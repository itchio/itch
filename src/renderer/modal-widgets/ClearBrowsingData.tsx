import classNames from "classnames";
import { fileSize } from "common/format/filesize";
import {
  ClearBrowsingDataParams,
  ClearBrowsingDataResponse,
} from "common/modals/types";
import { electron } from "renderer/bridge";
import React, { useEffect, useLayoutEffect, useState } from "react";
import Checkbox from "renderer/basics/Checkbox";
import LoadingCircle from "renderer/basics/LoadingCircle";
import { useAppSelector } from "renderer/hooks/redux";
import { ModalWidgetDiv } from "renderer/modal-widgets/styles";
import { T } from "renderer/t";
import { ModalWidgetProps } from "common/modals";
import styles from "./ClearBrowsingData.module.css";

type Props = ModalWidgetProps<
  ClearBrowsingDataParams,
  ClearBrowsingDataResponse
>;

const ClearBrowsingData = ({ updatePayload }: Props) => {
  const userId = useAppSelector((rs) => rs.profile.profile?.id);
  // undefined until electron answers
  const [cacheSize, setCacheSize] = useState<number | null | undefined>(
    userId == null ? null : undefined
  );
  const [clearCache, setClearCache] = useState(true);
  const [clearCookies, setClearCookies] = useState(false);

  // layout effect, the dialog's button must never see an older choice
  useLayoutEffect(() => {
    updatePayload({ cache: clearCache, cookies: clearCookies });
  }, [clearCache, clearCookies]);

  useEffect(() => {
    if (userId == null) {
      return;
    }
    let stale = false;
    electron
      .getUserCacheSize(userId)
      .catch((e) => {
        console.error(e);
        return null;
      })
      .then((size) => {
        if (!stale) {
          setCacheSize(size);
        }
      });
    return () => {
      stale = true;
    };
  }, []);

  return (
    <ModalWidgetDiv>
      <div className={styles.list}>
        <label
          className={classNames(styles.option, clearCache && styles.active)}
        >
          <div className={styles.checkbox}>
            <Checkbox
              id="clear-cache-checkbox"
              checked={clearCache}
              onChange={() => setClearCache((clear) => !clear)}
            />
            {T(["prompt.clear_browsing_data.category.cache"])}
          </div>
          {cacheSize === null ? null : (
            <div className={styles.info}>
              {cacheSize !== undefined ? (
                T([
                  "prompt.clear_browsing_data.cache_size_used",
                  {
                    // chrome sometimes return negative values (-2 B)
                    size: fileSize(Math.max(0, cacheSize)),
                  },
                ])
              ) : (
                <span>
                  <LoadingCircle progress={0.1} />{" "}
                  {T(["prompt.clear_browsing_data.retrieving_cache_size"])}
                </span>
              )}
            </div>
          )}
        </label>
        <label
          className={classNames(styles.option, clearCookies && styles.active)}
        >
          <div className={styles.checkbox}>
            <Checkbox
              id="clear-cookies-checkbox"
              checked={clearCookies}
              onChange={() => setClearCookies((clear) => !clear)}
            />
            {T(["prompt.clear_browsing_data.category.cookies"])}
          </div>
          <div className={styles.info}>
            {T(["prompt.clear_browsing_data.cookies_info"])}
          </div>
        </label>
      </div>
    </ModalWidgetDiv>
  );
};

export default ClearBrowsingData;
