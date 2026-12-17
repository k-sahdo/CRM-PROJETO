# Rumo CRM

CRM de vendas para pequenas equipes: cadastro de contatos e empresas, um pipeline de oportunidades com arrastar e soltar, busca global e filtros que ficam na URL.

O front é feito em **Next.js + React + TypeScript** e a API em **Python (FastAPI) + PostgreSQL**. O front também roda sozinho, com dados de exemplo salvos no navegador, para quem quiser só testar a interface.

![Painel com o valor em aberto e a faixa do pipeline por etapa](docs/painel.png)

## O que dá para fazer

- **Painel**: valor em aberto, a distribuição do dinheiro por etapa, negócios que fecham nos próximos 30 dias e taxa de ganho.
- **Pipeline**: seis colunas (de "Novo lead" a "Ganho" e "Perdido"). Os cartões se movem com mouse, toque ou teclado, e a nova ordem é salva no servidor. Filtros por texto, empresa e faixa de valor.
- **Contatos**: tabela com busca, filtro por status, ordenação por nome ou data e paginação. Cadastro e edição com validação campo a campo e máscara de telefone.
- **Empresas**: lista com setor, número de pessoas e valor em aberto de cada conta. O painel lateral mostra as pessoas e os negócios da empresa.
- **Busca global** com `Ctrl K`: encontra contatos, empresas e negócios de qualquer tela.

Os filtros e o item aberto ficam na URL (`/contatos?status=customer&id=12`), então um link compartilhado abre exatamente a mesma tela.

![Pipeline com um cartão sendo arrastado entre colunas](docs/pipeline.png)

## Acessibilidade

A interface foi pensada para funcionar sem mouse e com leitor de tela:

- HTML semântico (`nav`, `main`, `table` com `caption` e `scope`, `dl` para detalhes) e link "Pular para o conteúdo".
- Cada campo de formulário tem `label`, e as mensagens de erro e dicas são ligadas ao campo com `aria-describedby` e `aria-invalid`.
- Diálogos usam o elemento nativo `<dialog>`, que já prende o foco, fecha com `Esc` e devolve o foco ao botão de origem.
- A busca global segue o padrão de combobox da WAI-ARIA (`aria-activedescendant`, navegação por setas).
- No pipeline, cada cartão tem um botão de mover: `Espaço` pega o cartão, as setas escolhem coluna e posição e `Espaço` solta. Cada passo é anunciado em português.
- Colunas ordenáveis informam o estado com `aria-sort`, filtros de status são botões de rádio nativos e as animações respeitam `prefers-reduced-motion`.

![Painel lateral de um contato aberto sobre a lista](docs/contatos.png)

## Tecnologias

| Parte | Ferramentas |
| --- | --- |
| Front | Next.js 16 (App Router), React 19, TypeScript, CSS Modules |
| Dados no front | TanStack Query (cache e atualização otimista ao mover cartões) |
| Formulários | React Hook Form + Zod |
| Arrastar e soltar | dnd-kit |
| API | FastAPI, SQLAlchemy 2, Pydantic 2, Alembic |
| Banco | PostgreSQL 16 |
| Testes | Vitest + Testing Library no front, Pytest na API |
| Qualidade | ESLint, Prettier, Ruff e GitHub Actions |

## Como rodar

### Só a interface (sem banco)

```bash
cd web
npm install
npm run dev
```

Abra http://localhost:3000. Sem a variável `NEXT_PUBLIC_API_URL`, o app usa dados de exemplo guardados no `localStorage`. O botão "Restaurar exemplo", no menu lateral, volta tudo ao estado inicial.

### Tudo com Docker

```bash
docker compose up --build
```

Sobe o PostgreSQL, a API em http://localhost:8000 (documentação em `/docs`) e o front em http://localhost:3000, já com dados de exemplo.

### Manualmente

Com um PostgreSQL rodando e um banco `crm` criado:

```bash
# API
cd api
python -m venv .venv
source .venv/bin/activate          # no Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
cp .env.example .env               # ajuste DATABASE_URL se precisar
alembic upgrade head
python -m app.seed
uvicorn app.main:app --reload

# Front, em outro terminal
cd web
cp .env.example .env.local
npm install
npm run dev
```

## Testes e verificações

```bash
# API (usa o banco definido em TEST_DATABASE_URL, por padrão crm_test)
cd api && pytest && ruff check .

# Front
cd web && npm test && npm run lint && npm run typecheck
```

O GitHub Actions roda tudo isso a cada push e pull request, incluindo o build do Next.js.

## Estrutura

```
api/
  app/
    models.py        tabelas (empresas, contatos, negócios)
    schemas.py       validação de entrada e formato das respostas
    routers/         endpoints por recurso
    seed.py          dados de exemplo
  alembic/           migrações do banco
  tests/
web/
  src/
    app/             rotas do Next.js
    components/ui/   componentes reutilizáveis (Button, Field, Dialog, ...)
    features/        telas e componentes de cada área
    lib/
      api/           cliente HTTP e tipos compartilhados
      demo/          versão da API que roda no navegador
```

## Decisões que valem comentar

- **Uma interface, duas implementações.** `CrmApi` define o contrato da API. O cliente HTTP e a versão de demonstração seguem o mesmo contrato, então as telas não sabem de onde vêm os dados.
- **Ordem dos cartões no servidor.** Cada negócio tem uma `position` dentro da coluna. Ao mover, a API fecha o espaço na coluna de origem e abre na de destino numa única transação. O front aplica a mesma regra no cache antes da resposta chegar, para o cartão não "pular" de volta.
- **Filtros na URL em vez de estado local.** Recarregar a página ou compartilhar o link mantém a busca, o filtro e o item aberto.
- **Componentes sem biblioteca de UI.** Botões, campos, diálogos e avisos foram escritos do zero sobre elementos nativos, para manter controle sobre acessibilidade e estilo.

## Próximos passos

- Autenticação e separação de dados por equipe.
- Histórico de atividades por negócio (ligações, reuniões, mudanças de etapa).
- Importação de contatos via CSV.
