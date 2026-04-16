-- seed.sql
--
-- Dados de teste (mock) para o schema de referência em ./schema.sql.
--
-- Observação: se você estiver usando Django migrations, prefira o seeder
-- do próprio Django (management command). Este seed é opcional.

BEGIN;

-- Perguntas (10) + opções (3 por pergunta) para MVP
INSERT INTO pergunta (id, texto, categoria, ordem, ativa)
VALUES
	(1, 'Qual seu objetivo principal ao investir?', 'objetivo', 1, TRUE),
	(2, 'Por quanto tempo você pretende manter seus investimentos?', 'horizonte', 2, TRUE),
	(3, 'Como você reagiria a uma queda temporária de 10% no valor investido?', 'risco', 3, TRUE),
	(4, 'Qual seu nível de experiência com investimentos?', 'experiencia', 4, TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO opcao (pergunta_id, texto, pontuacao, ordem)
VALUES
	(1, 'Montar reserva de emergência', 0, 1),
	(1, 'Crescer patrimônio no médio prazo', 5, 2),
	(1, 'Buscar maior retorno no longo prazo', 10, 3),
	(2, 'Até 1 ano', 0, 1),
	(2, '1 a 3 anos', 5, 2),
	(2, 'Mais de 3 anos', 10, 3),
	(3, 'Ficaria desconfortável e resgataria', 0, 1),
	(3, 'Aguardaria para ver se recupera', 5, 2),
	(3, 'Aproveitaria para investir mais', 10, 3),
	(4, 'Iniciante', 0, 1),
	(4, 'Intermediário', 5, 2),
	(4, 'Avançado', 10, 3)
ON CONFLICT DO NOTHING;

-- Fundos CVM-like (mock)
INSERT INTO fundo (cnpj, nome, classe, subclasse, administrador, gestor)
VALUES
	('00.000.000/0001-00', 'FUNDO EXEMPLO A', 'Renda Fixa', 'Referenciado DI', 'ADMIN EXEMPLO', 'GESTOR EXEMPLO'),
	('11.111.111/0001-11', 'FUNDO EXEMPLO B', 'Ações', 'Ações Livre', 'ADMIN EXEMPLO', 'GESTOR EXEMPLO'),
	('22.222.222/0001-22', 'FUNDO EXEMPLO C', 'Multimercado', 'Macro', 'ADMIN EXEMPLO', 'GESTOR EXEMPLO')
ON CONFLICT (cnpj) DO NOTHING;

COMMIT;
