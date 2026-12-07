import type { ReactElement } from "react";
import type { VolunteerProgramTheme } from "@/data/volunteerPrograms";

const strokeProps = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.4,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  vectorEffect: "non-scaling-stroke",
} as const;

function LandscapeMotif() {
  return (
    <g>
      <path
        {...strokeProps}
        opacity="0.35"
        d="M-20 168c46-30 78-6 118-22s58-50 106-44 74 40 116 18 62-38 104-30"
      />
      <path
        {...strokeProps}
        opacity="0.5"
        d="M-20 146c52-24 82 4 122-14s54-42 102-36 68 34 108 14 68-30 108-20"
      />
      <path
        {...strokeProps}
        opacity="0.7"
        d="M-20 124c44-18 76 6 116-10s58-34 104-28 62 28 102 12 70-24 118-14"
      />
      <path
        fill="none"
        stroke="#b8c838"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.85"
        d="M96 214c22-30 8-50 30-68s52-8 62-30-6-38 18-52 54-4 74-24"
      />
      <g {...strokeProps} opacity="0.9">
        <circle cx="300" cy="88" r="20" />
        <path d="M300 74v28M286 88h28" opacity="0.55" />
        <circle cx="300" cy="88" r="29" opacity="0.35" strokeDasharray="3 6" />
      </g>
      <g stroke="#d0ecde" strokeWidth="1.5" strokeLinecap="round" opacity="0.9">
        <path d="M126 108v22M126 130l-8-8M126 130l8-8" fill="none" />
        <path d="M126 108l-9-9M126 108l9-9" fill="none" opacity="0.6" />
        <path d="M206 128v18M206 146l-7-7M206 146l7-7" fill="none" />
        <path d="M206 128l-8-8M206 128l8-8" fill="none" opacity="0.6" />
      </g>
      <g {...strokeProps} opacity="0.55">
        <path d="M52 82h44M52 82v44" />
        <circle cx="52" cy="82" r="2.5" />
        <circle cx="96" cy="82" r="2.5" />
        <circle cx="52" cy="126" r="2.5" />
      </g>
    </g>
  );
}

function DocumentsMotif() {
  return (
    <g>
      <g transform="rotate(-7 200 118)" {...strokeProps} opacity="0.4">
        <rect x="112" y="56" width="132" height="118" rx="7" />
        <path d="M132 84h78M132 104h92M132 124h62" />
      </g>
      <g transform="rotate(4 208 112)">
        <rect
          x="128"
          y="46"
          width="136"
          height="124"
          rx="7"
          fill="#0f2f26"
          stroke="currentColor"
          strokeWidth="1.5"
          opacity="0.92"
        />
        <path {...strokeProps} d="M148 72h84M148 90h96M148 108h68M148 126h90" opacity="0.55" />
        <circle cx="236" cy="146" r="10" fill="none" stroke="#b8c838" strokeWidth="1.8" />
        <path
          fill="none"
          stroke="#b8c838"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M231 146l3.5 3.5 6.5-7"
        />
      </g>
      <g stroke="#b8c838" strokeWidth="1.8" strokeLinecap="round" opacity="0.9">
        <path d="M292 66l16-16M300 84l16-16M276 54l16-16" />
      </g>
      <g {...strokeProps} opacity="0.45">
        <path d="M92 150l-12 12M84 142l-8 8M100 158l-8 8" />
      </g>
    </g>
  );
}

function AutocadMotif() {
  return (
    <g>
      <rect
        x="76"
        y="46"
        width="248"
        height="146"
        rx="3"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path {...strokeProps} d="M76 108h248M180 46v146M250 108v84" opacity="0.55" />
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        d="M180 108h70v38"
        opacity="0.8"
      />
      <circle cx="132" cy="78" r="17" fill="none" stroke="#b8c838" strokeWidth="1.8" />
      <path
        fill="none"
        stroke="#b8c838"
        strokeWidth="1.6"
        strokeLinecap="round"
        d="M132 54v-9M132 111v-9M110 78h-9M163 78h-9"
      />
      <rect x="268" y="126" width="38" height="22" rx="2" fill="none" stroke="currentColor" strokeWidth="1.4" opacity="0.6" />
      <path {...strokeProps} d="M76 24v14M324 24v14M76 31h248" opacity="0.45" strokeDasharray="4 5" />
      <path {...strokeProps} d="M76 31l7-4v8zM324 31l-7-4v8z" opacity="0.7" />
      <g {...strokeProps} opacity="0.5">
        <path d="M48 46h16M48 192h16M48 46v146" strokeDasharray="3 6" />
        <circle cx="48" cy="46" r="2.5" />
        <circle cx="48" cy="192" r="2.5" />
      </g>
    </g>
  );
}

function IntroMotif() {
  return (
    <g>
      <path
        fill="none"
        stroke="#b8c838"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeDasharray="7 8"
        d="M74 178c26-8 30-34 58-38s38 18 62 6 18-40 46-44 40 20 72 8"
      />
      <g fill="#0f2f26" stroke="currentColor" strokeWidth="1.8">
        <circle cx="74" cy="178" r="9" />
        <circle cx="194" cy="146" r="9" />
        <circle cx="240" cy="110" r="9" />
      </g>
      <g fill="#b8c838" stroke="none">
        <circle cx="74" cy="178" r="3.2" />
        <circle cx="194" cy="146" r="3.2" />
        <circle cx="240" cy="110" r="3.2" />
      </g>
      <g transform="translate(316 62)" {...strokeProps} opacity="0.85">
        <circle r="26" />
        <circle r="17" opacity="0.5" />
        <path d="M0-33v9M0 24v9M-33 0h9M24 0h9" />
        <path d="M0-17l7 24-7-5-7 5z" fill="#b8c838" stroke="none" />
      </g>
      <g {...strokeProps} opacity="0.4">
        <path d="M46 60h66M46 60v42M290 188h64M354 188v-34" />
      </g>
    </g>
  );
}

const motifs: Record<VolunteerProgramTheme, () => ReactElement> = {
  landscape: LandscapeMotif,
  documents: DocumentsMotif,
  autocad: AutocadMotif,
  intro: IntroMotif,
};

export default function ProgramArt({ theme }: { theme: VolunteerProgramTheme }) {
  const Motif = motifs[theme];
  return (
    <svg
      viewBox="0 0 400 225"
      className="h-100 w-100"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <Motif />
    </svg>
  );
}
