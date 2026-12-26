# Changelog — Duplica

Todas as alterações notáveis do **Duplica** (Controle Institucional de Impressão) são documentadas neste arquivo seguindo **Versionamento Semântico (SemVer)** com `VERSION` na raiz como fonte única de verdade.

## [0.2.2] - 2026-12-26

### Adicionado
- **Tela Padrão de Controle de Versão (`VersionControlView`):** nova tela dedicada na seção **Administração** (`Versão`) exibindo versão da aplicação (frontend + backend), revisão Git, imagem Docker, revisão Alembic do banco de dados, verificação ativa de nova versão e histórico completo de modificações (`CHANGELOG.md`).
- **Banner Padrão de Nova Versão (`NewVersionBanner`):** aviso fixo no canto superior direito (`z-[90]`) detectando novos bundles Vite em produção sem falsos positivos em desenvolvimento.
- Endpoint `GET /api/v1/system/version` enriquecido com o campo `changelog` lido diretamente do `CHANGELOG.md`.

## [0.2.1] - 2026-12-25

### Segurança
- Remediação de vulnerabilidades Dependabot em dependências do frontend e backend.
- Endpoint `/api/v1/system/version` protegido por autenticação obrigatória.

## [0.2.0] - 2026-12-18

### Adicionado
- Módulo de **Parque de Impressão** com monitoramento SNMP/status e permissões granulares por perfil.
- Controle de acesso RBAC configurável (`Perfis de Acesso`), auditoria completa com filtros e limpeza controlada.

## [0.1.0] - 2026-11-01

### Adicionado
- Lançamento inicial do Duplica: gestão de solicitações de impressão, unidades/locais, pessoas, dashboard de métricas e relatórios consolidados.
