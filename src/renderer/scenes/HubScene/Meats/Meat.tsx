import { ambientTab } from "common/util/navigation";
import React from "react";
import Button from "renderer/basics/Button";
import LoadingCircle from "renderer/basics/LoadingCircle";
import { useAppDispatch, useAppSelector } from "renderer/hooks/redux";
import { useTab } from "renderer/hooks/useTab";
import { MeatProps } from "renderer/scenes/HubScene/Meats/types";
import styled from "renderer/styles";
import { T, _ } from "renderer/t";
import BrowserBar from "renderer/pages/BrowserPage/BrowserBar";
import Page from "renderer/pages/common/Page";
import { actions } from "common/actions";
import modals from "renderer/modals";

import CrashyPage from "renderer/pages/CrashyPage";
import CavePage from "renderer/pages/CavePage";
import GamePage from "renderer/pages/GamePage";
import InstallPage from "renderer/pages/InstallPage";
import FeaturedPage from "renderer/pages/FeaturedPage";
import LibraryPage from "renderer/pages/LibraryPage";
import BundlePage from "renderer/pages/BundlePage";
import OwnedPage from "renderer/pages/LibraryPage/OwnedPage";
import InstalledPage from "renderer/pages/LibraryPage/InstalledPage";
import LocationsPage from "renderer/pages/LocationsPage";
import LocationPage from "renderer/pages/LocationPage";
import BrowserPage from "renderer/pages/BrowserPage";
import NewTabPage from "renderer/pages/NewTabPage";
import CollectionPage from "renderer/pages/CollectionPage";
import CollectionsPage from "renderer/pages/CollectionsPage";
import AppLogPage from "renderer/pages/AppLogPage";
import DashboardPage from "renderer/pages/DashboardPage";
import DownloadsPage from "renderer/pages/DownloadsPage";
import PreferencesPage from "renderer/pages/PreferencesPage";
import ScanInstallLocationsPage from "renderer/pages/ScanInstallLocationsPage";
import UploadPage from "renderer/pages/UploadPage";

const ErrorDiv = styled.div`
  display: block;
  overflow: hidden;
  margin: 20px;
  width: 100%;
`;

const ErrorContents = styled.div`
  overflow-y: scroll;
  max-height: fill-available;
  padding: 20px 0;

  pre {
    font-family: monospace;
    font-size: 12px;
    line-height: 1.4;
  }
`;

const ErrorHeader = styled.div`
  display: flex;
  flex-direction: row;
  align-items: center;
`;

const ErrorButtons = styled.div`
  margin: 20px 0;
  display: flex;
  flex-direction: row;
  align-items: center;
`;

const ErrorSpacer = styled.div`
  height: 1px;
  width: 8px;
`;

interface MeatErrorProps {
  url: string | undefined;
  error: any;
  info: any;
  loading: boolean;
  onReload: () => void;
}

const MeatError = ({ url, error, info, loading, onReload }: MeatErrorProps) => {
  const dispatch = useAppDispatch();

  const onReportIssue = () => {
    dispatch(
      actions.openModal(
        modals.sendFeedback.make({
          wind: "root",
          title: _("prompt.show_error.generic_message"),
          widgetParams: {
            log: `While rendering ${url}, caught:\n${
              error && error.stack ? error.stack : String(error)
            }`,
          },
        })
      )
    );
  };

  return (
    <ErrorDiv>
      <ErrorHeader>
        <h3>itch has encountered a rendering error</h3>
      </ErrorHeader>

      <ErrorButtons>
        <Button icon="repeat" onClick={onReload}>
          {loading ? <LoadingCircle progress={-1} /> : "Reload"}
        </Button>
        <ErrorSpacer />
        <Button icon="bug" onClick={onReportIssue}>
          {T(["menu.help.report_issue"])}
        </Button>
      </ErrorButtons>

      <details>
        <summary>View details for nerds</summary>
        <ErrorContents>
          <p>
            <pre>
              {error
                ? error.stack
                  ? error.stack
                  : String(error)
                : "(no error)"}
            </pre>
          </p>
          <p>
            <pre>{info ? info.componentStack : "(no component stack)"}</pre>
          </p>
        </ErrorContents>
      </details>
    </ErrorDiv>
  );
};

interface BoundaryProps {
  url: string | undefined;
  children: React.ReactNode;
}

interface BoundaryState {
  hasError: boolean;
  loading: boolean;
  error?: any;
  info?: any;
  lastURL: string | null | undefined;
}

// error boundaries can only be written as classes. Catches render errors
// of a page, and forgets them when the tab goes to another url
class MeatBoundary extends React.PureComponent<BoundaryProps, BoundaryState> {
  override state: BoundaryState = {
    hasError: false,
    loading: false,
    lastURL: null,
  };

  static getDerivedStateFromProps(
    props: BoundaryProps,
    state: BoundaryState
  ): Partial<BoundaryState> | null {
    if (props.url !== state.lastURL) {
      return {
        hasError: false,
        loading: false,
        error: null,
        info: null,
        lastURL: props.url,
      };
    }
    return null;
  }

  override componentDidCatch(error: any, info: any) {
    this.setState({
      hasError: true,
      loading: false,
      error,
      info,
    });
  }

  override render() {
    const { hasError, error, info, loading } = this.state;
    if (hasError) {
      return (
        <MeatError
          url={this.props.url}
          error={error}
          info={info}
          loading={loading}
          onReload={this.reload}
        />
      );
    }
    return this.props.children;
  }

  reload = () => {
    this.setState({ loading: true });
    setTimeout(() => {
      this.setState({ hasError: false, loading: false });
    }, 400);
  };
}

function getConcrete(
  isBrowser: boolean | undefined,
  internalPage: string | undefined,
  firstPathElement: string | undefined,
  secondPathElement: string | undefined
): React.ComponentType<MeatProps> | null {
  if (isBrowser) {
    return BrowserPage;
  }

  switch (internalPage) {
    case "library":
      switch (firstPathElement) {
        case "owned":
          return OwnedPage;
        case "installed":
          return InstalledPage;
        case "bundles":
          if (secondPathElement) {
            return BundlePage;
          } else {
            return LibraryPage;
          }
        default:
          return LibraryPage;
      }
    case "games":
      return GamePage;
    case "caves":
      return CavePage;
    case "install":
      return InstallPage;
    case "featured":
      return FeaturedPage;
    case "collections":
      if (firstPathElement) {
        return CollectionPage;
      } else {
        return CollectionsPage;
      }
    case "locations":
      if (firstPathElement) {
        return LocationPage;
      } else {
        return LocationsPage;
      }
    case "dashboard":
      return DashboardPage;
    case "upload":
      return UploadPage;
    case "downloads":
      return DownloadsPage;
    case "preferences":
      return PreferencesPage;
    case "applog":
      return AppLogPage;
    case "crashy":
      return CrashyPage;
    case "new-tab":
      return NewTabPage;
    case "scan-install-locations":
      return ScanInstallLocationsPage;
    default:
      return null;
  }
}

const Meat = ({ visible, sequence }: MeatProps) => {
  const tab = useTab();
  const url = useAppSelector((rs) => ambientTab(rs, { tab }).location?.url);
  const isBrowser = useAppSelector(
    (rs) => ambientTab(rs, { tab }).location?.isBrowser
  );
  const internalPage = useAppSelector(
    (rs) => ambientTab(rs, { tab }).location?.internalPage
  );
  const firstPathElement = useAppSelector(
    (rs) => ambientTab(rs, { tab }).location?.firstPathElement
  );
  const secondPathElement = useAppSelector(
    (rs) => ambientTab(rs, { tab }).location?.secondPathElement
  );

  const ConcreteMeat = getConcrete(
    isBrowser,
    internalPage,
    firstPathElement,
    secondPathElement
  );

  return (
    <MeatBoundary url={url}>
      {ConcreteMeat ? (
        <ConcreteMeat visible={visible} sequence={sequence} />
      ) : (
        <Page>
          <BrowserBar />
          <div>Invalid url: {JSON.stringify(url)}</div>
        </Page>
      )}
    </MeatBoundary>
  );
};

// Meats renders again on every change to any tab, a tab's page should not
export default React.memo(Meat);
