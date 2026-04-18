# Banco de Dados: investiment_collector

**Usuário:** jordan  
**Data de Geração:** 2026-04-18  
**Total de Tabelas:** 19

---

## Tabelas do Sistema Django

### 1. auth_group
- **Descrição:** Grupos de usuários para controle de acesso
- **Colunas:**
  - `id` (integer) - Identificador único
  - `name` (character varying) - Nome do grupo

---

### 2. auth_group_permissions
- **Descrição:** Permissões associadas aos grupos
- **Colunas:**
  - `id` (bigint) - Identificador único
  - `group_id` (integer) - Referência ao grupo
  - `permission_id` (integer) - Referência à permissão

---

### 3. auth_permission
- **Descrição:** Definição de permissões do sistema
- **Colunas:**
  - `id` (integer) - Identificador único
  - `name` (character varying) - Nome da permissão
  - `content_type_id` (integer) - Tipo de conteúdo
  - `codename` (character varying) - Código da permissão

---

### 4. auth_user
- **Descrição:** Usuários do sistema
- **Colunas:**
  - `id` (integer) - Identificador único
  - `password` (character varying) - Senha criptografada
  - `last_login` (timestamp with time zone) - Último acesso
  - `is_superuser` (boolean) - Se é administrador
  - `username` (character varying) - Nome de usuário
  - `first_name` (character varying) - Primeiro nome
  - `last_name` (character varying) - Sobrenome
  - `email` (character varying) - Email
  - `is_staff` (boolean) - Se é staff
  - `is_active` (boolean) - Se está ativo
  - `date_joined` (timestamp with time zone) - Data de criação

---

### 5. auth_user_groups
- **Descrição:** Grupos dos usuários
- **Colunas:**
  - `id` (bigint) - Identificador único
  - `user_id` (integer) - Referência ao usuário
  - `group_id` (integer) - Referência ao grupo

---

### 6. auth_user_user_permissions
- **Descrição:** Permissões individuais dos usuários
- **Colunas:**
  - `id` (bigint) - Identificador único
  - `user_id` (integer) - Referência ao usuário
  - `permission_id` (integer) - Referência à permissão

---

### 7. django_admin_log
- **Descrição:** Log de ações realizadas no admin do Django
- **Colunas:**
  - `id` (integer) - Identificador único
  - `action_time` (timestamp with time zone) - Hora da ação
  - `object_id` (text) - ID do objeto modificado
  - `object_repr` (character varying) - Representação do objeto
  - `action_flag` (smallint) - Tipo de ação (add/change/delete)
  - `change_message` (text) - Mensagem de mudança
  - `content_type_id` (integer) - Tipo de conteúdo
  - `user_id` (integer) - Usuário que fez a ação

---

### 8. django_content_type
- **Descrição:** Tipos de conteúdo do Django
- **Colunas:**
  - `id` (integer) - Identificador único
  - `app_label` (character varying) - Rótulo da aplicação
  - `model` (character varying) - Nome do modelo

---

### 9. django_migrations
- **Descrição:** Histórico de migrações do banco
- **Colunas:**
  - `id` (bigint) - Identificador único
  - `app` (character varying) - Aplicação
  - `name` (character varying) - Nome da migração
  - `applied` (timestamp with time zone) - Data de aplicação

---

### 10. django_session
- **Descrição:** Sessões de usuários
- **Colunas:**
  - `session_key` (character varying) - Chave da sessão
  - `session_data` (text) - Dados da sessão
  - `expire_date` (timestamp with time zone) - Data de expiração

---

## Tabelas de Negócio

### 11. fundos_fundo
- **Descrição:** Informações dos fundos de investimento
- **Colunas:**
  - `id` (bigint) - Identificador único
  - `cnpj` (character varying) - CNPJ do fundo
  - `nome` (character varying) - Nome do fundo
  - `classe` (character varying) - Classe do fundo
  - `subclasse` (character varying) - Subclasse do fundo
  - `administrador` (character varying) - Administrador
  - `gestor` (character varying) - Gestor do fundo

---

### 12. fundos_fundocarteira
- **Descrição:** Composição da carteira dos fundos
- **Colunas:**
  - `id` (bigint) - Identificador único
  - `competencia` (character varying) - Período de referência
  - `itens` (jsonb) - Itens da carteira em formato JSON
  - `fundo_id` (bigint) - Referência ao fundo

---

### 13. fundos_fundoinformediario
- **Descrição:** Informações diárias dos fundos (histórico de cotas)
- **Colunas:**
  - `id` (bigint) - Identificador único
  - `data` (date) - Data da informação
  - `valor_cota` (numeric) - Valor da cota
  - `patrimonio_liquido` (numeric) - Patrimônio líquido
  - `fundo_id` (bigint) - Referência ao fundo

---

## Tabelas de Chat

### 14. chat_historicochat
- **Descrição:** Histórico de mensagens de chat
- **Colunas:**
  - `id` (bigint) - Identificador único
  - `role` (character varying) - Papel (user/assistant)
  - `conteudo` (text) - Conteúdo da mensagem
  - `criado_em` (timestamp with time zone) - Data/hora de criação
  - `usuario_id` (integer) - Referência ao usuário

---

## Tabelas de Questionário

### 15. questionnaire_pergunta
- **Descrição:** Perguntas do questionário de investidor
- **Colunas:**
  - `id` (bigint) - Identificador único
  - `texto` (character varying) - Texto da pergunta
  - `categoria` (character varying) - Categoria da pergunta
  - `ordem` (integer) - Ordem de exibição
  - `ativa` (boolean) - Se está ativa

---

### 16. questionnaire_opcao
- **Descrição:** Opções de resposta das perguntas
- **Colunas:**
  - `id` (bigint) - Identificador único
  - `texto` (character varying) - Texto da opção
  - `pontuacao` (integer) - Pontuação associada
  - `pergunta_id` (bigint) - Referência à pergunta

---

### 17. questionnaire_respostaquestionario
- **Descrição:** Respostas dos usuários ao questionário
- **Colunas:**
  - `id` (bigint) - Identificador único
  - `respondido_em` (timestamp with time zone) - Data/hora de resposta
  - `opcao_id` (bigint) - Referência à opção escolhida
  - `pergunta_id` (bigint) - Referência à pergunta
  - `usuario_id` (integer) - Referência ao usuário

---

## Tabelas de Usuário e Simulação

### 18. users_perfilinvestidor
- **Descrição:** Perfil do investidor definido pelo questionário
- **Colunas:**
  - `id` (bigint) - Identificador único
  - `tipo` (character varying) - Tipo de perfil (conservador/moderado/arrojado)
  - `score` (integer) - Pontuação total
  - `criado_em` (timestamp with time zone) - Data de criação
  - `atualizado_em` (timestamp with time zone) - Data de última atualização
  - `usuario_id` (integer) - Referência ao usuário

---

### 19. simulation_simulacaoinvestimento
- **Descrição:** Simulações de investimento realizadas
- **Colunas:**
  - `id` (bigint) - Identificador único
  - `valor_inicial` (numeric) - Valor inicial investido
  - `aporte_mensal` (numeric) - Aporte mensal
  - `prazo_meses` (integer) - Prazo em meses
  - `tipo_investimento` (character varying) - Tipo de investimento
  - `taxa_anual` (numeric) - Taxa anual
  - `valor_final` (numeric) - Valor final simulado
  - `criado_em` (timestamp with time zone) - Data de criação
  - `usuario_id` (integer) - Referência ao usuário

---

## Resumo da Arquitetura

Este banco de dados implementa um sistema **Django de gestão de investimentos** com as seguintes funcionalidades:

- ✅ **Autenticação e Autorização** (auth_*)
- ✅ **Gestão de Fundos** (fundos_*)
- ✅ **Questionário de Perfil** (questionnaire_*)
- ✅ **Simulador de Investimentos** (simulation_*)
- ✅ **Chat com IA** (chat_*)
- ✅ **Perfil do Investidor** (users_*)
- ✅ **Sistema de Admin Django** (django_*)

