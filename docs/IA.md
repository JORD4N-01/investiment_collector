# 📋 TODO — Integração IA (Groq + RAG)

> **Objetivo:** Substituir o assistente mock por uma IA real integrada com dados do banco  
> **Modelo:** Llama 3.3 via Groq API (gratuito)  
> **Pré-requisito:** PostgreSQL rodando com dados reais da CVM importados

---

## Legenda
- `[ ]` A fazer
- `[x]` Concluído
- `[~]` Em andamento

---

## PASSO 1 — Configurar o Groq

- [ ] Criar conta em https://console.groq.com
- [ ] Gerar API key gratuita
- [ ] Adicionar no `.env`:
  ```env
  GROQ_API_KEY=sua_chave_aqui
  GROQ_MODEL=llama-3.3-70b-versatile
  ```
- [ ] Adicionar no `.env.example` (sem o valor real):
  ```env
  GROQ_API_KEY=
  GROQ_MODEL=llama-3.3-70b-versatile
  ```
- [ ] Instalar o SDK:
  ```bash
  pip install groq
  ```
- [ ] Adicionar `groq` ao `requirements.txt`
- [ ] Confirmar que `settings.py` lê `GROQ_API_KEY` do ambiente:
  ```python
  GROQ_API_KEY = os.environ.get('GROQ_API_KEY')
  GROQ_MODEL = os.environ.get('GROQ_MODEL', 'llama-3.3-70b-versatile')
  ```

---

## PASSO 2 — Criar o serviço de contexto (RAG)

> O RAG consiste em buscar dados reais do banco e injetá-los no prompt antes de chamar a IA.
> A IA nunca acessa o banco diretamente — você busca os dados e passa no contexto.

- [ ] Criar `chat/services_contexto.py` com função `montar_contexto(usuario)`:
  - [ ] Buscar perfil do usuário (`PerfilInvestidor`)
  - [ ] Buscar última simulação do usuário (`SimulacaoInvestimento`)
  - [ ] Buscar último fundo visualizado (via sessão ou último registro)
  - [ ] Buscar histórico de cota dos últimos 3 meses do fundo (`FundoInformeDiario`)
  - [ ] Buscar composição de carteira mais recente do fundo (`FundoCarteira`)
  - [ ] Retornar dicionário estruturado:
    ```python
    {
        "perfil": {
            "tipo": "moderado",
            "score": 45
        },
        "fundo": {
            "cnpj": "...",
            "nome": "Fundo Exemplo",
            "classe": "Multimercado",
            "historico": [
                {"data": "2026-02-28", "valor_cota": 1.2341},
                {"data": "2026-03-31", "valor_cota": 1.2489},
                {"data": "2026-04-30", "valor_cota": 1.2601}
            ],
            "carteira": [
                {"categoria": "Títulos Públicos", "percentual": 55.12},
                {"categoria": "Crédito Privado", "percentual": 30.55},
                {"categoria": "Caixa", "percentual": 14.33}
            ]
        },
        "simulacao": {
            "valor_inicial": 1000.00,
            "aporte_mensal": 200.00,
            "prazo_meses": 24,
            "valor_final": 25400.00
        }
    }
    ```
- [ ] Tratar casos onde o usuário ainda não tem perfil, fundo ou simulação (retornar campos como `None`)

---

## PASSO 3 — Criar o serviço de chamada ao Groq

- [ ] Criar `chat/services_groq.py` com função `gerar_resposta(mensagem, historico, contexto)`:

  - [ ] Montar o **system prompt** com contexto educativo:
    ```
    Você é um assistente de educação financeira da plataforma Investiq.
    Seu papel é explicar conceitos financeiros de forma simples e didática,
    ajudar o usuário a entender os gráficos do dashboard e interpretar os
    dados dos fundos de investimento.

    Regras obrigatórias:
    - Nunca faça recomendações financeiras reais
    - Nunca garanta rentabilidade
    - Sempre reforce o caráter educativo da plataforma
    - Use linguagem simples, acessível a iniciantes
    - Quando citar números, use os dados fornecidos no contexto

    Dados do usuário:
    - Perfil: {tipo} (score: {score})
    - Fundo em análise: {nome} ({classe})
    - Histórico recente: {historico}
    - Composição da carteira: {carteira}
    - Última simulação: R$ {valor_inicial} por {prazo_meses} meses → R$ {valor_final}
    ```

  - [ ] Montar a lista de mensagens para o Groq:
    ```python
    messages = [
        {"role": "system", "content": system_prompt},
        *historico,  # últimas 10 mensagens da conversa
        {"role": "user", "content": mensagem}
    ]
    ```

  - [ ] Chamar a API do Groq:
    ```python
    from groq import Groq
    client = Groq(api_key=settings.GROQ_API_KEY)
    response = client.chat.completions.create(
        model=settings.GROQ_MODEL,
        messages=messages,
        max_tokens=512,
        temperature=0.7
    )
    return response.choices[0].message.content
    ```

  - [ ] Limitar histórico enviado para no máximo 10 mensagens anteriores
  - [ ] Tratar `RateLimitError` → retornar mensagem amigável ao usuário
  - [ ] Tratar `Timeout` → retornar mensagem amigável ao usuário
  - [ ] Tratar qualquer exceção genérica sem deixar o endpoint quebrar

---

## PASSO 4 — Atualizar o endpoint `/api/assistente/`

- [ ] Abrir a view atual de `POST /api/assistente/` em `chat/views.py`
- [ ] Substituir a lógica mock pela chamada real:
  ```python
  from chat.services_contexto import montar_contexto
  from chat.services_groq import gerar_resposta

  contexto = montar_contexto(request.user)
  resposta = gerar_resposta(
      mensagem=data['mensagem'],
      historico=data.get('historico', []),
      contexto=contexto
  )
  ```
- [ ] Salvar a troca no banco (`HistoricoChat`):
  - [ ] Salvar mensagem do usuário com `role='user'`
  - [ ] Salvar resposta da IA com `role='assistant'`
- [ ] Retornar resposta no formato do contrato:
  ```json
  {"resposta": "CDI é uma taxa..."}
  ```
- [ ] Confirmar que o endpoint ainda retorna erro padronizado em caso de falha

---

## PASSO 5 — Testar o assistente

- [ ] Testar no Swagger `/api/docs/` com usuário `moderado@teste.com`:
  - [ ] Pergunta genérica: `"O que é CDI?"`
  - [ ] Pergunta sobre perfil: `"Por que sou moderado?"`
  - [ ] Pergunta sobre fundo: `"Como está a rentabilidade do meu fundo?"`
  - [ ] Pergunta sobre carteira: `"O que esse fundo tem dentro?"`
  - [ ] Pergunta sobre simulação: `"Vale a pena investir R$1.000 por mês?"`
- [ ] Confirmar que as respostas usam dados reais do banco (não inventados)
- [ ] Confirmar que o histórico é salvo em `chat_historicochat`
- [ ] Testar comportamento com usuário sem perfil (recém cadastrado)
- [ ] Testar comportamento quando Groq está lento (simular timeout)

---

## PASSO 6 — Integrar no frontend (sidebar da IA)

- [ ] Confirmar que o chatbox da sidebar faz `POST /api/assistente/` ao enviar mensagem
- [ ] Enviar o `historico` das últimas mensagens junto no payload
- [ ] Exibir indicador de carregamento ("digitando...") enquanto aguarda resposta
- [ ] Exibir mensagem de erro amigável se o endpoint falhar
- [ ] Passar `contexto.fundo` baseado no fundo atualmente selecionado no dashboard
- [ ] Testar a sidebar com os 3 perfis de usuário

---

## PASSO 7 — Documentar

- [ ] Atualizar `docs/contrato.md` com o formato final do `POST /api/assistente/`
- [ ] Atualizar `claude.md` com a decisão:
  ```
  2026-04-23: Integração LLM ativada via Groq API (llama-3.3-70b-versatile).
  Assistente usa RAG com dados do banco (perfil, fundo, carteira, simulação).
  ```
- [ ] Adicionar `GROQ_API_KEY` na lista de variáveis de ambiente do README

---

## ✅ Critério de conclusão

O assistente está pronto quando:
- Responde perguntas usando dados reais do banco do usuário
- Salva todas as interações em `HistoricoChat`
- Trata erros sem quebrar o endpoint
- Sidebar do frontend exibe respostas em tempo real
- Funciona com os 3 perfis de usuário (conservador, moderado, arrojado)

---

## ⚠️ Limites gratuitos do Groq

| Modelo | Requisições/dia | Tokens/minuto |
|---|---|---|
| llama-3.3-70b-versatile | 14.400 | 6.000 |

Suficiente para desenvolvimento e apresentação do MVP.