// Certificates for finished study lists. Issued and verified by the database
// (supabase/migrations/20261213000000_certificates.sql); drawn by components/certificate.

/** Who signs every certificate. Set name to the founder's name as it should be printed. */
export const SIGNER = { name: "Jean Claude Adjanohoun", title: "CEO & Founder, Beetcode" };

export type Certificate = {
  id: string;
  recipient: string;
  list_slug: string;
  list_title: string;
  problems: number;
  issued_at: string;
  is_mine: boolean;
  username: string | null;
};

export const CERT_ID_RE = /^BEET-[0-9A-F]{4}-[0-9A-F]{4}$/i;
