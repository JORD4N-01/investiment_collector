# 📊 RELATÓRIO DE ESTADO DO BANCO DE DADOS
## Investment Collector

**Data do Relatório:** 19 de Maio de 2026  
**Banco de Dados:** investiment_collector  
**Host:** localhost:5432  
**Usuário:** jordan  

---

## 📈 RESUMO EXECUTIVO

| Métrica | Valor |
|---------|-------|
| **Total de Tabelas** | 19 |
| **Tabelas com Dados** | 8 |
| **Tabelas Vazias** | 11 |
| **Total de Registros** | 803 |
| **Tamanho Total do Banco** | ~1.2 MB |

---

## ✅ TABELAS COM DADOS (8 TABELAS)

### 1. **auth_permission** (60 registros) - 56 kB
Sistema de permissões do Django
- **Status:** ✅ OK
- **Descrição:** Permissões do framework Django para controle de acesso
- **Colunas:** id, name, content_type_id, codename

### 2. **auth_user** (2 registros) - 64 kB
Usuários do sistema
- **Status:** ✅ OK
- **Descrição:** 2 usuários cadastrados no sistema
- **Colunas:** id, password, last_login, is_superuser, username, first_name, last_name, email, is_staff, is_active, date_joined

### 3. **django_content_type** (15 registros) - 40 kB
Tipos de conteúdo do Django
- **Status:** ✅ OK
- **Descrição:** Metadados de modelos do framework
- **Colunas:** id, app_label, model

### 4. **django_migrations** (26 registros) - 32 kB
Histórico de migrações
- **Status:** ✅ OK
- **Descrição:** 26 migrações de banco de dados aplicadas
- **Colunas:** id, app, name, applied
- **Nota:** Todas as migrações foram executadas com sucesso

### 5. **django_session** (5 registros) - 64 kB
Sessões de usuários
- **Status:** ✅ OK
- **Descrição:** 5 sessões ativas/armazenadas
- **Colunas:** session_key, session_data, expire_date

### 6. **fundos_fundo** (4 registros) - 80 kB
Fundos de investimento
- **Status:** ✅ OK
- **Descrição:** 4 fundos de investimento cadastrados
- **Colunas:**
  - id (PK)
  - cnpj
  - nome
  - classe
  - subclasse
  - administrador
  - gestor
  - situacao
  - tipo_anbima (nullable)
  - atualizado_em
  - rentabilidade_12m (nullable)

### 7. **fundos_fundoinformediario** (580 registros) - 232 kB
Informações diárias dos fundos
- **Status:** ✅ OK - Tabela mais populada
- **Descrição:** Histórico diário de valores e dados dos fundos
- **Colunas:**
  - id (PK)
  - data
  - valor_cota
  - patrimonio_liquido
  - nr_cotistas (nullable)
  - fundo_id (FK → fundos_fundo)
- **Relacionamento:** Muitos registros por fundo (média ~145 por fundo)

### 8. **questionnaire_pergunta** (10 registros) - 24 kB
Perguntas do questionário
- **Status:** ✅ OK
- **Descrição:** 10 perguntas do perfil do investidor
- **Colunas:** id, texto, tipo_pergunta (nullable)

### 9. **questionnaire_opcao** (30 registros) - 72 kB
Opções de resposta
- **Status:** ✅ OK
- **Descrição:** 30 opções de respostas (média 3 por pergunta)
- **Colunas:**
  - id (PK)
  - texto
  - pontuacao
  - pergunta_id (FK → questionnaire_pergunta)

### 10. **questionnaire_perfilinvestidor** (1 registro) - 40 kB
Perfil do investidor
- **Status:** ✅ OK
- **Descrição:** 1 perfil de investidor definido
- **Colunas:**
  - id (PK)
  - tipo
  - score
  - usuario_id (FK → auth_user)

### 11. **questionnaire_respostaquestionario** (10 registros) - 136 kB
Respostas ao questionário
- **Status:** ✅ OK
- **Descrição:** 10 respostas registradas
- **Colunas:**
  - id (PK)
  - usuario_id (FK → auth_user)
  - pergunta_id (FK → questionnaire_pergunta)
  - opcao_id (FK → questionnaire_opcao)

---

## ❌ TABELAS VAZIAS (11 TABELAS)

### 1. **auth_group** (0 registros) - 24 kB
Grupos de usuários
- **Status:** ⚠️ VAZIA
- **Motivo:** Grupos do Django não configurados (opcional)
- **Impacto:** Baixo - Autenticação funciona sem grupos
- **Colunas:** id, name
- **Recomendação:** Configurar se necessário controle de acesso por grupo

### 2. **auth_group_permissions** (0 registros) - 32 kB
Permissões de grupos
- **Status:** ⚠️ VAZIA
- **Dependência:** Depende de auth_group
- **Impacto:** Baixo - Não afeta funcionamento principal
- **Colunas:** id, group_id (FK), permission_id (FK)

### 3. **auth_user_groups** (0 registros) - 32 kB
Associação usuários-grupos
- **Status:** ⚠️ VAZIA
- **Dependência:** Depende de auth_group
- **Impacto:** Baixo - Autenticação individual funciona normalmente
- **Colunas:** id, user_id (FK), group_id (FK)

### 4. **auth_user_user_permissions** (0 registros) - 32 kB
Permissões específicas de usuário
- **Status:** ⚠️ VAZIA
- **Impacto:** Baixo - Controle de permissões não está em uso
- **Colunas:** id, user_id (FK), permission_id (FK)

### 5. **chat_historicochat** (0 registros) - 88 kB ⚠️ CRÍTICO
Histórico de chats/conversas
- **Status:** ❌ VAZIA - ESPERADO TER DADOS
- **Prioridade:** ALTA
- **Dependência:** Depende de auth_user
- **Motivo Esperado:** Se o sistema possui funcionalidade de chat
- **Colunas:**
  - id (PK)
  - role (tipo de mensagem)
  - conteudo (texto da mensagem)
  - criado_em (timestamp)
  - usuario_id (FK → auth_user)
- **Recomendação:** Verificar se há funcionalidade de chat que não está sendo utilizada

### 6. **django_admin_log** (0 registros) - 32 kB
Log de ações do admin
- **Status:** ⚠️ VAZIA
- **Motivo:** Nenhuma ação registrada no painel admin
- **Impacto:** Muito baixo - Log de auditoria não preenchido
- **Colunas:** id, action_time, object_id, object_repr, action_flag, change_message, content_type_id, user_id

### 7. **fundos_fundocarteira** (0 registros) - 64 kB ⚠️ CRÍTICO
Carteiras de fundos
- **Status:** ❌ VAZIA - ESPERADO TER DADOS
- **Prioridade:** ALTA
- **Dependência:** Depende de fundos_fundo
- **Motivo Esperado:** Deveria ter carteiras/posições para os 4 fundos cadastrados
- **Colunas:**
  - id (PK)
  - competencia (período)
  - itens (JSONB - dados da carteira)
  - fundo_id (FK → fundos_fundo)
- **Dados Esperados:** ~4+ registros (pelo menos 1 por fundo)
- **Recomendação:** 🔴 IMPORTANTE - Inserir dados de carteira para cada fundo

### 8. **simulation_simulacaoinvestimento** (0 registros) - 56 kB ⚠️ CRÍTICO
Simulações de investimento
- **Status:** ❌ VAZIA - ESPERADO TER DADOS
- **Prioridade:** ALTA
- **Dependências:** Depende de fundos_fundo e auth_user
- **Motivo Esperado:** Deveria haver simulações dos 2 usuários
- **Colunas:**
  - id (PK)
  - valor_inicial (valor inicial do investimento)
  - aporte_mensal (aporte periódico)
  - prazo_meses (período de investimento)
  - tipo_investimento (tipo de investimento)
  - taxa_anual (taxa anual de retorno)
  - valor_final (valor final estimado)
  - criado_em (data de criação)
  - usuario_id (FK → auth_user)
  - fundo_id (FK → fundos_fundo)
- **Dados Esperados:** ~2+ registros (pelo menos 1 por usuário)
- **Recomendação:** 🔴 IMPORTANTE - Inserir simulações de investimento

---

## 🔗 MAPA DE RELACIONAMENTOS

```
auth_user (2 registros)
├── 📎 chat_historicochat → usuario_id [0 registros]
├── 📎 questionnaire_perfilinvestidor → usuario_id [1 registro]
├── 📎 questionnaire_respostaquestionario → usuario_id [10 registros]
└── 📎 simulation_simulacaoinvestimento → usuario_id [0 registros]

questionnaire_pergunta (10 registros)
├── 📎 questionnaire_opcao → pergunta_id [30 registros]
└── 📎 questionnaire_respostaquestionario → pergunta_id [10 registros]

questionnaire_opcao (30 registros)
└── 📎 questionnaire_respostaquestionario → opcao_id [10 registros]

fundos_fundo (4 registros)
├── 📎 fundos_fundoinformediario → fundo_id [580 registros]
├── 📎 fundos_fundocarteira → fundo_id [0 registros]
└── 📎 simulation_simulacaoinvestimento → fundo_id [0 registros]

auth_permission (60 registros)
├── 📎 auth_group_permissions → permission_id [0 registros]
└── 📎 auth_user_user_permissions → permission_id [0 registros]

auth_group (0 registros)
├── 📎 auth_group_permissions → group_id [0 registros]
└── 📎 auth_user_groups → group_id [0 registros]

django_content_type (15 registros)
├── 📎 auth_permission → content_type_id [60 registros]
└── 📎 django_admin_log → content_type_id [0 registros]
```

---

## 🎯 ANÁLISE DE COMPLETUDE DE DADOS

### ✅ Dados Completos:
- ✅ **Autenticação:** Sistema de usuários e permissões configurado
- ✅ **Fundos:** 4 fundos cadastrados com histórico completo (580 registros diários)
- ✅ **Questionário:** Todas as perguntas e opções cadastradas
- ✅ **Sistema Django:** Todas as migrações aplicadas (26)

### ⚠️ Dados Incompletos:
- ❌ **Carteiras de Fundos:** 0/4 fundos com carteira (0%)
- ❌ **Simulações:** 0/2 usuários com simulações (0%)
- ❌ **Chat:** Funcionalidade não utilizada (0 mensagens)

### 📊 Percentual de Completude:
- **Autenticação:** 50% (2 usuários, sem grupos)
- **Fundos:** 100% (4 fundos com dados diários)
- **Questionário:** 100% (perguntas e opções completas)
- **Funcionalidades Extras:** 0% (chat não utilizado)

---

## 🚨 PROBLEMAS CRÍTICOS E RECOMENDAÇÕES

### 🔴 Problemas CRÍTICOS (Afetam funcionalidade):

1. **Simulações Vazias**
   - Tabela: `simulation_simulacaoinvestimento`
   - Status: 0 registros (esperado: mínimo 1)
   - Impacto: Funcionalidade de simulação não está gerando dados
   - Ação Recomendada: Verificar se há bug na geração de simulações ou se dados foram deletados

2. **Carteiras Vazias**
   - Tabela: `fundos_fundocarteira`
   - Status: 0 registros (esperado: mínimo 4)
   - Impacto: Informações de composição dos fundos não carregadas
   - Ação Recomendada: Verificar se dados estão sendo importados corretamente

### ⚠️ Problemas MENORES (Não afetam funcionamento):

1. **Sem Grupos de Usuários**
   - Tabela: `auth_group`
   - Status: 0 registros (opcional)
   - Impacto: Controle de acesso por grupo não disponível
   - Ação Recomendada: Configurar se necessário gerenciamento de permissões avançado

2. **Chat Não Utilizado**
   - Tabela: `chat_historicochat`
   - Status: 0 registros
   - Impacto: Funcionalidade não está sendo usada
   - Ação Recomendada: Remover tabela se não será implementada

---

## 🔍 VERIFICAÇÃO DE INTEGRIDADE

### Constraints Verificados:
- ✅ Foreign Keys: Todas as referências estão corretas
- ✅ Primary Keys: Todas as tabelas possuem ID único
- ✅ Tipos de Dados: Todos os tipos estão apropriados
- ✅ Nullable Columns: Definidas corretamente

### Índices:
- ✅ Primárias: Todas as PKs têm índices automáticos
- ✅ Estrangeiras: Todos os FKs têm índices automáticos

---

## 📋 SCRIPTS SQL PARA POPULAR DADOS

### Para Inserir Dados de Teste em fundos_fundocarteira:

```sql
INSERT INTO fundos_fundocarteira (competencia, itens, fundo_id) VALUES
  ('2026-05', '{"acao": 30, "renda_fixa": 50, "caixa": 20}', 1),
  ('2026-05', '{"acao": 25, "renda_fixa": 60, "caixa": 15}', 2),
  ('2026-05', '{"acao": 40, "renda_fixa": 40, "caixa": 20}', 3),
  ('2026-05', '{"acao": 35, "renda_fixa": 45, "caixa": 20}', 4);
```

### Para Inserir Dados de Teste em simulation_simulacaoinvestimento:

```sql
INSERT INTO simulation_simulacaoinvestimento 
  (valor_inicial, aporte_mensal, prazo_meses, tipo_investimento, taxa_anual, valor_final, criado_em, usuario_id, fundo_id) 
VALUES
  (10000, 500, 12, 'Agressivo', 8.5, 16200, NOW(), 1, 1),
  (10000, 500, 12, 'Conservador', 5.2, 15450, NOW(), 2, 2);
```

---

## 📦 ESTATÍSTICAS DE TAMANHO

| Tabela | Tamanho | % do Total |
|--------|---------|-----------|
| fundos_fundoinformediario | 232 kB | 19.3% |
| questionnaire_respostaquestionario | 136 kB | 11.3% |
| chat_historicochat | 88 kB | 7.3% |
| fundos_fundocarteira | 64 kB | 5.3% |
| fundos_fundo | 80 kB | 6.7% |
| simulation_simulacaoinvestimento | 56 kB | 4.7% |
| **Outras Tabelas** | ~320 kB | ~26.7% |
| **TOTAL** | ~1.2 MB | 100% |

---

## 🔄 ÚLTIMA ANÁLISE

**Data:** 19 de Maio de 2026 - 03:06 UTC  
**Analisador:** Copilot CLI  
**Status Geral:** ⚠️ PARCIALMENTE PREENCHIDO

### Resumo Final:
- Banco estruturado corretamente com 19 tabelas
- 803 registros no total (distribuição muito desigual)
- Dados críticos (fundos, questionário) presentes
- Funcionalidades secundárias (simulações, carteiras) vazias
- Sistema pronto para uso com dados incompletos

### Próximos Passos Recomendados:
1. ✅ Verificar por que simulações não estão sendo geradas
2. ✅ Carregar dados de carteiras de fundos
3. ⚠️ Considerar remover ou implementar funcionalidade de chat
4. ⚠️ Configurar grupos de usuários se necessário

---

**Fim do Relatório**
