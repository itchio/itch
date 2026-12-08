import { actions } from "common/actions";
import { Build, Platforms } from "common/butlerd/messages";
import platformData from "common/constants/platform-data";
import { fileSize } from "common/format/filesize";
import { MenuTemplate, PushJob } from "common/types";
import { ambientWind, urlForGame } from "common/util/navigation";
import modals from "renderer/modals";
import { useIntl } from "react-intl";
import React, { useState } from "react";
import Icon from "renderer/basics/Icon";
import TimeAgo from "renderer/basics/TimeAgo";
import { useAppDispatch } from "renderer/hooks/redux";
import ExpandedDetails from "renderer/pages/UploadPage/BuildRow/ExpandedDetails";
import { deriveRowData } from "renderer/pages/UploadPage/BuildRow/row-data";
import BuildStatusTag from "renderer/pages/UploadPage/BuildStatusTag";
import { T, TString, _ } from "renderer/t";
import classNames from "classnames";
import shared from "renderer/shared.module.css";
import styles from "renderer/pages/UploadPage/BuildRow/BuildRow.module.css";

function projectInitials(title: string | undefined): string {
  if (!title) return "?";
  const words = title.trim().split(/\s+/);
  if (words.length >= 2) {
    return (words[0][0]! + words[1][0]!).toUpperCase();
  }
  return title.substring(0, 2).toUpperCase();
}

const PLATFORM_KEYS: Array<keyof Platforms> = ["windows", "linux", "osx"];

function platformIcon(platforms: Platforms | undefined): string {
  if (!platforms) return "tag";
  for (const key of PLATFORM_KEYS) {
    if (platforms[key]) return platformData[key].icon;
  }
  return "tag";
}

interface Props {
  /** Server-side build, or null when the row is purely a synthetic in-flight push. */
  build: Build | null;
  /** Local push job matching this row. For rows with no server build it
   *  drives every field; for server rows it overlays live progress / a
   *  terminal status that the server hasn't caught up to yet. Match is by
   *  buildId (set by Publish.Push.BuildAssigned), so no risk of attaching
   *  a fresh push to a historical build on the same channel. */
  pushJob?: PushJob;
  onSetSearch: (search: string) => void;
}

const BuildRow = (props: Props) => {
  const { build, pushJob, onSetSearch } = props;
  const dispatch = useAppDispatch();
  const intl = useIntl();

  // Auto-expand only for cases where the user genuinely wants the
  // detail open: synthetic-only rows (no server build, the row IS the
  // job) and actively-uploading overlays. Don't auto-expand for
  // already-handed-off or terminal overlays — re-mounts (search,
  // filter, polling reorders) would otherwise force the row back open
  // every time, even after the user collapsed it. Lazy useState runs on
  // mount only, matching those semantics.
  const [expanded, setExpanded] = useState(
    () => !build || pushJob?.status === "pushing"
  );

  const data = deriveRowData(build, pushJob);

  const toggle = () => setExpanded((s) => !s);

  const handleCaretClick = (ev: React.MouseEvent) => {
    ev.stopPropagation();
    toggle();
  };

  const handleChannelClick = (ev: React.MouseEvent) => {
    ev.stopPropagation();
    if (!data.channelName) return;
    onSetSearch(data.channelName);
  };

  const handleKebab = (ev: React.MouseEvent) => {
    ev.preventDefault();
    ev.stopPropagation();

    const template: MenuTemplate = [];
    if (data.gameId) {
      if (build?.game) {
        template.push({
          localizedLabel: ["upload.menu.push_new_build"],
          action: actions.openModal(
            modals.pushBuild.make({
              wind: ambientWind(),
              title: ["upload.push_new_build"],
              message: "",
              widgetParams: {
                prefilledGame: build.game,
                prefilledChannel: data.channelName || undefined,
              },
            })
          ),
        });
      }
      template.push({
        localizedLabel: ["upload.menu.view_project"],
        action: actions.navigate({
          wind: ambientWind(),
          url: urlForGame(data.gameId),
          background: true,
        }),
      });
    }
    template.push({
      localizedLabel: ["upload.menu.copy_command"],
      action: actions.copyToClipboard({ text: data.butlerCmd }),
    });
    if (build) {
      template.push({
        localizedLabel: ["upload.menu.copy_build_id"],
        action: actions.copyToClipboard({ text: String(build.id) }),
      });
    }

    // Terminal push jobs can be cleared. For synthetic-only rows that
    // removes the row entirely; for overlay rows on a server build it
    // just clears the local error/cancellation overlay (the server build
    // row stays).
    if (
      pushJob &&
      (pushJob.status === "failed" || pushJob.status === "cancelled")
    ) {
      template.push({ type: "separator" });
      template.push({
        localizedLabel: ["upload.menu.remove"],
        action: actions.dismissPushJob({ jobId: pushJob.id }),
      });
    }

    dispatch(
      actions.popupContextMenu({
        wind: ambientWind(),
        clientX: ev.clientX,
        clientY: ev.clientY,
        template,
      })
    );
  };

  return (
    <div className={styles.row}>
      <div
        className={styles.header}
        onClick={toggle}
        onContextMenu={handleKebab}
      >
        <button
          type="button"
          className={classNames(styles.caret, expanded && styles.open)}
          onClick={handleCaretClick}
          aria-expanded={expanded}
          aria-label={
            expanded
              ? TString(intl, ["upload.build.collapse_details"])
              : TString(intl, ["upload.build.expand_details"])
          }
        >
          <Icon icon="caret-down" />
        </button>
        <div className={styles.project}>
          <div className={styles.thumb}>
            {data.projectCoverUrl ? (
              <img src={data.projectCoverUrl} alt={data.projectTitle} />
            ) : (
              projectInitials(data.projectTitle)
            )}
          </div>
          <div className={styles.projectText}>
            <div className={classNames(shared.singleLine, styles.projectTitle)}>
              {data.projectTitle || "—"}
            </div>
            <div className={classNames(shared.singleLine, styles.projectSlug)}>
              {data.projectSlug}
            </div>
          </div>
        </div>
        <button
          className={styles.channel}
          onClick={handleChannelClick}
          disabled={!data.channelName}
        >
          {data.platforms ? <Icon icon={platformIcon(data.platforms)} /> : null}
          <span>{data.channelName}</span>
        </button>
        <div
          className={classNames(shared.singleLine, styles.version)}
          title={
            data.userVersion ??
            (build?.version ? `v${build.version}` : undefined)
          }
        >
          {data.userVersion ?? (build?.version ? `v${build.version}` : "—")}
        </div>
        <div className={styles.cell}>
          <BuildStatusTag
            build={build ?? undefined}
            pushJob={pushJob ?? null}
          />
        </div>
        <div className={styles.size}>
          <div>{data.archiveSize > 0 ? fileSize(data.archiveSize) : "—"}</div>
          {data.patchSize > 0 ? (
            <div className={styles.patchSize}>
              {T([
                "upload.size.patch_subtext",
                { size: fileSize(data.patchSize) },
              ])}
              {data.patchIsOptimized ? (
                <svg
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  role="img"
                  aria-label={TString(intl, [
                    "upload.size.patch_optimized_hint",
                  ])}
                  data-rh={JSON.stringify(
                    _("upload.size.patch_optimized_hint")
                  )}
                  data-rh-at="top"
                >
                  <path d="M13 2 L4 14 L11 14 L10 22 L20 10 L13 10 Z" />
                </svg>
              ) : null}
            </div>
          ) : null}
        </div>
        <div className={styles.cell}>
          {build?.createdAt ? (
            <TimeAgo date={build.createdAt} />
          ) : pushJob ? (
            <TimeAgo date={new Date(pushJob.createdAt)} />
          ) : (
            "—"
          )}
        </div>
        <button className={styles.kebab} onClick={handleKebab}>
          <Icon icon="more_vert" />
        </button>
      </div>
      {expanded ? (
        <ExpandedDetails build={build} pushJob={pushJob} data={data} />
      ) : null}
    </div>
  );
};

export default React.memo(BuildRow);
