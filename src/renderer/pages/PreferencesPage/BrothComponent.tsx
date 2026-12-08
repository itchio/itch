import { actions } from "common/actions";
import { PackageState } from "common/types";
import urls from "common/constants/urls";
import classNames from "classnames";
import React, { useState } from "react";
import DownloadProgressSpan from "renderer/basics/DownloadProgressSpan";
import Icon from "renderer/basics/Icon";
import LoadingCircle from "renderer/basics/LoadingCircle";
import { useAppDispatch, useAppSelector } from "renderer/hooks/redux";
import styles from "renderer/pages/PreferencesPage/BrothComponent.module.css";
import shared from "renderer/shared.module.css";
import { T } from "renderer/t";

const releasesPages: Record<string, string> = {
  itch: urls.releasesPage,
  kitch: urls.releasesPage,
  butler: urls.butlerReleasesPage,
  "itch-setup": urls.itchSetupReleasesPage,
};

const stageIcons: Record<PackageState["stage"], string> = {
  idle: "checkmark",
  assess: "stopwatch",
  download: "download",
  install: "install",
  "need-restart": "repeat",
};

function formatPackageVersion(v: string | undefined): string {
  if (!v) {
    return "∅";
  }

  // Show full version for local dev builds
  if (v.startsWith("head")) {
    return v;
  }

  if (/[a-z0-9]/.test(v)) {
    return v.substr(0, 7);
  }
  return v;
}

const Progress = ({ pkg }: { pkg: PackageState }) => {
  const { progressInfo } = pkg;
  if (progressInfo) {
    const { eta = 0, bps = 0 } = progressInfo;
    return (
      <>
        <LoadingCircle progress={progressInfo.progress} />
        <DownloadProgressSpan eta={eta} bps={bps} downloadsPaused={false} />
      </>
    );
  }

  if (pkg.stage === "assess" || pkg.stage === "install") {
    return (
      <>
        <LoadingCircle progress={-1} />
      </>
    );
  }

  return null;
};

interface DetailsProps {
  name: string;
  pkg: PackageState;
}

const Details = ({ name, pkg }: DetailsProps) => {
  const dispatch = useAppDispatch();

  const executablePath = pkg.versionPrefix
    ? `${pkg.versionPrefix}${pkg.versionPrefix.endsWith("/") ? "" : "/"}${name}`
    : "N/A";
  const installDir = pkg.versionPrefix || "N/A";
  const fullVersion = pkg.version || "N/A";
  const sourceUrl = pkg.channel
    ? `${urls.brothRepo}/${name}/${pkg.channel}`
    : null;
  const releasesUrl: string | undefined = releasesPages[name];

  return (
    <div className={styles.details}>
      <div className={styles.row}>
        <span className={styles.label}>
          {T(["preferences.advanced.components.executable"])}
        </span>
        <span className={styles.value}>{executablePath}</span>
      </div>
      <div className={styles.row}>
        <span className={styles.label}>
          {T(["preferences.advanced.components.version"])}
        </span>
        <span className={styles.value}>{fullVersion}</span>
      </div>
      <div className={styles.row}>
        <span className={styles.label}>
          {T(["preferences.advanced.components.directory"])}
        </span>
        <span className={styles.value}>{installDir}</span>
      </div>
      <div className={styles.row}>
        <span className={styles.label}>
          {T(["preferences.advanced.components.stage"])}
        </span>
        <span className={styles.value}>{pkg.stage}</span>
      </div>
      {pkg.stage === "need-restart" && pkg.availableVersion && (
        <div className={styles.row}>
          <span className={styles.label}>
            {T(["preferences.advanced.components.pending"])}
          </span>
          <span className={styles.value}>{pkg.availableVersion}</span>
        </div>
      )}
      {sourceUrl && (
        <div className={styles.row}>
          <span className={styles.label}>
            {T(["preferences.advanced.components.source"])}
          </span>
          <span className={styles.value}>{sourceUrl}</span>
        </div>
      )}
      {releasesUrl && (
        <div className={styles.row}>
          <span className={styles.label}>
            {T(["preferences.advanced.components.release_notes"])}
          </span>
          <button
            type="button"
            className={classNames(shared.resetButton, styles.link)}
            onClick={() =>
              dispatch(actions.openInExternalBrowser({ url: releasesUrl }))
            }
          >
            {releasesUrl}
          </button>
        </div>
      )}
    </div>
  );
};

const BrothComponent = ({ name }: { name: string }) => {
  const pkg = useAppSelector((rs) => rs.broth.packages[name]);
  const [expanded, setExpanded] = useState(false);

  return (
    <div>
      <button
        type="button"
        className={classNames(shared.resetButton, styles.component)}
        onClick={() => setExpanded((expanded) => !expanded)}
      >
        <Icon
          icon="triangle-right"
          className={classNames(styles.turner, expanded && styles.turned)}
        />
        <Icon icon={stageIcons[pkg.stage]} />
        {name} @ {formatPackageVersion(pkg.version)}
        <Progress pkg={pkg} />
      </button>
      {expanded && <Details name={name} pkg={pkg} />}
    </div>
  );
};

export default BrothComponent;
