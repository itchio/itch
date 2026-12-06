import urls from "common/constants/urls";
import React from "react";
import Icon from "renderer/basics/Icon";
import { useAppSelector } from "renderer/hooks/redux";
import styles from "renderer/pages/PreferencesPage/ProxySettings.module.css";
import { T } from "renderer/t";

const ProxySettings = () => {
  const proxy = useAppSelector((rs) => rs.system.proxy);
  const proxySource = useAppSelector((rs) => rs.system.proxySource);

  return (
    <span className={styles.proxySettings}>
      <Icon icon="earth" />
      &nbsp;{T(["preferences.proxy_server_address"])}
      {proxy ? (
        <span className={styles.value} data-rh-at="right" data-rh={proxySource}>
          {proxy}
        </span>
      ) : (
        <span className={styles.value}>
          {T(["preferences.proxy_server_source.direct"])}
        </span>
      )}{" "}
      <a href={urls.proxyDocs}>{T(["docs.learn_more"])}</a>
    </span>
  );
};

export default ProxySettings;
