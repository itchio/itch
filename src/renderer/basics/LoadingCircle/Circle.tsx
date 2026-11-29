import React from "react";

// shamelessly stolen, err, adapted, from https://github.com/react-component/progress

interface Props {
  percent: number;
  gapDegree?: number;
  trailWidth: number;
  trailColor: string;
  strokeWidth: number;
  strokeColor: string;
  strokeLinecap?: "inherit" | "butt" | "round" | "square";
  style?: React.CSSProperties;
}

const Circle = ({
  percent,
  gapDegree = 0,
  trailWidth,
  trailColor,
  strokeWidth,
  strokeColor,
  strokeLinecap,
  style,
}: Props) => {
  const radius = 50 - strokeWidth / 2;
  const pathString = `M 50,50 m 0,${-radius}
     a ${radius},${radius} 0 1 1 0,${2 * radius}
     a ${radius},${radius} 0 1 1 0,${-2 * radius}`;
  const len = Math.PI * 2 * radius;
  const trailPathStyle = {
    strokeDasharray: `${len - gapDegree}px ${len}px`,
    strokeDashoffset: `-${gapDegree / 2}px`,
  };
  const strokePathStyle = {
    strokeDasharray: `${(percent / 100) * (len - gapDegree)}px ${len}px`,
    strokeDashoffset: `-${gapDegree / 2}px`,
  };

  return (
    <svg className="circle" viewBox="0 0 100 100" style={style}>
      <path
        className={`circle-trail`}
        d={pathString}
        stroke={trailColor}
        strokeWidth={trailWidth || strokeWidth}
        fillOpacity="0"
        style={trailPathStyle}
      />
      <path
        className={`circle-path`}
        d={pathString}
        strokeLinecap={strokeLinecap}
        stroke={strokeColor}
        strokeWidth={strokeWidth}
        fillOpacity="0"
        style={strokePathStyle}
      />
    </svg>
  );
};

export default Circle;
