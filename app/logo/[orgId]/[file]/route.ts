import { readLogo } from "@/features/organizations/logo";
import { getCurrentSession } from "@/lib/session";

export const dynamic = "force-dynamic";

const notFound = () => new Response(null, { status: 404, headers: { "Cache-Control": "private, no-store" } });

/** Logo do store privado do Blob: só para quem está na empresa ou é MASTER. Nome muda a cada upload → cache longo. */
export async function GET(_req: Request, { params }: { params: Promise<{ orgId: string; file: string }> }) {
  const { orgId, file } = await params;
  const session = await getCurrentSession();
  if (!session || (!session.user.isMaster && session.organization?.id !== orgId)) return notFound();
  const logo = await readLogo(orgId, file);
  if (!logo || !logo.contentType.startsWith("image/")) return notFound();
  return new Response(logo.stream, {
    headers: {
      "Content-Type": logo.contentType,
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "sandbox",
    },
  });
}
