import { IntlMessageFormat } from "intl-messageformat";
import { FormattedMessage, IntlShape } from "react-intl";
import { collapseIntlChunks, stripRichTags } from "common/format/t";

export function T(input: any): JSX.Element | string {
  if (Array.isArray(input)) {
    const id = input[0];
    const valuesIn = input[1] || {};
    const { defaultValue = null, ...values } = valuesIn;
    return (
      <FormattedMessage id={id} values={values} defaultMessage={defaultValue} />
    );
  } else {
    return input;
  }
}

export function TString(intl: IntlShape, input: any): string {
  if (Array.isArray(input)) {
    const id = input[0];
    const valuesIn = input[1] || {};
    const { defaultValue = "", ...values } = valuesIn;
    if (intl.messages[id]) {
      return intl.formatMessage({ id }, { ...stripRichTags, ...values });
    } else {
      try {
        const formatter = new IntlMessageFormat(defaultValue, intl.locale);
        return collapseIntlChunks(
          formatter.format<string>({ ...stripRichTags, ...values })
        );
      } catch (e) {
        return defaultValue;
      }
    }
  } else {
    return input;
  }
}

export { _ } from "common/format/t";
