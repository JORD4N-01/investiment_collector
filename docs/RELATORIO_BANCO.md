# Relatório — Banco de dados (estado atual e mudanças)

Data: 2026-04-18

Este arquivo descreve tudo o que foi feito/levantado **relacionado ao banco de dados** neste repositório (modelagem, tabelas esperadas, fixtures/mock data e seed).

## 1) Entidades (models) do projeto

As entidades abaixo estão implementadas como `models.Model` e, após rodar `migrate`, viram tabelas no banco (nome padrão do Django: `<app>_<model>`).

### questionnaire
- `PerfilInvestidor` → tabela esperada: `questionnaire_perfilinvestidor`
  - `usuario` (OneToOne com `AUTH_USER_MODEL`)
  - `tipo` (choices: conservador/moderado/arrojado)
  - `score`, `criado_em`, `atualizado_em`
- `Pergunta` → tabela esperada: `questionnaire_pergunta`
  - `texto`, `categoria` (choices), `ordem`, `ativa`
- `Opcao` → tabela esperada: `questionnaire_opcao`
  - `pergunta` (FK para `Pergunta`, `related_name='opcoes'`)
  - `texto`, `pontuacao`
- `RespostaQuestionario` → tabela esperada: `questionnaire_respostaquestionario`
  - `usuario` (FK), `pergunta` (FK), `opcao` (FK), `respondido_em`
  - constraint: unique (`usuario`, `pergunta`) = `uq_resposta_usuario_pergunta`

### chat
- `HistoricoChat` → tabela esperada: `chat_historicochat`
  - `usuario` (FK opcional), `role` (user/assistant), `conteudo`, `criado_em`

### simulation
- `SimulacaoInvestimento` → tabela esperada: `simulation_simulacaoinvestimento`
  - `usuario` (FK)
  - `valor_inicial`, `aporte_mensal`, `prazo_meses`, `tipo_investimento`
  - `taxa_anual`, `valor_final`, `criado_em`

### apps sem modelagem de domínio
- `core`, `users`, `dashboard`: possuem `models.py` placeholder (não criam tabelas próprias além das padrão do Django).

## 2) Tabelas padrão do Django (infra)

Como o projeto usa `django.contrib.*` e autenticação padrão, é esperado existirem tabelas de infraestrutura após migrations, tipicamente:

- `django_migrations`
- `django_content_type`
- `auth_user`
- `auth_group`
- `auth_permission`
- `auth_user_groups`
- `auth_user_user_permissions`
- `django_admin_log`
- `django_session`

## 3) Mock data / fixtures (organização e mudanças)

### Objetivo
Organizar as fixtures para ficarem fáceis de manter e identificar.

### Padrão aplicado
Estrutura centralizada em `database/mock/fixtures/`, seguindo o padrão: **1 arquivo por entidade (model)**, agrupado por app.

Estrutura atual (usada pelo seed):

- `database/mock/fixtures/users/usuarios.json`
- `database/mock/fixtures/questionnaire/perfis.json`
- `database/mock/fixtures/questionnaire/perguntas.json`
- `database/mock/fixtures/questionnaire/opcoes.json`
- `database/mock/fixtures/questionnaire/respostas.json`
- `database/mock/fixtures/simulation/simulacoes.json`
- `database/mock/fixtures/chat/historico.json`

O arquivo legado `perguntas_opcoes.json` foi removido e não deve ser usado.

## 3.1) Páginas (templates) adicionadas

O trabalho de banco/fixtures foi feito para sustentar um MVP com telas.

Além das fixtures/seed, o repositório também passou a incluir/alterar páginas e assets (fora do escopo estrito do banco), como:
- templates do fluxo (`/login`, `/registro`, `/questionario`, `/resultado`, `/dashboard`, `/simulador`, `/historico`)
- scripts em `static/js/` para wizard do questionário, gráficos (Chart.js) e simulador

Observação: as fixtures e o seed continuam sendo a base para dados repetíveis nesses fluxos.

## 4) Seed (comando de carga de mock data)

O comando:
- `core/management/commands/seed_mock_data.py`

Foi reescrito como seed unificado para:
- limpar dados anteriores das tabelas envolvidas (evita duplicatas)
- carregar fixtures na ordem exata (7 etapas)
- imprimir progresso no terminal no formato `[1/7] ...`
- aceitar flag `--reset` (limpa tudo antes de recarregar)

Ordem de carga:
1) usuários → 2) perfis → 3) perguntas → 4) opções → 5) respostas → 6) simulações → 7) histórico

Como rodar:
- `python manage.py seed_mock_data --reset`

## 5) Tentativa de introspecção do Postgres (pendência)

Houve falha ao listar as tabelas reais no PostgreSQL durante o diagnóstico.

O erro de `UnicodeDecodeError` observado anteriormente foi mitigado trocando o driver para `psycopg` (v3) e adicionando sanitização do `DATABASE_URL` (URL-encoding da senha).

Observação: ainda pode ocorrer `OperationalError` por configuração de credenciais/serviço (Postgres não rodando, senha errada, etc.).

---

## 6) Arquivos e por quê

### Criados
- `database/mock/fixtures/users/usuarios.json`
  - Por quê: padronizar 3 usuários de teste (1 por perfil) para cenários repetíveis.
- `database/mock/fixtures/questionnaire/perfis.json`
  - Por quê: já carregar o perfil calculado (tipo + score) associado a cada usuário.
- `database/mock/fixtures/questionnaire/perguntas.json`
  - Por quê: manter as 10 perguntas do questionário em fixture dedicada.
- `database/mock/fixtures/questionnaire/opcoes.json`
  - Por quê: manter 3 opções por pergunta com pontuação 1/2/3.
- `database/mock/fixtures/questionnaire/respostas.json`
  - Por quê: simular respostas coerentes para cada usuário/perfil.
- `database/mock/fixtures/simulation/simulacoes.json`
  - Por quê: criar 2 simulações por usuário (tipos diferentes) para testes.
- `database/mock/fixtures/chat/historico.json`
  - Por quê: criar histórico mínimo de chat (3 mensagens por usuário) para testes.
- `RELATORIO_BANCO.md`
  - Por quê: registrar o estado atual do banco (entidades/tabelas esperadas) e as mudanças feitas em fixtures/seed.

### Alterados
- `core/management/commands/seed_mock_data.py`
  - Por quê: seed unificado com limpeza + ordem de carga + `--reset` e progresso `[1/7]`.
- `config/settings.py`
  - Por quê: sanitizar `DATABASE_URL` (URL-encoding da senha) e reduzir problemas de encoding em conexões.
- `requirements.txt`
  - Por quê: trocar driver de Postgres para `psycopg` (v3).
- `.env.example`
  - Por quê: documentar dica de URL-encoding para senhas com caracteres especiais.

### Removidos
- `database/mock/fixtures/questionnaire/perguntas_opcoes.json`
  - Por quê: deixar de vez fora do padrão e evitar divergência/duplicidade.
