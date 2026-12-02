import "server-only";
import { env } from "@/lib/env";

// placeholder do .env.example não tem o formato do token real: upload fica "indisponível" em vez de falhar
const TOKEN_SHAPE = /^vercel_blob_rw_[A-Za-z0-9]+_/;

/**
 * Credencial para as chamadas do @vercel/blob: token read-write (local/legado) ou {} quando há BLOB_STORE_ID,
 * em que o SDK autentica sozinho por OIDC (VERCEL_OIDC_TOKEN, injetado na Vercel). null = upload indisponível.
 */
export const blobAuth = (): { token?: string } | null => {
  const t = env.BLOB_READ_WRITE_TOKEN;
  if (t && TOKEN_SHAPE.test(t)) return { token: t };
  return env.BLOB_STORE_ID ? {} : null;
};

export const blobUploadEnabled = () => blobAuth() !== null;
