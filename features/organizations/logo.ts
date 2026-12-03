import "server-only";
import { del, get, put } from "@vercel/blob";
import { blobAuth } from "@/lib/blob";
import { logger } from "@/lib/logger";

const TYPES = ["image/png", "image/jpeg", "image/webp"];
const SAFE_ID = /^[\w-]{1,64}$/;
const FILE = /^logo-\d+\.webp$/;
const ROUTE = /^\/logo\/([\w-]+)\/([^/]+)$/;

/**
 * Store do Blob é privado: o logo fica em `org/<id>/logo-<ts>.webp` e o banco guarda a rota do app que o serve,
 * `/logo/<id>/logo-<ts>.webp` (ver app/logo). Assim <img src={logoUrl}> segue funcionando sem mudança.
 */
const logoRoute = (organizationId: string, file: string) => `/logo/${organizationId}/${file}`;

/** Pathname do blob a partir da URL gravada; null se não for um logo desta empresa. */
function logoPathname(url: string, organizationId: string): string | null {
  const m = ROUTE.exec(url);
  return m && m[1] === organizationId && FILE.test(m[2]) ? `org/${organizationId}/${m[2]}` : null;
}
const MAX_BYTES = 1_048_576;

/** Valida e envia o logo (campo `logo`); compartilhado entre MASTER e Admin. */
export async function storeLogo(organizationId: string, fd: FormData): Promise<{ url: string } | { error: string }> {
  const auth = blobAuth();
  if (!auth) return { error: "Upload de logo não configurado neste ambiente." };
  const file = fd.get("logo");
  if (!(file instanceof File) || file.size === 0) return { error: "Selecione uma imagem." };
  if (!TYPES.includes(file.type)) return { error: "Use uma imagem PNG, JPG ou WebP." };
  if (file.size > MAX_BYTES) return { error: "A imagem deve ter no máximo 1 MB." };
  try {
    if (!SAFE_ID.test(organizationId)) return { error: "Empresa inválida." };
    const name = `logo-${Date.now()}.webp`;
    await put(`org/${organizationId}/${name}`, file, { access: "private", contentType: file.type, ...auth });
    return { url: logoRoute(organizationId, name) };
  } catch (e) {
    logger.error("logo.upload_failed", e, { organizationId });
    return { error: "Não foi possível enviar o logo agora. Tente de novo." };
  }
}

/** Remove o blob depois do commit, só se for da própria empresa; falha só é logada (sobra de blob não quebra nada). */
export async function deleteLogoBlob(url: string, organizationId: string): Promise<void> {
  const auth = blobAuth();
  if (!auth) return;
  const pathname = logoPathname(url, organizationId);
  if (!pathname) {
    logger.error("logo.delete_skipped", new Error("url fora do prefixo da empresa"), { file: url.split("/").pop() });
    return;
  }
  try {
    await del(pathname, auth);
  } catch (e) {
    logger.error("logo.delete_failed", e, { pathname });
  }
}

/** Lê o logo do store privado; null = inexistente, nome inválido ou Blob indisponível. */
export async function readLogo(
  organizationId: string,
  file: string,
): Promise<{ stream: ReadableStream; contentType: string } | null> {
  const auth = blobAuth();
  if (!auth || !SAFE_ID.test(organizationId) || !FILE.test(file)) return null;
  try {
    const res = await get(`org/${organizationId}/${file}`, { access: "private", ...auth });
    if (!res || res.statusCode !== 200) return null;
    return { stream: res.stream, contentType: res.blob.contentType };
  } catch (e) {
    if (!(e instanceof Error && e.name === "BlobNotFoundError")) logger.error("logo.read_failed", e, { file });
    return null;
  }
}

/** Mesma leitura a partir da URL gravada em Organization.logoUrl (PDFs). */
export function readLogoByUrl(url: string) {
  const m = ROUTE.exec(url);
  return m ? readLogo(m[1], m[2]) : Promise.resolve(null);
}
