import React, { useEffect, useMemo, useRef, useState } from "react";
import { FormattedTime, FormattedDate } from "react-intl";
import Filler from "renderer/basics/Filler";
import IconButton from "renderer/basics/IconButton";
import SelectRow from "renderer/basics/SelectRow";
import styled from "renderer/styles";
import { T } from "renderer/t";
import Button from "renderer/basics/Button";

// time, module, message
const numColumns = 3;

const levels = {
  default: "user",
  "60": "fatal",
  "50": "error",
  "40": "warn",
  "30": "info",
  "20": "debug",
  "10": "trace",
} as { [key: string]: string };

const reverseLevels = {
  fatal: "60",
  error: "50",
  warn: "40",
  info: "30",
  debug: "20",
  trace: "10",
};

const LogContainer = styled.div`
  width: 100%;
  height: 100%;
`;

const LogControls = styled.div`
  padding-bottom: 1em;
  display: flex;
  flex-direction: row;
  align-items: center;
`;

const LogTable = styled.table`
  background: ${(props) => props.theme.sidebarBackground};
  width: 100%;
  height: 100%;

  tbody {
    overflow-y: scroll;
    height: 100%;
    user-select: text;

    display: block;
    tr {
      display: table;
    }
  }

  td {
    padding: 0 0.5em;
    padding-left: 0;
    line-height: 1.4;
    color: ${(props) => props.theme.secondaryText};
    font-size: ${(props) => props.theme.fontSizes.smaller};

    &.fatal {
      background: #cd3131;
      color: white;
    }

    &.error {
      color: #c53030;
    }

    &.warn {
      color: #d3d310;
    }

    &.info {
      color: #138ba8;
    }

    &.debug {
      color: #357ac6;
    }

    &.timecol,
    &.modcol {
      white-space: nowrap;
    }

    &.msgcol {
      white-space: pre-wrap;
    }

    &.timecol {
      color: ${(props) => props.theme.ternaryText};
    }
  }
`;

const levelOptions = [
  { label: ["log.level.debug"], value: reverseLevels["debug"] },
  { label: ["log.level.info"], value: reverseLevels["info"] },
  { label: ["log.level.warning"], value: reverseLevels["warn"] },
  { label: ["log.level.error"], value: reverseLevels["error"] },
];
const linesPerPage = 250;

// lines that aren't json log entries are kept as plain strings
function parseEntries(log: string): any[] {
  return log.split("\n").map((x) => {
    // TODO: use fast-json-parse instead ?
    try {
      const entry = JSON.parse(x);
      return entry.hasOwnProperty("msg") ? entry : x;
    } catch (e) {
      return x;
    }
  });
}

function isOtherDay(a: Date, b: Date | null) {
  return (
    !b ||
    a.getUTCDate() != b.getUTCDate() ||
    a.getUTCMonth() != b.getUTCMonth() ||
    a.getUTCFullYear() != b.getUTCFullYear()
  );
}

interface Props {
  log: string;
  className?: string;
  extraControls?: JSX.Element;
}

const Log = ({ log, className, extraControls }: Props) => {
  const [level, setLevel] = useState(reverseLevels["info"]);
  const [maxLines, setMaxLines] = useState(linesPerPage);
  const tbody = useRef<HTMLTableSectionElement>(null);

  const scrollDown = () => {
    if (tbody.current) {
      tbody.current.scrollTop = tbody.current.scrollHeight;
    }
  };

  // start at the newest entries
  useEffect(scrollDown, []);

  // logs can be several megabytes, don't parse them again on every render
  const allEntries = useMemo(() => parseEntries(log || ""), [log]);

  const minLevel = parseInt(level, 10);
  const matching = allEntries.filter((x) =>
    x.level ? x.level >= minLevel : false
  );
  const hasMore = matching.length > maxLines;
  const entries = matching.slice(-maxLines);

  return (
    <LogContainer className={className}>
      <LogControls>
        <label>
          {T(["log.level"])}
          {": "}
          <SelectRow options={levelOptions} value={level} onChange={setLevel} />
        </label>
        {extraControls}
        <Filler />
        <IconButton icon="caret-down" onClick={scrollDown} />
      </LogControls>
      <LogTable>
        <tbody ref={tbody}>
          {hasMore ? (
            <tr>
              <td colSpan={numColumns}>
                <div style={{ margin: "20px" }}>
                  <Button
                    onClick={() =>
                      setMaxLines((maxLines) => maxLines + linesPerPage)
                    }
                    label="Load more..."
                  />
                </div>
              </td>
            </tr>
          ) : null}
          {entries.map((x, i) => {
            if (!x.hasOwnProperty("msg")) {
              return (
                <tr key={i}>
                  <td colSpan={numColumns}>{x}</td>
                </tr>
              );
            }

            const previous = entries[i - 1];
            const startsDay =
              x.time &&
              isOtherDay(
                new Date(x.time),
                previous && previous.time ? new Date(previous.time) : null
              );

            return (
              <React.Fragment key={i}>
                {startsDay ? (
                  <tr>
                    <td colSpan={numColumns}>
                      <FormattedDate
                        month="long"
                        year="numeric"
                        day="numeric"
                        value={x.time}
                      />
                    </td>
                  </tr>
                ) : null}
                <tr>
                  <td className="timecol">
                    <FormattedTime value={x.time} />
                  </td>
                  <td className="modcol">
                    {x.name ? <span>{x.name}</span> : null}
                  </td>
                  <td className={levels[x.level] + " msgcol"}>{x.msg}</td>
                </tr>
              </React.Fragment>
            );
          })}
        </tbody>
      </LogTable>
    </LogContainer>
  );
};

export default Log;
