import { actions } from "common/actions";
import reducer from "common/reducers/reducer";
import {
  TabInstance,
  TabInstanceLocation,
  TabInstanceResource,
  TabInstanceStatus,
  QueryParams,
  Action,
} from "common/types";
import equal from "react-fast-compare";
import { internalPageToIcon } from "common/helpers/space";

const initialState: TabInstance = {
  history: [{ url: "itch://new-tab" }],
  currentIndex: 0,
  sleepy: true,
  sequence: 0,
};

const maxHistorySize = 50;

export function trimHistory(ti: TabInstance): TabInstance {
  if (!ti || !ti.history) {
    return ti;
  }

  const historySize = ti.history.length;
  if (historySize <= maxHistorySize) {
    return ti;
  }

  // drop the oldest pages, but never the current one
  const dropped = Math.min(historySize - maxHistorySize, ti.currentIndex);

  return {
    ...ti,
    currentIndex: ti.currentIndex - dropped,
    history: ti.history.slice(dropped, dropped + maxHistorySize),
  };
}

function urlToLocation(url: string): TabInstanceLocation {
  const parsedUrl = new URL(url);
  const protocol = parsedUrl.protocol;
  const pathname = parsedUrl.pathname;
  const hostname = parsedUrl.hostname;
  const query: QueryParams = {};
  for (const [k, v] of parsedUrl.searchParams.entries()) {
    query[k] = v;
  }

  let pathElements: string[] = [];
  if (pathname) {
    pathElements = pathname.replace(/^\//, "").split("/");
  }
  let internalPage: string | undefined;
  let firstPathElement: string | undefined;
  let secondPathElement: string | undefined;
  let firstPathNumber: number;
  let isBrowser = true;
  if (protocol === "itch:") {
    internalPage = hostname;
    isBrowser = false;
  }
  firstPathElement = pathElements[0];
  secondPathElement = pathElements[1];
  firstPathNumber = parseInt(pathElements[0], 10);

  return {
    url,
    protocol,
    pathname,
    hostname,
    query,
    internalPage,
    firstPathElement,
    secondPathElement,
    firstPathNumber,
    isBrowser,
  };
}

const selector = (state: TabInstance): TabInstance => {
  if (typeof state !== "object") {
    return state;
  }

  const { history, currentIndex } = state;
  const page = history[currentIndex];
  let location: TabInstanceLocation | undefined = page
    ? urlToLocation(page.url)
    : undefined;
  let resource: TabInstanceResource | undefined;
  if (page && page.resource) {
    let resourceElements = page.resource.split("/");
    resource = {
      prefix: resourceElements[0],
      suffix: resourceElements[1],
      numericId: parseInt(resourceElements[1], 10),
      value: page.resource,
    };
  }
  let status: TabInstanceStatus = {
    canGoBack: currentIndex > 0,
    canGoForward: currentIndex < history.length - 1,
  };
  if (location) {
    status.icon = internalPageToIcon(location.internalPage);
  }
  if (page) {
    status.label = page.label;
    if (status.label) {
      status.lazyLabel = status.label;
    } else {
      status.lazyLabel = "";
      if (currentIndex > 0) {
        const prevPage = history[currentIndex - 1];
        if (prevPage && prevPage.label) {
          status.lazyLabel = prevPage.label;
        }
      }
    }
  }

  let newState = {
    ...state,
    location,
    resource,
    status,
  };

  if (equal(state, newState)) {
    return state;
  }
  return newState;
};

const baseReducer = reducer<TabInstance>(initialState, (on) => {
  on(actions.tabPageUpdate, (state, action) => {
    const { page } = action.payload;

    let oldPage = state.history[state.currentIndex];
    if (page.url && oldPage.url && page.url !== oldPage.url) {
      // ignore page update for another URL
      return state;
    }

    let newHistory = [...state.history];
    newHistory[state.currentIndex] = { ...oldPage, ...page };

    const { sleepy, ...rest } = state;
    return {
      ...rest,
      history: newHistory,
    };
  });

  on(actions.evolveTab, (state, action) => {
    const { onlyIfMatchingURL, fromWebContents } = action.payload;
    let { url, resource, label, replace } = action.payload;

    let { history, currentIndex } = state;
    if (history[currentIndex].url === url) {
      replace = true;
    } else if (onlyIfMatchingURL) {
      return state;
    }

    if (resource && /^collections\//.test(resource)) {
      url = `itch://${resource}`;
    }

    // the web contents landed on another page than the entry asked for (a
    // redirect), what was known about the requested one does not carry over
    const redirected =
      !!replace && !!fromWebContents && history[currentIndex].url !== url;

    if (!resource && replace && !redirected) {
      // keep the resource in case it's not specified
      resource = history[currentIndex].resource;
    }

    if (!label && replace && !redirected) {
      label = history[currentIndex].label;
    }

    let { visit = 0 } = state;
    if (redirected) {
      history = [...history];
      history[currentIndex] = { url, resource, label };
    } else if (replace) {
      let page = history[currentIndex];
      if (page.url !== url) {
        // scroll positions were for the old url
        const { scrollTop, restoredScrollTop, ...rest } = page;
        page = rest;
      }
      history = [...history];
      history[currentIndex] = {
        ...page,
        url,
        resource: resource || page.resource,
      };
    } else {
      history = [
        ...history.slice(0, currentIndex + 1),
        { url, resource, label },
      ];
      currentIndex = history.length - 1;
      visit++;
    }

    // merge old & new data
    let newState: TabInstance = {
      ...state,
      history,
      currentIndex,
      visit,
    };
    return trimHistory(newState);
  });

  on(actions.tabWentToIndex, (state, action) => {
    const { index } = action.payload;

    if (index >= 0 && index < state.history.length) {
      let newState = {
        ...state,
        currentIndex: index,
        visit: (state.visit ?? 0) + 1,
      };
      let newPage = newState.history[newState.currentIndex];
      newState.history = [...newState.history];
      newState.history[newState.currentIndex] = {
        ...newPage,
        restoredScrollTop: newPage.scrollTop,
      };
      // now I know what you're thinking "whoa hold on, that code above looks silly"
      // well, we can't just assign `newState.history` without making it a new
      // object - if we don't have reference equality, we have nothing.
      return newState;
    }

    return state;
  });

  on(actions.tabLosingWebContents, (state, action) => {
    return {
      ...state,
      loading: false,
    };
  });

  on(actions.tabLoadingStateChanged, (state, action) => {
    const { loading } = action.payload;
    return {
      ...state,
      loading,
    };
  });

  on(actions.tabFocused, (state, action) => {
    if (state.sleepy) {
      const { sleepy, ...rest } = state;
      return rest;
    }
    return state;
  });

  on(actions.tabOpened, (state, action) => {
    const { url, resource } = action.payload;
    return {
      history: [
        {
          url,
          resource,
          label: ["sidebar.loading"],
        },
      ],
      currentIndex: 0,
      sequence: 0,
    };
  });

  on(actions.tabReloaded, (state, action) => {
    return {
      ...state,
      sequence: state.sequence + 1,
    };
  });
});

export default function (
  state: TabInstance | undefined,
  action: Action<any> | null
): TabInstance {
  if (typeof state === "undefined") {
    return selector(initialState);
  }
  if (action) {
    const newState = baseReducer(state, action);
    if (newState === state) {
      // nothing changed, and state already has its derived fields
      return state;
    }
    state = newState;
  }
  return selector(state);
}
