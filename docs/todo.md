# TODO - Proximos passos para concluir o projeto

Status: roteiro pratico para fechar o MVP e preparar entrega.

## Definicao de pronto (DoD)

- Fluxo completo funcionando: login -> questionario -> resultado -> dashboard -> simulador -> historico.
- API minima do contrato disponivel e documentada no Swagger (fase atual: 8 endpoints implementados).
- Dados de fundos carregados (mock + base para CVM real).
- Testes minimos passando.
- Projeto executando com configuracao de producao basica.

## P1 - API CVM (prioridade atual)

- [x] Fechar o contrato dos endpoints de fundos com base nos dados da CVM.
- [x] Garantir que a ingestao populando a base use a fonte correta da CVM e mapeie os campos sem perder informacao.
- [x] Implementar filtros por classe e subclasse em `GET /api/fundos/`.
- [x] Validar `GET /api/fundos/{cnpj}/`, `GET /api/fundos/{cnpj}/historico/` e `GET /api/fundos/{cnpj}/carteira/` com dados reais.
- [x] Revisar idempotencia da importacao para nao duplicar `Fundo`, `FundoInformeDiario` e `FundoCarteira`.
- [x] Tratar indisponibilidade da CVM com fallback e mensagens claras no comando de importacao.
- [x] Alinhar `docs/cvm.md`, `docs/ARCHITECTURE.md` e `README.md` com o fluxo real implementado.
- [x] Criar testes para a importacao e para os endpoints da API de fundos.
- [x] Documentar como executar a carga inicial (`python manage.py importar_cvm`) e como atualizar historicos por periodo.

## P0 - Fechar MVP funcional (alta prioridade)

- [x] Rodar smoke test completo com seed:
  - [x] python manage.py migrate
  - [x] python manage.py seed_mock_data --reset
  - [x] validar manualmente todas as telas principais
- [x] Revisar e corrigir erros de fluxo entre apps (users, questionnaire, dashboard, chat, simulation).
- [x] Garantir persistencia correta de:
  - [x] PerfilInvestidor (1 por usuario)
  - [x] RespostaQuestionario (unico por usuario/pergunta)
  - [x] SimulacaoInvestimento (com e sem fundo)
- [x] Revisar validacoes de formulario e mensagens de erro amigaveis.
- [x] Ajustar dados mock para ficarem consistentes com os novos campos de fundos.

## P1 - Implementar API do contrato (backend)

- [x] Implementar endpoints:
  - [x] POST /api/questionario/
  - [x] GET /api/perfil/
  - [x] GET /api/fundos/
  - [x] GET /api/fundos/{cnpj}/
  - [x] GET /api/fundos/{cnpj}/historico/
  - [x] GET /api/fundos/{cnpj}/carteira/
  - [x] POST /api/simulador/
  - [x] POST /api/assistente/
- [x] Criar serializers e validacoes de payload/params (endpoints implementados).
- [x] Padronizar respostas de erro (400/401/404) conforme docs/contrato.md.
- [x] Expor schema OpenAPI e validar em /api/docs/.

## P1 - Dados de fundos e CVM

- [x] Criar comando(s) de ingestao para Fundo, FundoInformeDiario e FundoCarteira.
- [x] Garantir idempotencia de importacao (nao duplicar dados).
- [x] Criar estrategia de atualizacao por periodo (diario/mensal).
- [x] Definir fallback para manter sistema funcional sem fonte externa.

## P2 - Frontend e experiencia

- [x] Trocar placeholders por graficos com dados reais (ou mocks alinhados ao banco).
- [x] Adicionar filtros de classe/subclasse no dashboard.
- [x] Integrar selecao de fundo no simulador com a tabela fundos_fundo.
- [x] Melhorar feedback visual de estados vazios/erro/carregamento.

## P2 - Qualidade, seguranca e operacao

- [ ] Criar testes automatizados minimos:
  - [ ] services do questionario e simulacao
  - [ ] endpoints API principais
  - [ ] smoke test de autenticacao
- [ ] Revisar configuracao de producao:
  - [ ] DEBUG=False
  - [ ] ALLOWED_HOSTS
  - [ ] SECRET_KEY via variavel de ambiente
  - [ ] static files (whitenoise/collectstatic)
- [ ] Preparar deploy (Railway/Render) com migrate e seed inicial.
- [ ] Atualizar README com passo a passo final de uso e deploy.

## Checklist final de entrega

- [ ] Sem migrations pendentes.
- [ ] Sem erros no carregamento das paginas principais.
- [ ] Endpoints do contrato respondendo no formato esperado.
- [ ] Swagger atualizado e consistente com implementacao.
- [ ] Documentacao final revisada (README + contrato + arquitetura).
