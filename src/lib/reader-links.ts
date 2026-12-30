import { backend } from "@/lib/backend";

const READER_LINK_DAYS = 7;

function createReaderToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);

  const binary = Array.from(bytes, (byte) =>
    String.fromCharCode(byte),
  ).join("");

  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

async function sha256(value: string): Promise<string> {
  const encoded = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", encoded);

  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

export type CreatedReaderLink = {
  url: string;
  expiresAt: string;
  versionNumber: number;
};

/**
 * Creates a reader link for one exact, immutable guide version.
 * The raw token is returned to the browser; only its SHA-256 hash
 * is stored in the database.
 */
export async function createReaderLinkForVersion(
  guideId: string,
  versionNumber: number,
): Promise<CreatedReaderLink> {
  if (!globalThis.crypto?.subtle) {
    throw new Error(
      "Secure link generation is unavailable in this browser.",
    );
  }

  if (!Number.isInteger(versionNumber) || versionNumber < 1) {
    throw new Error("The requested guide version is invalid.");
  }

  const client = backend();

  const { data: guide, error: guideError } = await client
    .from("guides")
    .select("id")
    .eq("id", guideId)
    .single();

  if (guideError || !guide) {
    throw new Error(
      `Could not find the guide: ${guideError?.message ?? "Guide not found."}`,
    );
  }

  const { data: version, error: versionError } = await client
    .from("guide_versions")
    .select("id,version_number")
    .eq("guide_id", guideId)
    .eq("version_number", versionNumber)
    .single();

  if (versionError || !version) {
    throw new Error(
      `Could not find Version ${versionNumber}: ${versionError?.message ?? "Version not found."}`,
    );
  }

  const rawToken = createReaderToken();
  const tokenHash = await sha256(rawToken);

  const expiresAt = new Date(
    Date.now() + READER_LINK_DAYS * 24 * 60 * 60 * 1000,
  ).toISOString();

  const { error: createError } = await client.rpc(
    "create_reader_session",
    {
      p_guide_version_id: version.id,
      p_token_hash: tokenHash,
      p_expires_at: expiresAt,
    },
  );

  if (createError) {
    throw new Error(
      `Could not create the reader link: ${createError.message}`,
    );
  }

  return {
    url: `${window.location.origin}/read/${rawToken}`,
    expiresAt,
    versionNumber: version.version_number,
  };
}

/**
 * Backward-compatible helper used by the existing Saved Guides flow.
 * It continues to create a link for the currently active version.
 */
export async function createReaderLink(
  guideId: string,
): Promise<CreatedReaderLink> {
  const client = backend();

  const { data: guide, error } = await client
    .from("guides")
    .select("active_version")
    .eq("id", guideId)
    .single();

  if (error || !guide) {
    throw new Error(
      `Could not find the guide: ${error?.message ?? "Guide not found."}`,
    );
  }

  return createReaderLinkForVersion(
    guideId,
    guide.active_version,
  );
}