# Banco de Dados Atual

## Visao geral

O projeto Django esta configurado para usar PostgreSQL por padrao via `DATABASE_URL`, mas o workspace atual tambem contem um banco local SQLite em `db.sqlite3`.

O que foi confirmado neste workspace:

- As entidades de dominio estao definidas nas migrations dos apps `chat`, `fundos`, `questionnaire` e `simulation`.
- O arquivo `db.sqlite3` existe e contem as tabelas dessas entidades mais as tabelas de suporte do Django.
- Nao ha dump, schema exportado ou arquivo de migracao de PostgreSQL dentro de `database/postgres/` que permita confirmar o estado real do Postgres apenas pelo repositorio.

Arquivos de referencia:

- [config/settings.py](../config/settings.py)
- [README.md](../README.md)
- [chat/models.py](../chat/models.py)
- [fundos/models.py](../fundos/models.py)
- [questionnaire/models.py](../questionnaire/models.py)
- [simulation/models.py](../simulation/models.py)
- [db.sqlite3](../db.sqlite3)

## Configuracao do banco

Em [config/settings.py](../config/settings.py), o backend usa `dj_database_url.config(...)` e le `DATABASE_URL` do ambiente. Se nao houver variavel definida, o padrao apontado pelo projeto e:

- `postgres://postgres:postgres@localhost:5432/investiment_collector`

Ou seja:

- O projeto foi preparado para PostgreSQL.
- O banco SQLite local serve como snapshot/ambiente de desenvolvimento neste workspace.

## Tabelas existentes no SQLite atual

Estas sao as tabelas observadas diretamente em [db.sqlite3](../db.sqlite3):

### Tabelas de dominio do projeto

- `chat_historicochat`
- `fundos_fundo`
- `fundos_fundocarteira`
- `fundos_fundoinformediario`
- `questionnaire_perfilinvestidor`
- `questionnaire_pergunta`
- `questionnaire_opcao`
- `questionnaire_respostaquestionario`
- `simulation_simulacaoinvestimento`

### Tabelas de suporte do Django

- `auth_group`
- `auth_group_permissions`
- `auth_permission`
- `auth_user`
- `auth_user_groups`
- `auth_user_user_permissions`
- `django_admin_log`
- `django_content_type`
- `django_migrations`
- `django_session`

### Tabelas internas do SQLite

- `sqlite_sequence`
- `sqlite_stat1`
- `sqlite_stat4`

## Entidades e colunas principais

### chat

**HistoricoChat** -> tabela `chat_historicochat`

Campos:

- `id`
- `usuario` FK para `auth_user` ou modelo de usuario configurado em `AUTH_USER_MODEL`
- `role`
- `conteudo`
- `criado_em`

Arquivo:

- [chat/models.py](../chat/models.py#L7)

Observacoes:

- `usuario` e opcional (`null=True`, `blank=True`).
- `role` usa choices `user` e `assistant`.
- Ordenacao padrao por `criado_em` e `id`.

### fundos

**Fundo** -> tabela `fundos_fundo`

Campos:

- `id`
- `cnpj`
- `nome`
- `classe`
- `subclasse`
- `administrador`
- `gestor`
- `situacao`
- `tipo_anbima`
- `atualizado_em`
- `rentabilidade_12m`

Arquivo:

- [fundos/models.py](../fundos/models.py#L6)

Observacoes:

- Existe indice em `situacao` + `classe`.
- `situacao` tem default `EM FUNCIONAMENTO NORMAL`.

**FundoInformeDiario** -> tabela `fundos_fundoinformediario`

Campos:

- `id`
- `fundo` FK para `fundos_fundo`
- `data`
- `valor_cota`
- `patrimonio_liquido`
- `nr_cotistas`

Arquivo:

- [fundos/models.py](../fundos/models.py#L27)

Observacoes:

- Existe indice em `fundo` + `data`.
- Relacao: um fundo pode ter varios informes diarios.

**FundoCarteira** -> tabela `fundos_fundocarteira`

Campos:

- `id`
- `fundo` FK para `fundos_fundo`
- `competencia`
- `itens`

Arquivo:

- [fundos/models.py](../fundos/models.py#L43)

Observacoes:

- `itens` e um `JSONField` com lista por padrao.

### questionnaire

**PerfilInvestidor** -> tabela `questionnaire_perfilinvestidor`

Campos:

- `id`
- `usuario` OneToOne com usuario do sistema
- `tipo`
- `score`
- `criado_em`
- `atualizado_em`

Arquivo:

- [questionnaire/models.py](../questionnaire/models.py#L7)

Observacoes:

- `tipo` usa choices `conservador`, `moderado`, `arrojado`.
- Um usuario tem no maximo um perfil.

**Pergunta** -> tabela `questionnaire_pergunta`

Campos:

- `id`
- `texto`
- `categoria`
- `ordem`
- `ativa`
- `peso`

Arquivo:

- [questionnaire/models.py](../questionnaire/models.py#L23)

Observacoes:

- Ordem padrao por `ordem` e `id`.
- `peso` foi adicionado em migration posterior.

**Opcao** -> tabela `questionnaire_opcao`

Campos:

- `id`
- `pergunta` FK para `questionnaire_pergunta`
- `texto`
- `pontuacao`

Arquivo:

- [questionnaire/models.py](../questionnaire/models.py#L43)

**RespostaQuestionario** -> tabela `questionnaire_respostaquestionario`

Campos:

- `id`
- `usuario` FK para usuario do sistema
- `pergunta` FK para `questionnaire_pergunta`
- `opcao` FK para `questionnaire_opcao`
- `respondido_em`

Arquivo:

- [questionnaire/models.py](../questionnaire/models.py#L52)

Observacoes:

- Existe constraint de unicidade em `usuario` + `pergunta`.
- Existe indice em `usuario`.
- `pergunta` e `opcao` usam `PROTECT`.

### simulation

**SimulacaoInvestimento** -> tabela `simulation_simulacaoinvestimento`

Campos:

- `id`
- `usuario` FK para usuario do sistema
- `fundo` FK para `fundos_fundo`
- `valor_inicial`
- `aporte_mensal`
- `prazo_meses`
- `tipo_investimento`
- `taxa_anual`
- `valor_final`
- `criado_em`

Arquivo:

- [simulation/models.py](../simulation/models.py#L7)

Observacoes:

- `fundo` e opcional e usa `SET_NULL`.
- Ordenacao padrao por `criado_em` desc e `id` desc.
- A tabela recebeu `fundo` por migration posterior.

## Tabelas do Django

Estas tabelas de suporte fazem parte do schema criado pelas migracoes do Django, mas nao sao entidades de negocio do projeto:

- `auth_group`: grupos de permissao
- `auth_permission`: permissao granular por model
- `auth_user`: usuarios padrao do Django, ou tabela base do usuario customizado, dependendo da configuracao de `AUTH_USER_MODEL`
- `auth_user_groups`: relacao usuario-grupo
- `auth_user_user_permissions`: relacao usuario-permissao
- `django_admin_log`: log do admin
- `django_content_type`: catalogo de modelos instalados
- `django_migrations`: controle de migracoes aplicadas
- `django_session`: sessoes autenticadas

## Relacionamentos principais

- `chat_historicochat.usuario` -> usuario do sistema
- `fundos_fundoinformediario.fundo` -> `fundos_fundo`
- `fundos_fundocarteira.fundo` -> `fundos_fundo`
- `questionnaire_perfilinvestidor.usuario` -> usuario do sistema
- `questionnaire_opcao.pergunta` -> `questionnaire_pergunta`
- `questionnaire_respostaquestionario.usuario` -> usuario do sistema
- `questionnaire_respostaquestionario.pergunta` -> `questionnaire_pergunta`
- `questionnaire_respostaquestionario.opcao` -> `questionnaire_opcao`
- `simulation_simulacaoinvestimento.usuario` -> usuario do sistema
- `simulation_simulacaoinvestimento.fundo` -> `fundos_fundo`

## Apps sem tabela propria

Os apps abaixo existem no projeto, mas os models deles nao definem entidades persistidas:

- `core`
- `dashboard`
- `users`

Arquivos:

- [core/models.py](../core/models.py)
- [dashboard/models.py](../dashboard/models.py)
- [users/models.py](../users/models.py)

## Migrations que montam o schema

Migracoes relevantes observadas no workspace:

- `chat/migrations/0001_initial.py`
- `fundos/migrations/0001_initial.py`
- `questionnaire/migrations/0001_initial.py`
- `questionnaire/migrations/0002_migrate_agressivo_to_arrojado.py`
- `questionnaire/migrations/0003_pergunta_peso_and_more.py`
- `simulation/migrations/0001_initial.py`
- `simulation/migrations/0002_simulacaoinvestimento_fundo.py`

## Status do PostgreSQL

Nao foi possivel confirmar, com os arquivos presentes no workspace, se estas tabelas ja foram criadas em um banco PostgreSQL real.

Motivos:

- Nao existe dump do Postgres em `database/postgres/dumps/`.
- Nao existe schema exportado em `database/postgres/schema/`.
- Nao existe migracao ou script populado em `database/postgres/migrations/`.
- O unico banco verificavel localmente aqui e `db.sqlite3`.

Se o objetivo for validar o Postgres de verdade, a verificacao precisa ser feita no servidor/ambiente com acesso ao banco.

## Como verificar no Postgres

Consulta util para listar tabelas do schema publico:

```sql
SELECT tablename
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;
```

Para checar colunas de uma tabela especifica:

```sql
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'fundos_fundo'
ORDER BY ordinal_position;
```

## Resumo curto

- O schema de dominio atual do projeto tem 9 tabelas principais.
- O SQLite local confirma que essas tabelas existem no banco atual.
- O PostgreSQL esta previsto pela configuracao, mas nao pode ser validado a partir deste workspace sem acesso ao banco real.
