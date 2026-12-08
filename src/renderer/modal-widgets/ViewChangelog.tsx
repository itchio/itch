import { getErrorMessage } from "common/butlerd/errors";
import { actions } from "common/actions";
import urls from "common/constants/urls";
import React, { useEffect, useRef, useState } from "react";
import { useIntl } from "react-intl";
import Button from "renderer/basics/Button";
import { github } from "renderer/bridge";
import Link from "renderer/basics/Link";
import Markdown from "renderer/basics/Markdown";
import env from "renderer/env";
import { useAppDispatch } from "renderer/hooks/redux";
import { ModalWidgetDiv } from "renderer/modal-widgets/styles";
import { TabList, TabPanel } from "renderer/basics/Tabs";
import { T, TString } from "renderer/t";
import classNames from "classnames";
import styles from "./ViewChangelog.module.css";

type RepoKey = "itch" | "butler" | "itchSetup";

interface RepoConfig {
  label: string;
  repoUrl: string;
  releasesUrl: string;
}

interface GitHubRelease {
  id: number;
  tag_name: string;
  name: string | null;
  published_at: string;
  body: string;
}

interface GitHubApiRelease extends GitHubRelease {
  draft: boolean;
  prerelease: boolean;
}

interface RepoState {
  releases: GitHubRelease[];
  loading: boolean;
  loaded: boolean;
  error: string | null;
}

const repoOrder: RepoKey[] = ["itch", "butler", "itchSetup"];

const repoConfigs: Record<RepoKey, RepoConfig> = {
  itch: {
    label: "itch",
    repoUrl: urls.itchRepo,
    releasesUrl: urls.releasesPage,
  },
  butler: {
    label: "butler",
    repoUrl: urls.butlerRepo,
    releasesUrl: urls.butlerReleasesPage,
  },
  itchSetup: {
    label: "itch-setup",
    repoUrl: urls.itchSetupRepo,
    releasesUrl: urls.itchSetupReleasesPage,
  },
};

const emptyRepoState = (): RepoState => ({
  releases: [],
  loading: false,
  loaded: false,
  error: null,
});

function LoadingState() {
  return (
    <div className={styles.loadingList}>
      <div className={styles.loadingCard}>
        <div className={classNames(styles.loadingLine, styles.large)} />
        <div className={classNames(styles.loadingLine, styles.small)} />
        <div className={classNames(styles.loadingLine, styles.medium)} />
      </div>
      <div className={styles.loadingCard}>
        <div className={classNames(styles.loadingLine, styles.large)} />
        <div className={classNames(styles.loadingLine, styles.small)} />
        <div className={classNames(styles.loadingLine, styles.medium)} />
      </div>
      <div className={styles.loadingCard}>
        <div className={classNames(styles.loadingLine, styles.large)} />
        <div className={classNames(styles.loadingLine, styles.small)} />
      </div>
    </div>
  );
}

function hasDistinctReleaseTag(title: string, tagName: string): boolean {
  const normalizedTitle = normalizeReleaseLabel(title);
  const normalizedTag = normalizeReleaseLabel(tagName);
  return normalizedTag.length > 0 && normalizedTitle !== normalizedTag;
}

function normalizeReleaseLabel(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

async function fetchReleases(repoKey: RepoKey): Promise<GitHubRelease[]> {
  const perPage = repoKey === "itch" ? 30 : 10;
  const releasesApiUrl =
    repoConfigs[repoKey].repoUrl.replace("github.com", "api.github.com/repos") +
    `/releases?per_page=${perPage}`;

  const data: GitHubApiRelease[] = await github.fetchReleases(releasesApiUrl);

  let releases = data
    .filter((release) => !release.draft && !release.prerelease)
    .map((release) => ({
      id: release.id,
      tag_name: release.tag_name,
      name: release.name,
      published_at: release.published_at,
      body: release.body,
    }));

  // Stable "itch" builds should not display canary-tagged app releases.
  if (repoKey === "itch" && env.appName === "itch") {
    releases = releases.filter((release) => !/-canary/i.test(release.tag_name));
  }
  return releases;
}

const Release = ({
  release,
  repoUrl,
}: {
  release: GitHubRelease;
  repoUrl: string;
}) => {
  const intl = useIntl();
  const title = (release.name || release.tag_name || "").trim();

  return (
    <section className={styles.release}>
      <div className={styles.releaseHeader}>
        <div className={styles.releaseTitle}>
          <h3>{title}</h3>
        </div>
        <div className={styles.releaseMeta}>
          {hasDistinctReleaseTag(title, release.tag_name) ? (
            <span className={styles.tag}>{release.tag_name}</span>
          ) : null}
          <time>
            {intl.formatDate(release.published_at, {
              year: "numeric",
              month: "short",
              day: "numeric",
            })}
          </time>
        </div>
      </div>
      {release.body ? (
        <div className={styles.releaseBody}>
          <Markdown source={release.body} externalLinks repoUrl={repoUrl} />
        </div>
      ) : (
        <p className={styles.emptyBody}>{T(["changelog.no_notes"])}</p>
      )}
    </section>
  );
};

interface RepoPanelProps {
  repoKey: RepoKey;
  repoState: RepoState;
  onRetry: () => void;
  onOpenReleasesPage: () => void;
}

const RepoPanel = ({
  repoKey,
  repoState,
  onRetry,
  onOpenReleasesPage,
}: RepoPanelProps) => {
  const repoConfig = repoConfigs[repoKey];
  const { loading, loaded, error, releases } = repoState;

  // not loaded and no error means the first fetch hasn't started yet
  if (loading || (!loaded && !error)) {
    return <LoadingState />;
  }

  if (error) {
    return (
      <div className={styles.status}>
        <h3>{T(["changelog.load_error"])}</h3>
        <p>{error}</p>
        <Button label={T(["game.install.try_again"])} onClick={onRetry} />
      </div>
    );
  }

  if (releases.length === 0) {
    return (
      <div className={styles.status}>
        <h3>{T(["changelog.no_releases"])}</h3>
        <p>{T(["changelog.no_releases_detail", { name: repoConfig.label }])}</p>
      </div>
    );
  }

  return (
    <>
      {releases.map((release) => (
        <Release
          key={release.id}
          release={release}
          repoUrl={repoConfig.repoUrl}
        />
      ))}
      <div className={styles.allReleases}>
        <Link onClick={onOpenReleasesPage} label={T(["changelog.see_all"])} />
      </div>
    </>
  );
};

const ViewChangelog = () => {
  const dispatch = useAppDispatch();
  const intl = useIntl();
  const [activeTab, setActiveTab] = useState<RepoKey>("itch");
  const [repoStates, setRepoStates] = useState<Record<RepoKey, RepoState>>(
    () => ({
      itch: emptyRepoState(),
      butler: emptyRepoState(),
      itchSetup: emptyRepoState(),
    })
  );

  // repoStates only says a fetch started once it has rendered
  const inFlight = useRef(new Set<RepoKey>());

  const updateRepo = (repoKey: RepoKey, changes: Partial<RepoState>) => {
    setRepoStates((repoStates) => ({
      ...repoStates,
      [repoKey]: { ...repoStates[repoKey], ...changes },
    }));
  };

  const fetchReleasesForRepo = async (repoKey: RepoKey, force = false) => {
    if (inFlight.current.has(repoKey)) {
      return;
    }
    if (repoStates[repoKey].loaded && !force) {
      return;
    }

    inFlight.current.add(repoKey);
    updateRepo(repoKey, { loading: true, error: null });
    try {
      const releases = await fetchReleases(repoKey);
      updateRepo(repoKey, { releases, loading: false, loaded: true });
    } catch (e) {
      updateRepo(repoKey, {
        loading: false,
        error: getErrorMessage(e) || TString(intl, ["changelog.fetch_failed"]),
      });
    } finally {
      inFlight.current.delete(repoKey);
    }
  };

  useEffect(() => {
    fetchReleasesForRepo("itch");
  }, []);

  const onTabSelected = (tabIndex: number) => {
    const nextRepoKey = repoOrder[tabIndex] || "itch";
    setActiveTab(nextRepoKey);
    fetchReleasesForRepo(nextRepoKey);
  };

  const openReleasesPage = (repoKey: RepoKey) => {
    dispatch(
      actions.openInExternalBrowser({ url: repoConfigs[repoKey].releasesUrl })
    );
  };

  return (
    <ModalWidgetDiv className={styles.dialog}>
      <TabList
        id="changelog"
        labels={repoOrder.map((repoKey) => repoConfigs[repoKey].label)}
        selectedIndex={repoOrder.indexOf(activeTab)}
        onSelect={onTabSelected}
      />

      <div className={styles.headerBar}>
        <div className={styles.headerMeta}>
          <h2>{T(["changelog.recent_releases"])}</h2>
          <p>
            {T([
              "changelog.description",
              { name: repoConfigs[activeTab].label },
            ])}
          </p>
        </div>
        <Link
          onClick={() => openReleasesPage(activeTab)}
          label={T(["changelog.open_on_github"])}
        />
      </div>

      <TabPanel
        key={activeTab}
        id="changelog"
        selectedIndex={repoOrder.indexOf(activeTab)}
        className={styles.releases}
      >
        <RepoPanel
          repoKey={activeTab}
          repoState={repoStates[activeTab]}
          onRetry={() => fetchReleasesForRepo(activeTab, true)}
          onOpenReleasesPage={() => openReleasesPage(activeTab)}
        />
      </TabPanel>
    </ModalWidgetDiv>
  );
};

export default ViewChangelog;
