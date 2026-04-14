# Arquitetura / Organização (MVP)

Este projeto segue um padrão modular por **apps** (bounded contexts) + uma separação simples em camadas para manter **código limpo** e **responsabilidades claras**.

## Padrão aplicado

### 1) App-based modular architecture (Django)
Cada domínio do sistema fica em um app separado:

- `core`: páginas gerais (landing)
- `users`: autenticação (placeholder no MVP)
- `questionnaire`: questionário e cálculo de perfil (regra fictícia)
- `dashboard`: painel e composição do contexto
- `chat`: chat simulado (UI + mensagens hardcoded)
- `simulation`: simulador com valores fictícios

### 2) Views finas (Thin Views)
As `views.py` fazem apenas:

- ler request/validar com form
- orquestrar chamadas
- retornar `render()`

A lógica é empurrada para outras camadas.

### 3) Service Layer (Regras / lógica)
Arquivos `services.py` guardam regras de negócio e cálculos.

Exemplos:
- `questionnaire/services.py`: cálculo do perfil (mock)
- `simulation/services.py`: cálculo da simulação (mock)

### 4) Selectors (Leitura / montagem de contexto)
Arquivos `selectors.py` centralizam “queries”/dados de leitura e composição de contexto.

Exemplos:
- `chat/selectors.py`: mensagens iniciais do chat
- `dashboard/selectors.py`: monta o contexto do dashboard

### 5) Forms (Validação / normalização)
Arquivos `forms.py` encapsulam validação e normalização de inputs.

Exemplos:
- `questionnaire/forms.py`: valida escolhas do questionário
- `simulation/forms.py`: normaliza o valor (vírgula/ponto) e valida campos

## Por que isso ajuda

- Evita `views.py` gigantes e difíceis de manter
- Facilita testes (services/selectors/forms são testáveis sem template)
- Mantém o projeto pronto para evoluir (persistir perfil em modelo, autenticação real, gráficos etc.)

## Observação

As regras do perfil e as taxas de simulação são **fictícias** e existem apenas para validar fluxo/UX do MVP.
