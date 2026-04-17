# Relatório — Banco de dados (estado atual e mudanças)

Data: 2026-04-17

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
**1 arquivo de fixture por entidade (model)**, agrupado por app.

### Mudança efetuada (questionnaire)
Antes, existia um único arquivo combinando perguntas + opções:
- `database/mock/fixtures/questionnaire/perguntas_opcoes.json`

Agora as fixtures foram separadas em:
- `database/mock/fixtures/questionnaire/perguntas.json` (somente `questionnaire.pergunta`)
- `database/mock/fixtures/questionnaire/opcoes.json` (somente `questionnaire.opcao`)

Motivo: facilitar manutenção (editar perguntas sem mexer em opções e vice-versa), reduzir conflitos e deixar a organização clara.

Observação: o arquivo antigo `perguntas_opcoes.json` foi mantido (legado/rollback), mas não é mais o padrão usado no seed.

## 3.1) Páginas (templates) adicionadas

Nenhuma página/template foi adicionada ou alterada como parte deste trabalho. As mudanças foram focadas apenas em **dados mock (fixtures)** e no **comando de seed**.

## 4) Seed (comando de carga de mock data)

O comando existente:
- `core/management/commands/seed_mock_data.py`

Foi atualizado para carregar as novas fixtures separadas, mantendo a ordem correta:
1) carrega perguntas
2) carrega opções

Em seguida, o seed:
- cria/garante um usuário de teste (email/senha parametrizáveis)
- preenche `RespostaQuestionario` e calcula `PerfilInvestidor`
- cria uma `SimulacaoInvestimento`
- cria um pequeno histórico em `HistoricoChat` (se ainda não existir)

Como rodar (exemplo):
- `python manage.py seed_mock_data`
- `python manage.py seed_mock_data --email tester@example.com --password tester123`

## 5) Tentativa de introspecção do Postgres (pendência)

Foi feita uma tentativa de listar as tabelas reais do banco via introspecção do Django (`connection.introspection.table_names()`), mas a conexão ao PostgreSQL falhou com:
- `UnicodeDecodeError: 'utf-8' codec can't decode byte ...`

Interpretação provável: algum componente da string de conexão (`DATABASE_URL`) contém caracteres fora de UTF-8 (por exemplo, senha com acentuação ou caracteres especiais em encoding inesperado).

Quando esse ponto for corrigido (ajustando o `DATABASE_URL`), dá para listar as tabelas reais existentes no schema e confirmar 100% o estado do banco.

---

## 6) Arquivos e por quê

### Criados
- `database/mock/fixtures/questionnaire/perguntas.json`
  - Por quê: separar fixtures por entidade (`Pergunta`) para facilitar manutenção e reduzir conflitos.
- `database/mock/fixtures/questionnaire/opcoes.json`
  - Por quê: separar fixtures por entidade (`Opcao`) e permitir editar opções sem mexer no arquivo de perguntas.
- `RELATORIO_BANCO.md`
  - Por quê: registrar o estado atual do banco (entidades/tabelas esperadas) e as mudanças feitas em fixtures/seed.

### Alterados
- `core/management/commands/seed_mock_data.py`
  - Por quê: trocar o carregamento de um arquivo único (`perguntas_opcoes.json`) pelo novo padrão (carregar `perguntas.json` e depois `opcoes.json`).

### Mantidos (legado)
- `database/mock/fixtures/questionnaire/perguntas_opcoes.json`
  - Por quê: preservar compatibilidade/rollback rápido caso seja necessário voltar ao formato antigo.
