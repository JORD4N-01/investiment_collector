-- schema.sql
--
-- Estrutura SQL de referência (PostgreSQL) para o MVP.
--
-- Nota importante (Django): no projeto atual, o schema é gerenciado por migrations.
-- Este arquivo existe para:
--   - visualizar/compartilhar o modelo de dados por entidade
--   - facilitar testes manuais em Postgres quando necessário
--
-- Evite executar isso em um banco que já tenha migrations aplicadas.

BEGIN;

-- ==========================
-- Questionário / Perfil
-- ==========================

CREATE TABLE IF NOT EXISTS perfil_investidor (
	id BIGSERIAL PRIMARY KEY,
	usuario_id BIGINT NOT NULL,
	tipo VARCHAR(20) NOT NULL CHECK (tipo IN ('conservador', 'moderado', 'arrojado')),
	score INT NOT NULL,
	criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_perfil_investidor_usuario ON perfil_investidor (usuario_id);
CREATE INDEX IF NOT EXISTS ix_perfil_investidor_tipo ON perfil_investidor (tipo);

CREATE TABLE IF NOT EXISTS pergunta (
	id BIGSERIAL PRIMARY KEY,
	texto VARCHAR(255) NOT NULL,
	categoria VARCHAR(20) NOT NULL CHECK (categoria IN ('objetivo', 'risco', 'horizonte', 'experiencia')),
	ordem INT NOT NULL DEFAULT 0,
	ativa BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE INDEX IF NOT EXISTS ix_pergunta_ativa_ordem ON pergunta (ativa, ordem);
CREATE INDEX IF NOT EXISTS ix_pergunta_categoria_ordem ON pergunta (categoria, ordem);

CREATE TABLE IF NOT EXISTS opcao (
	id BIGSERIAL PRIMARY KEY,
	pergunta_id BIGINT NOT NULL,
	texto VARCHAR(255) NOT NULL,
	pontuacao INT NOT NULL,
	ordem INT NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS ix_opcao_pergunta_ordem ON opcao (pergunta_id, ordem);

CREATE TABLE IF NOT EXISTS resposta_questionario (
	id BIGSERIAL PRIMARY KEY,
	usuario_id BIGINT NOT NULL,
	pergunta_id BIGINT NOT NULL,
	opcao_id BIGINT NOT NULL,
	respondido_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_resposta_usuario_pergunta ON resposta_questionario (usuario_id, pergunta_id);
CREATE INDEX IF NOT EXISTS ix_resposta_usuario_respondido_em ON resposta_questionario (usuario_id, respondido_em);

-- ==========================
-- Fundos (CVM-like / mock)
-- ==========================

CREATE TABLE IF NOT EXISTS fundo (
	id BIGSERIAL PRIMARY KEY,
	cnpj VARCHAR(18) NOT NULL,
	nome VARCHAR(255) NOT NULL,
	classe VARCHAR(100) NOT NULL DEFAULT '',
	subclasse VARCHAR(100) NOT NULL DEFAULT '',
	administrador VARCHAR(255) NOT NULL DEFAULT '',
	gestor VARCHAR(255) NOT NULL DEFAULT ''
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_fundo_cnpj ON fundo (cnpj);
CREATE INDEX IF NOT EXISTS ix_fundo_classe ON fundo (classe);
CREATE INDEX IF NOT EXISTS ix_fundo_subclasse ON fundo (subclasse);

CREATE TABLE IF NOT EXISTS fundo_informe_diario (
	id BIGSERIAL PRIMARY KEY,
	fundo_id BIGINT NOT NULL,
	data DATE NOT NULL,
	valor_cota NUMERIC(20, 6) NOT NULL,
	patrimonio_liquido NUMERIC(20, 2)
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_fundo_informe_por_data ON fundo_informe_diario (fundo_id, data);
CREATE INDEX IF NOT EXISTS ix_fundo_informe_data ON fundo_informe_diario (data);

CREATE TABLE IF NOT EXISTS fundo_carteira_item (
	id BIGSERIAL PRIMARY KEY,
	fundo_id BIGINT NOT NULL,
	competencia VARCHAR(7) NOT NULL, -- YYYY-MM
	categoria VARCHAR(100) NOT NULL,
	percentual NUMERIC(6, 2) NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_fundo_carteira_por_competencia ON fundo_carteira_item (fundo_id, competencia, categoria);
CREATE INDEX IF NOT EXISTS ix_fundo_carteira_competencia ON fundo_carteira_item (competencia);

-- ==========================
-- Chat
-- ==========================

CREATE TABLE IF NOT EXISTS historico_chat (
	id BIGSERIAL PRIMARY KEY,
	usuario_id BIGINT NOT NULL,
	role VARCHAR(10) NOT NULL CHECK (role IN ('user', 'assistant')),
	conteudo TEXT NOT NULL,
	criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_historico_chat_usuario_criado_em ON historico_chat (usuario_id, criado_em);

-- ==========================
-- Simulação
-- ==========================

CREATE TABLE IF NOT EXISTS simulacao_investimento (
	id BIGSERIAL PRIMARY KEY,
	usuario_id BIGINT NOT NULL,
	valor_inicial NUMERIC(12, 2) NOT NULL,
	aporte_mensal NUMERIC(12, 2) NOT NULL DEFAULT 0,
	prazo_meses INT NOT NULL,
	tipo_investimento VARCHAR(20) NOT NULL CHECK (tipo_investimento IN ('cdi', 'ipca', 'poupanca', 'acoes')),
	taxa_anual NUMERIC(5, 2) NOT NULL,
	valor_final NUMERIC(14, 2) NOT NULL,
	criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_simulacao_usuario_criado_em ON simulacao_investimento (usuario_id, criado_em);

COMMIT;
