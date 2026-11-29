import React, { useState } from "react";
import { IntlProvider } from "react-intl";
import { useAppSelector } from "renderer/hooks/redux";
import { theme, ThemeProvider, StyleSheetManager } from "renderer/styles";
import AppContents from "renderer/App/AppContents";
import equal from "react-fast-compare";

const enableProfiling = process.env.ITCH_ENABLE_PROFILING === "1";

// The only rich-text tags allowed in locale strings. String contexts
// (TString, main-process t) collapse these to plain text instead.
const defaultRichTextElements = {
  strong: (chunks: React.ReactNode) => <strong>{chunks}</strong>,
  em: (chunks: React.ReactNode) => <em>{chunks}</em>,
  code: (chunks: React.ReactNode) => <code>{chunks}</code>,
};

type Messages = { [id: string]: string };

interface IntlState {
  // what the store had when this was built
  locale: string;
  localeMessages: Messages;
  fallbackMessages: Messages;

  // what IntlProvider gets
  resolvedLocale: string;
  messages: Messages;
  version: number;
}

function buildIntlState(
  locale: string,
  localeMessages: Messages,
  fallbackMessages: Messages,
  version: number
): IntlState {
  let resolvedLocale = locale;
  let resolvedMessages = localeMessages;
  if (!isLocaleValid(locale)) {
    console.warn(`Invalid locale "${locale}", falling back to English`);
    resolvedLocale = "en";
    resolvedMessages = fallbackMessages;
  }

  return {
    locale,
    localeMessages,
    fallbackMessages,
    resolvedLocale,
    messages: { ...fallbackMessages, ...resolvedMessages },
    version,
  };
}

const logProfile: React.ProfilerOnRenderCallback = (
  id,
  phase,
  actualTime,
  baseTime,
  startTime,
  commitTime
) => {
  console.log(`${id}'s ${phase} phase:`);
  console.log(`Actual time: ${actualTime}`);
  console.log(`Base time: ${baseTime}`);
  console.log(`Start time: ${startTime}`);
  console.log(`Commit time: ${commitTime}`);
};

const App = () => {
  const locale = useAppSelector((rs) => normalizeLocale(rs.i18n.lang));
  const localeMessages = useAppSelector((rs): Messages => {
    const { strings, lang } = rs.i18n;
    return strings[lang] || strings[lang.substring(0, 2)] || emptyObj;
  });
  const fallbackMessages = useAppSelector(
    (rs): Messages => rs.i18n.strings.en || emptyObj
  );

  // the store hands out new objects for the same strings, so compare by
  // value: a new version remounts everything under IntlProvider
  const [intl, setIntl] = useState(() =>
    buildIntlState(locale, localeMessages, fallbackMessages, 1)
  );
  if (
    locale !== intl.locale ||
    !equal(localeMessages, intl.localeMessages) ||
    !equal(fallbackMessages, intl.fallbackMessages)
  ) {
    setIntl(
      buildIntlState(locale, localeMessages, fallbackMessages, intl.version + 1)
    );
  }

  const contents = (
    <IntlProvider
      key={intl.version}
      locale={intl.resolvedLocale}
      messages={intl.messages}
      defaultRichTextElements={defaultRichTextElements}
    >
      <StyleSheetManager disableVendorPrefixes>
        <ThemeProvider theme={theme}>
          <AppContents />
        </ThemeProvider>
      </StyleSheetManager>
    </IntlProvider>
  );

  if (enableProfiling) {
    return (
      <React.Profiler id="app" onRender={logProfile}>
        {contents}
      </React.Profiler>
    );
  }
  return contents;
};

const emptyObj = {};

function isLocaleValid(locale: string): boolean {
  try {
    Intl.NumberFormat.supportedLocalesOf(locale);
    return true;
  } catch (e) {
    return false;
  }
}

// Normalize locale codes to BCP 47 format (e.g. pt_BR -> pt-BR)
function normalizeLocale(locale: string): string {
  return locale.replace(/_/g, "-");
}

export default App;
