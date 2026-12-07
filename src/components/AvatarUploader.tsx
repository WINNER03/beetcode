"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Avatar from "@/components/Avatar";
import { createClient } from "@/lib/supabase/client";
import { useI18n } from "@/lib/i18n/client";
import { AVATAR_BUCKET } from "@/lib/avatar";

const MAX_INPUT_BYTES = 5 * 1024 * 1024;
const SIZE = 256; // stored pictures are 256x256 JPEGs, well under the bucket's 1 MB limit

// Centre-crop the image to a square and shrink it, so every stored picture is small and uniform.
async function toSquareJpeg(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = SIZE;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#18181b"; // fills transparent areas of PNGs
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, SIZE, SIZE);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("could not read image"))), "image/jpeg", 0.9),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function AvatarUploader({
  userId, current, uploaded, initial,
}: { userId: string; current: string | null; uploaded: boolean; initial: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState(current);
  const [hasUpload, setHasUpload] = useState(uploaded); // GitHub pictures can't be removed, only replaced
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  // Delete every file in the user's folder except `keep`
  async function cleanUp(keep?: string) {
    const storage = createClient().storage.from(AVATAR_BUCKET);
    const { data } = await storage.list(userId);
    const old = (data ?? []).map((f) => `${userId}/${f.name}`).filter((p) => p !== keep);
    if (old.length) await storage.remove(old);
  }

  async function upload(file: File) {
    setMessage(null);
    if (!file.type.startsWith("image/")) return setMessage({ ok: false, text: t.account.notImage });
    if (file.size > MAX_INPUT_BYTES) return setMessage({ ok: false, text: t.account.tooBig });

    setBusy(true);
    try {
      const supabase = createClient();
      const blob = await toSquareJpeg(file);
      const path = `${userId}/${Date.now()}.jpg`; // new name each time, so browsers never show a cached old picture
      const { error: upErr } = await supabase.storage
        .from(AVATAR_BUCKET)
        .upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
      if (upErr) throw upErr;
      const { data: { publicUrl } } = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(path);
      const { error: metaErr } = await supabase.auth.updateUser({ data: { beet_avatar_url: publicUrl } });
      if (metaErr) throw metaErr;
      await cleanUp(path);
      setPreview(publicUrl);
      setHasUpload(true);
      setMessage({ ok: true, text: t.account.saved });
      router.refresh();
    } catch (e) {
      setMessage({ ok: false, text: t.account.failed(e instanceof Error ? e.message : String(e)) });
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  async function remove() {
    setMessage(null);
    setBusy(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.updateUser({ data: { beet_avatar_url: null } });
      if (error) throw error;
      await cleanUp();
      const github = data.user?.user_metadata?.avatar_url;
      setPreview(typeof github === "string" && github.startsWith("https://") ? github : null);
      setHasUpload(false);
      setMessage({ ok: true, text: t.account.removed });
      router.refresh();
    } catch (e) {
      setMessage({ ok: false, text: t.account.failed(e instanceof Error ? e.message : String(e)) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-6">
      <Avatar src={preview} initial={initial} size={96} />
      <div>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => input.current?.click()}
            disabled={busy}
            className="rounded-md bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-500 disabled:opacity-50"
          >
            {busy ? t.account.uploading : preview ? t.account.change : t.account.upload}
          </button>
          {hasUpload && (
            <button
              onClick={remove}
              disabled={busy}
              className="rounded-md border border-zinc-700 px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800 disabled:opacity-50"
            >
              {t.account.remove}
            </button>
          )}
        </div>
        <p className="mt-2 text-xs text-zinc-500">{t.account.photoHelp}</p>
        {message && (
          <p role="status" className={`mt-2 text-sm ${message.ok ? "text-emerald-400" : "text-red-400"}`}>
            {message.text}
          </p>
        )}
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden"
          onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
        />
      </div>
    </div>
  );
}
