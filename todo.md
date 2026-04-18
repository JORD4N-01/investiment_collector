# TODO - Proximos passos para concluir o projeto

Status: roteiro pratico para fechar o MVP e preparar entrega.

## Definicao de pronto (DoD)

- Fluxo completo funcionando: login -> questionario -> resultado -> dashboard -> simulador -> historico.
- API minima do contrato disponivel e documentada no Swagger.
- Dados de fundos carregados (mock + base para CVM real).
- Testes minimos passando.
- Projeto executando com configuracao de producao basica.

## P0 - Fechar MVP funcional (alta prioridade)

- [ ] Rodar smoke test completo com seed:
  - [ ] python manage.py migrate
  - [ ] python manage.py seed_mock_data --reset
  - [ ] validar manualmente todas as telas principais
- [ ] Revisar e corrigir erros de fluxo entre apps (users, questionnaire, dashboard, chat, simulation).
- [ ] Garantir persistencia correta de:
  - [ ] PerfilInvestidor (1 por usuario)
  - [ ] RespostaQuestionario (unico por usuario/pergunta)
  - [ ] SimulacaoInvestimento (com e sem fundo)
- [ ] Revisar validacoes de formulario e mensagens de erro amigaveis.
- [ ] Ajustar dados mock para ficarem consistentes com os novos campos de fundos.

## P1 - Implementar API do contrato (backend)

- [ ] Implementar endpoints:
  - [ ] POST /api/questionario/
  - [ ] GET /api/perfil/
  - [ ] GET /api/fundos/
  - [ ] GET /api/fundos/{cnpj}/
  - [ ] GET /api/fundos/{cnpj}/historico/
  - [ ] GET /api/fundos/{cnpj}/carteira/
  - [ ] POST /api/simulador/
  - [ ] POST /api/assistente/
- [ ] Criar serializers e validacoes de payload/params.
- [ ] Padronizar respostas de erro (400/401/404) conforme docs/contrato.md.
- [ ] Expor exemplos no schema OpenAPI e validar em /api/docs/.

## P1 - Dados de fundos e CVM

- [ ] Criar comando(s) de ingestao para Fundo, FundoInformeDiario e FundoCarteira.
- [ ] Garantir idempotencia de importacao (nao duplicar dados).
- [ ] Criar estrategia de atualizacao por periodo (diario/mensal).
- [ ] Definir fallback para manter sistema funcional sem fonte externa.

## P2 - Frontend e experiencia

- [ ] Trocar placeholders por graficos com dados reais (ou mocks alinhados ao banco).
- [ ] Adicionar filtros de classe/subclasse no dashboard.
- [ ] Integrar selecao de fundo no simulador com a tabela fundos_fundo.
- [ ] Melhorar feedback visual de estados vazios/erro/carregamento.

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
