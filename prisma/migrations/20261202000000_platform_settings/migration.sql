-- Dados da plataforma: linha única que preenche os marcadores dos termos e o rodapé público (sem RLS)
CREATE TABLE "PlatformSettings" (
    "id" TEXT NOT NULL DEFAULT 'platform',
    "tradeName" TEXT NOT NULL DEFAULT 'BeeDock',
    "legalName" TEXT,
    "cnpj" TEXT,
    "address" TEXT,
    "city" TEXT,
    "dpoName" TEXT,
    "dpoEmail" TEXT,
    "supportChannel" TEXT,
    "supportWhatsapp" TEXT,
    "commercialTerms" TEXT,
    "forum" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "updatedById" TEXT,

    CONSTRAINT "PlatformSettings_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "PlatformSettings_single_row" CHECK ("id" = 'platform')
);

-- default privileges dão DELETE ao papel do app; a linha nunca é apagada
REVOKE DELETE ON "PlatformSettings" FROM beedock_app;
