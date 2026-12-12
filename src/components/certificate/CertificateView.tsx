"use client";

import { useRef, useState } from "react";
import { useI18n } from "@/lib/i18n/client";
import type { Certificate } from "@/lib/certificates";
import { downloadPdf, downloadPng } from "@/lib/certificateExport";
import CertificateArt, { type CertText } from "./CertificateArt";

type Props = { cert: Certificate; date: string; url: string; verifyUrl: string; text: Omit<CertText, "body"> };

const btn = "inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors disabled:opacity-50";

export default function CertificateView({ cert, date, url, verifyUrl, text }: Props) {
  const { t } = useI18n();
  const ct = t.certificate;
  const svg = useRef<SVGSVGElement>(null);
  const [busy, setBusy] = useState<"pdf" | "png" | null>(null);
  const [copied, setCopied] = useState(false);
  const file = `beetcode-${cert.list_slug}-certificate`;

  async function download(kind: "pdf" | "png") {
    if (!svg.current) return;
    setBusy(kind);
    try { await (kind === "pdf" ? downloadPdf(svg.current, `${file}.pdf`) : downloadPng(svg.current, `${file}.png`)); }
    finally { setBusy(null); }
  }

  const issued = new Date(cert.issued_at);
  const linkedin = "https://www.linkedin.com/profile/add?" + new URLSearchParams({
    startTask: "CERTIFICATION_NAME", name: `${cert.list_title} (Beetcode)`, organizationName: "Beetcode",
    issueYear: String(issued.getUTCFullYear()), issueMonth: String(issued.getUTCMonth() + 1), certUrl: url, certId: cert.id,
  });

  return (
    <>
      <div className="beet-rise-2 mt-6 overflow-hidden rounded-xl shadow-2xl shadow-rose-950/40 ring-1 ring-zinc-800">
        <CertificateArt ref={svg} recipient={cert.recipient} listTitle={cert.list_title} problems={cert.problems} date={date}
          id={cert.id} verifyUrl={verifyUrl} text={{ ...text, body: ct.body }} />
      </div>
      <div className="beet-rise-3 mt-6 flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => download("pdf")} disabled={!!busy} className={`${btn} bg-rose-600 text-white hover:bg-rose-500`}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true"><path d="M12 3v12m0 0-4-4m4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" /></svg>
          {ct.downloadPdf}
        </button>
        <button type="button" onClick={() => download("png")} disabled={!!busy} className={`${btn} border border-zinc-700 text-zinc-200 hover:border-zinc-500`}>
          {ct.downloadPng}
        </button>
        {cert.is_mine && (
          <a href={linkedin} target="_blank" rel="noopener noreferrer" className={`${btn} border border-zinc-700 text-zinc-200 hover:border-zinc-500`}>
            {ct.linkedin}
          </a>
        )}
        <button type="button" className={`${btn} text-zinc-400 hover:text-zinc-200`}
          onClick={async () => { try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch {} }}>
          {copied ? ct.copied : ct.copyLink}
        </button>
      </div>
    </>
  );
}
