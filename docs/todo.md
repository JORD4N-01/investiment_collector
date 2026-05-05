# TODO - Próximos passos para concluir o projeto

Status: roteiro prático para fechar o MVP e preparar entrega.
Última atualização: 2026-04-23

---

## Definição de pronto (DoD)

- Fluxo completo funcionando: login → questionário → resultado → dashboard → simulador → histórico.
- API mínima do contrato disponível e documentada no Swagger (8 endpoints implementados).
- Dados de fundos reais da CVM carregados no PostgreSQL.
- Assistente IA integrado com Groq (dados reais do banco no contexto).
- Frontend com UI/UX revisado e integrado à API real.
- Testes mínimos passando.

---

## ✅ Concluído

### P0 - MVP funcional
- [x] Smoke test completo com seed (migrate + seed_mock_data + validação manual)
- [x] Fluxo entre apps funcionando (users, questionnaire, dashboard, chat, simulation)
- [x] Persistência correta de PerfilInvestidor, RespostaQuestionario e SimulacaoInvestimento
- [x] Validações de formulário e mensagens de erro amigáveis
- [x] Dados mock consistentes com os campos de fundos

### P1 - API do contrato (backend)
- [x] POST /api/questionario/
- [x] GET /api/perfil/
- [x] GET /api/fundos/
- [x] GET /api/fundos/{cnpj}/
- [x] GET /api/fundos/{cnpj}/historico/
- [x] GET /api/fundos/{cnpj}/carteira/
- [x] POST /api/simulador/
- [x] POST /api/assistente/ (mock — será substituído pelo Groq)
- [x] Serializers e validações de payload/params
- [x] Respostas de erro padronizadas (400/401/404)
- [x] Schema OpenAPI disponível em /api/docs/

### P1 - Dados CVM
- [x] Comando de ingestão para Fundo, FundoInformeDiario e FundoCarteira
- [x] Idempotência de importação (sem duplicar dados)
- [x] Estratégia de atualização por período (diário/mensal)
- [x] Fallback para manter sistema funcional sem fonte externa
- [x] Filtros por classe e subclasse em GET /api/fundos/
- [x] Documentação em docs/cvm.md e README.md

### P2 - Frontend (primeira fase)
- [x] Gráficos com dados reais ou mocks alinhados ao banco
- [x] Filtros de classe/subclasse no dashboard
- [x] Seleção de fundo no simulador integrada com fundos_fundo
- [x] Feedback visual de estados vazios/erro/carregamento

---

## 🔄 Em andamento

### Migração SQLite → PostgreSQL
- [ ] Confirmar PostgreSQL rodando e banco `investiment_collector` acessível
- [ ] Atualizar `DATABASE_URL` no `.env` para PostgreSQL
- [ ] Rodar `python manage.py migrate`
- [ ] Rodar `python manage.py seed_mock_data --reset`
- [ ] Rodar `python manage.py importar_cvm`
- [ ] Validar todos os endpoints no Swagger com dados reais
- [ ] Testar fluxo completo no navegador com PostgreSQL

---

## ⬜ A fazer

### Assistente IA — Integração Groq + RAG
- [ ] Criar conta em console.groq.com e gerar API key gratuita
- [ ] Adicionar `GROQ_API_KEY` no `.env`
- [ ] Instalar SDK: `pip install groq`
- [ ] Criar `chat/services_groq.py` com função de chamada à API Groq
- [ ] Implementar montagem de contexto com dados reais do banco:
  - [ ] Perfil do usuário (tipo, score)
  - [ ] Último fundo visualizado (nome, classe, histórico 3 meses)
  - [ ] Composição da carteira do fundo
  - [ ] Última simulação do usuário
- [ ] Definir system prompt educativo (sem recomendações financeiras reais)
- [ ] Substituir resposta mock em `POST /api/assistente/` pela chamada real ao Groq
- [ ] Salvar interações em HistoricoChat (role user + role assistant)
- [ ] Tratar erros de rate limit e timeout do Groq
- [ ] Testar no Swagger com perguntas sobre CDI, perfil e fundos reais

### Frontend — UI/UX e integração final
- [ ] Conectar chatbox da sidebar ao endpoint real `/api/assistente/`
- [ ] Exibir contexto do fundo selecionado na sidebar da IA
- [ ] Revisar layout e consistência visual em todas as páginas
- [ ] Garantir responsividade mobile em todas as telas
- [ ] Melhorar microinterações (hover, transições, loading states)
- [ ] Revisar tipografia, espaçamento e hierarquia visual
- [ ] Testar em diferentes navegadores (Chrome, Firefox, Safari)
- [ ] Testar fluxo completo com os 3 perfis (conservador, moderado, arrojado)

### Qualidade e testes mínimos
- [ ] Testes dos services do questionário e simulação
- [ ] Testes dos endpoints principais da API
- [ ] Smoke test de autenticação
- [ ] Confirmar que nenhuma rota protegida é acessível sem login

---

## Checklist final de entrega

- [ ] Banco PostgreSQL rodando com dados reais da CVM
- [ ] Assistente IA respondendo com contexto real do banco
- [ ] Sem migrations pendentes
- [ ] Sem erros no carregamento das páginas principais
- [ ] Todos os endpoints do contrato respondendo no formato esperado
- [ ] Swagger atualizado e consistente com a implementação
- [ ] Fluxo completo validado com os 3 perfis de usuário
- [ ] Documentação revisada (README + contrato.md + cvm.md)

---

## ⚠️ Fora do escopo deste MVP

- Deploy (Railway/Render) — ficará para depois da entrega
- Login social com Google OAuth
- Agendamento automático da ingestão CVM (cron/Celery)
- Histórico além de 3 meses de informe diário