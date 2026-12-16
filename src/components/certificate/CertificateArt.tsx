import { forwardRef } from "react";
import { SIGNER } from "@/lib/certificates";

export type CertText = {
  heading: string; certifies: string; body: (problems: number, list: string) => string;
  issued: string; certId: string; verify: string;
};

type Props = { recipient: string; listTitle: string; problems: number; date: string; id: string; verifyUrl: string; text: CertText };

const W = 1600, H = 1131; // A4 landscape
const serif = "Georgia, 'Times New Roman', serif";
const sans = "'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

// The certificate as one self-contained SVG (no external fonts or images), so it can be
// shown on the page and also drawn onto a canvas for the PNG and PDF downloads.
const CertificateArt = forwardRef<SVGSVGElement, Props>(function CertificateArt({ recipient, listTitle, problems, date, id, verifyUrl, text }, ref) {
  const nameSize = recipient.length > 28 ? 64 : recipient.length > 20 ? 76 : 88;
  return (
    <svg ref={ref} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="h-auto w-full" role="img" aria-label={`${text.heading}: ${recipient}, ${listTitle}`}>
      <defs>
        <linearGradient id="cBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fffdfb" /><stop offset="1" stopColor="#fff1f2" />
        </linearGradient>
        <linearGradient id="cRose" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#e11d48" /><stop offset="0.5" stopColor="#c026d3" /><stop offset="1" stopColor="#f97316" />
        </linearGradient>
        <radialGradient id="cBeet" cx="40%" cy="35%" r="75%">
          <stop offset="0" stopColor="#fb7185" /><stop offset="0.55" stopColor="#e11d48" /><stop offset="1" stopColor="#9f1239" />
        </radialGradient>
        <linearGradient id="cLeaf" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#15803d" /><stop offset="1" stopColor="#4ade80" />
        </linearGradient>
        <pattern id="cDots" width="22" height="22" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.4" fill="#e11d48" opacity="0.07" />
        </pattern>
      </defs>

      <rect width={W} height={H} fill="url(#cBg)" />
      <rect width={W} height={H} fill="url(#cDots)" />
      <rect x="36" y="36" width={W - 72} height={H - 72} rx="18" fill="none" stroke="url(#cRose)" strokeWidth="10" />
      <rect x="62" y="62" width={W - 124} height={H - 124} rx="10" fill="none" stroke="#e11d48" strokeOpacity="0.35" strokeWidth="2" />
      {[[62, 62], [W - 62, 62], [62, H - 62], [W - 62, H - 62]].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(45)`}><rect x="-11" y="-11" width="22" height="22" fill="#e11d48" /></g>
      ))}

      {/* brand */}
      <g transform="translate(676 112) scale(0.136)">
        <g transform="translate(-24 -8)">
          <path d="M250 112 C 222 72 178 54 146 62 C 158 100 204 124 250 112 Z" fill="url(#cLeaf)" />
          <path d="M262 112 C 292 68 338 50 370 58 C 358 98 310 124 262 112 Z" fill="url(#cLeaf)" />
          <path d="M256 114 C 238 80 242 44 266 16 C 288 48 282 86 260 114 Z" fill="url(#cLeaf)" />
          <rect x="48" y="104" width="416" height="356" rx="72" fill="#18181b" stroke="url(#cBeet)" strokeWidth="24" />
          <path d="M60 176 L 60 172 C 60 136 86 116 120 116 L 392 116 C 426 116 452 136 452 172 L 452 176 Z" fill="url(#cBeet)" />
          <circle cx="112" cy="146" r="13" fill="#fff1f2" />
          <circle cx="152" cy="146" r="13" fill="#fff1f2" opacity="0.7" />
          <circle cx="192" cy="146" r="13" fill="#fff1f2" opacity="0.45" />
          <g fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="40">
            <path d="M128 244 L 200 302 L 128 360" stroke="#fb7185" /><path d="M240 370 L 368 370" stroke="#4ade80" />
          </g>
        </g>
      </g>
      <text x="748" y="160" fontFamily={sans} fontSize="44" fontWeight="700" fill="#18181b">
        <tspan fill="#e11d48">Beet</tspan>code
      </text>

      <text x={W / 2} y="270" textAnchor="middle" fontFamily={sans} fontSize="30" fontWeight="700" letterSpacing="12" fill="#9f1239">{text.heading.toUpperCase()}</text>
      <rect x={W / 2 - 60} y="296" width="120" height="4" rx="2" fill="url(#cRose)" />
      <text x={W / 2} y="384" textAnchor="middle" fontFamily={serif} fontSize="30" fontStyle="italic" fill="#52525b">{text.certifies}</text>
      <text x={W / 2} y={490} textAnchor="middle" fontFamily={serif} fontSize={nameSize} fontWeight="700" fill="#18181b">{recipient}</text>
      <line x1="380" y1="528" x2={W - 380} y2="528" stroke="#d4d4d8" strokeWidth="2" />
      <text x={W / 2} y="600" textAnchor="middle" fontFamily={sans} fontSize="30" fill="#3f3f46">{text.body(problems, listTitle)}</text>

      {/* seal */}
      <g transform={`translate(${W / 2} 760)`}>
        <circle r="92" fill="url(#cRose)" />
        <circle r="78" fill="none" stroke="#fff" strokeOpacity="0.7" strokeWidth="3" strokeDasharray="4 7" />
        <text y="-18" textAnchor="middle" fontFamily={sans} fontSize="22" fontWeight="700" letterSpacing="3" fill="#fff">★ ★ ★</text>
        <text y="22" textAnchor="middle" fontFamily={sans} fontSize={listTitle.length > 9 ? 24 : 30} fontWeight="800" fill="#fff">{listTitle.toUpperCase()}</text>
        <text y="52" textAnchor="middle" fontFamily={sans} fontSize="18" fontWeight="600" letterSpacing="2" fill="#fff" opacity="0.9">{problems} / {problems}</text>
      </g>

      {/* date + signature */}
      <g fontFamily={sans} textAnchor="middle">
        <text x="400" y="900" fontSize="34" fill="#18181b" fontFamily={serif}>{date}</text>
        <line x1="240" y1="924" x2="560" y2="924" stroke="#a1a1aa" strokeWidth="2" />
        <text x="400" y="960" fontSize="22" fill="#71717a">{text.issued}</text>

        {SIGNER.name && (
          <text x={W - 400} y="902" fontSize={Math.min(54, Math.floor(820 / SIGNER.name.length))} fill="#18181b" fontFamily="'Segoe Script', 'Brush Script MT', 'Lucida Handwriting', cursive">{SIGNER.name}</text>
        )}
        <line x1={W - 560} y1="924" x2={W - 240} y2="924" stroke="#a1a1aa" strokeWidth="2" />
        {SIGNER.name && <text x={W - 400} y="960" fontSize="24" fontWeight="600" fill="#18181b">{SIGNER.name}</text>}
        <text x={W - 400} y={SIGNER.name ? 992 : 960} fontSize="22" fill="#71717a">{SIGNER.title}</text>
      </g>

      <text x={W / 2} y={H - 92} textAnchor="middle" fontFamily={sans} fontSize="19" fill="#71717a">
        {text.certId} <tspan fontWeight="700" fill="#3f3f46">{id}</tspan>  ·  {text.verify} <tspan fill="#e11d48">{verifyUrl}</tspan>
      </text>
    </svg>
  );
});

export default CertificateArt;
