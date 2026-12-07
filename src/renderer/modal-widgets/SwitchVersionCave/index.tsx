import { actions } from "common/actions";
import { Build } from "common/butlerd/messages";
import { DAY_MONTH_FORMAT, MONTH_YEAR_FORMAT } from "common/format/datetime";
import { ModalWidgetProps } from "common/modals";
import {
  SwitchVersionCaveParams,
  SwitchVersionCaveResponse,
} from "common/modals/types";
import { ambientWind } from "common/util/navigation";
import React from "react";
import Icon from "renderer/basics/Icon";
import { useAppDispatch } from "renderer/hooks/redux";
import { ModalWidgetDiv } from "renderer/modal-widgets/styles";
import CustomDate from "renderer/modal-widgets/SwitchVersionCave/CustomDate";
import { T } from "renderer/t";
import classNames from "classnames";
import shared from "renderer/shared.module.css";
import styles from "./SwitchVersionCave.module.css";

function monthFor(b: Build): number {
  if (!b.updatedAt) {
    return 0;
  }
  const date = new Date(b.updatedAt);
  return date.getFullYear() * 12 + date.getMonth();
}

interface BuildRowProps {
  build: Build;
  onClick: () => void;
}

const BuildRow = ({ build, onClick }: BuildRowProps) => {
  const version = build.userVersion || build.version;
  const updatedAt = build.updatedAt;

  return (
    <button
      type="button"
      className={classNames(shared.resetButton, styles.build)}
      onClick={onClick}
    >
      <Icon icon="history" />
      {version ? (
        <div className={styles.version}>
          {T(["prompt.revert.version", { version }])}
        </div>
      ) : null}
      <div className={styles.id}>{`#${build.id}`}</div>
      <div
        className={styles.date}
        data-rh={updatedAt ? JSON.stringify({ date: updatedAt }) : undefined}
      >
        {updatedAt ? (
          <CustomDate date={updatedAt} format={DAY_MONTH_FORMAT} />
        ) : null}
      </div>
    </button>
  );
};

type Props = ModalWidgetProps<
  SwitchVersionCaveParams,
  SwitchVersionCaveResponse
>;

const SwitchVersionCave = ({ modal }: Props) => {
  const dispatch = useAppDispatch();
  const { builds } = modal.widgetParams;

  // the response is the build's position in the list the dialog was given
  const onPick = (index: number) => {
    const res: SwitchVersionCaveResponse = { index };
    dispatch(
      actions.closeModal({
        wind: ambientWind(),
        id: modal.id,
        action: actions.modalResponse(res),
      })
    );
  };

  const buildElements: JSX.Element[] = [];
  if (!builds || builds.length === 0) {
    buildElements.push(
      <React.Fragment key="none">
        {T(["prompt.revert.no_other_version"])}
      </React.Fragment>
    );
  } else {
    let lastMonth = 0;
    builds.forEach((build, index) => {
      const month = monthFor(build);
      if (month != lastMonth) {
        const monthDate = build.updatedAt;
        if (monthDate) {
          buildElements.push(
            <div key={`month-${month}`} className={styles.month}>
              <CustomDate
                date={new Date(monthDate)}
                format={MONTH_YEAR_FORMAT}
              />
            </div>
          );
        }
        lastMonth = month;
      }
      buildElements.push(
        <BuildRow key={build.id} build={build} onClick={() => onPick(index)} />
      );
    });
  }

  return (
    <ModalWidgetDiv>
      <div className={styles.builds}>{buildElements}</div>
    </ModalWidgetDiv>
  );
};

export default SwitchVersionCave;
