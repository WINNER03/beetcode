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
      {/* brand: the same mark as public/beetcode-logo.svg */}
      <g transform="translate(660 104) scale(0.135)">
        <path fill="#c8103f" d="M0 206 L145 114 L178 136 L178 66 L195 66 L195 128 L232 114 L375 206 L375 386 L187.5 504 L0 386 Z" />
        <path fill="#c8103f" d="M178 60 L204 36 L287 -4 L272 66 L260 80 L208 104 L195 118 L195 72 Z" />
        <g fill="#fff">
          <path d="M103 211 L25 276 L25 311 L103 384 L103 350 L60 294 L103 245 Z" />
          <path d="M272 211 L350 276 L350 311 L272 384 L272 350 L315 294 L272 245 Z" />
          <path fillRule="evenodd" d="M136 178 L214 220 Q236 233 236 258 L236 268 Q236 287 221 296 Q240 307 240 329 L240 360 Q240 386 214 398 L136 414 Z M168 232 L168 276 L196 276 Q206 276 206 262 L206 252 Q206 240 192 236 Z M168 312 L168 368 L198 362 Q210 359 210 346 L210 326 Q210 312 196 312 Z" />
        </g>
      </g>
      <text x="720" y="160" fontFamily={sans} fontSize="48" fontWeight="800" letterSpacing="-1" fill="#18181b">beetcode</text>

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
