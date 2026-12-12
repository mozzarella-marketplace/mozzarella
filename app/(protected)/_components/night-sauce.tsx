import type { FC } from "react";

export const NightSauce: FC<{ className: string }> = ({ className }) => (
  <svg
    viewBox="0 0 32 32"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
    focusable="false"
  >
    <rect x="10" y="2" width="12" height="5" fill="#625574" />
    <rect x="11" y="3" width="10" height="2" fill="#efc76c" />
    <rect x="12" y="7" width="8" height="3" fill="#9da2d2" />
    <rect x="9" y="9" width="14" height="2" fill="#9da2d2" />
    <rect x="7" y="11" width="18" height="16" fill="#9da2d2" />
    <rect x="9" y="27" width="14" height="2" fill="#9da2d2" />
    <rect x="10" y="11" width="12" height="2" fill="#34315f" />
    <rect x="9" y="13" width="14" height="13" fill="#34315f" />
    <rect x="10" y="26" width="12" height="1" fill="#252342" />
    <rect x="10" y="14" width="1" height="8" fill="#7d83bc" />
    <rect x="14" y="15" width="3" height="1" fill="#fff1cc" />
    <rect x="13" y="16" width="2" height="4" fill="#fff1cc" />
    <rect x="14" y="20" width="4" height="1" fill="#fff1cc" />
    <rect x="17" y="19" width="2" height="1" fill="#fff1cc" />
    <rect x="19" y="14" width="1" height="1" fill="#efc76c" />
    <rect x="20" y="17" width="1" height="1" fill="#efc76c" />
    <rect x="12" y="23" width="1" height="1" fill="#efc76c" />
  </svg>
);
