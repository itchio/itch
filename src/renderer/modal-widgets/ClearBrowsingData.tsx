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
import styled from "renderer/styles";
import { T } from "renderer/t";
import { ModalWidgetProps } from "common/modals";

const ClearBrowsingDataList = styled.div`
  max-width: 540px;

  label {
    display: block;
    background: ${(props) => props.theme.explanation};
    border-left: 3px solid ${(props) => props.theme.prefBorder};
    padding: 10px 14px;
    transition: 0.2s border ease-in-out;

    &:hover {
      cursor: pointer;
    }

    &.active {
      border-color: ${(props) => props.theme.accent};
    }
  }

  .checkbox {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .checkbox-info {
    /* line up with the label text: 16px box + 10px gap */
    margin: 4px 0 0 26px;
    font-size: 90%;
    color: ${(props) => props.theme.secondaryText};
  }
`;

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
      <ClearBrowsingDataList>
        <label className={classNames({ active: clearCache })}>
          <div className="checkbox">
            <Checkbox
              id="clear-cache-checkbox"
              checked={clearCache}
              onChange={() => setClearCache((clear) => !clear)}
            />
            {T(["prompt.clear_browsing_data.category.cache"])}
          </div>
          {cacheSize === null ? null : (
            <div className="checkbox-info">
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
        <label className={classNames({ active: clearCookies })}>
          <div className="checkbox">
            <Checkbox
              id="clear-cookies-checkbox"
              checked={clearCookies}
              onChange={() => setClearCookies((clear) => !clear)}
            />
            {T(["prompt.clear_browsing_data.category.cookies"])}
          </div>
          <div className="checkbox-info">
            {T(["prompt.clear_browsing_data.cookies_info"])}
          </div>
        </label>
      </ClearBrowsingDataList>
    </ModalWidgetDiv>
  );
};

export default ClearBrowsingData;
