import { ExploreJsonParams, ExploreJsonResponse } from "common/modals/types";
import React from "react";
import { ModalWidgetDiv } from "renderer/modal-widgets/styles";
import styles from "./ExploreJson.module.css";
import { ModalWidgetProps } from "common/modals";
import JsonInspector from "renderer/basics/JsonInspector";

const ExploreJson = (props: Props) => {
  const { data } = props.modal.widgetParams;

  return (
    <ModalWidgetDiv>
      <div className={styles.tree}>
        <JsonInspector data={data} />
      </div>
    </ModalWidgetDiv>
  );
};

interface Props
  extends ModalWidgetProps<ExploreJsonParams, ExploreJsonResponse> {}

export default ExploreJson;
