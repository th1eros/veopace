 <p align="center">
  <img src="frontend/vohup-web/public/brand/VPsimbolo.png" alt="Símbolo VOHUP" width="180" />
</p>

<h1 align="center">VOHUP</h1>

<p align="center">
  <strong>Planejamento, acompanhamento e inteligência para seus treinos de corrida.</strong>
</p>

<p align="center">
  <a href="https://github.com/th1eros/VOHUP/actions/workflows/ci.yml">
    <img src="https://github.com/th1eros/VOHUP/actions/workflows/ci.yml/badge.svg" alt="CI" />
  </a>
  <img src="https://img.shields.io/badge/.NET-8-512BD4?logo=dotnet&logoColor=white" alt=".NET 8" />
  <img src="https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black" alt="React 18" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/SQLite-Database-003B57?logo=sqlite&logoColor=white" alt="SQLite" />
</p>

---

## Sumário

- [Visão geral](#visão-geral)
- [Objetivos do projeto](#objetivos-do-projeto)
- [Funcionalidades](#funcionalidades)
- [Tecnologias](#tecnologias)
- [Arquitetura](#arquitetura)
- [Arquitetura de atividades esportivas](#arquitetura-de-atividades-esportivas)
- [Modelo canônico VOHUP](#modelo-canônico-vohup)
- [Importação universal de atividades](#importação-universal-de-atividades)
- [Integrações futuras](#integrações-futuras)
- [Segurança](#segurança)
- [Testes e qualidade](#testes-e-qualidade)
- [Executar localmente](#executar-localmente)
- [Integração contínua](#integração-contínua)
- [Roadmap](#roadmap)

## Visão geral

VOHUP é uma plataforma de planejamento, acompanhamento e inteligência para treinamento esportivo, com foco principal em corrida.

A aplicação reúne planejamento de treinos, execução de atividades, acompanhamento de indicadores de desempenho, perfil biométrico e análise da evolução do corredor.

A arquitetura utiliza frontend React e backend .NET, organizados em camadas para separar responsabilidades, facilitar manutenção e permitir evolução progressiva da plataforma.

Um dos objetivos estratégicos é construir uma camada independente de fabricantes e dispositivos esportivos, permitindo importar, normalizar, armazenar e analisar atividades provenientes de diferentes plataformas.

## Objetivos do projeto

- Centralizar planejamento e histórico de treinamento.
- Acompanhar a execução de sessões planejadas.
- Registrar atividades realizadas com GPS.
- Importar atividades esportivas de diferentes fabricantes.
- Consolidar métricas em um modelo de dados único.
- Acompanhar evolução fisiológica e esportiva.
- Desenvolver ferramentas de inteligência para análise de desempenho.
- Preservar integridade, rastreabilidade e segurança dos dados.

## Funcionalidades

| Módulo | Descrição |
| --- | --- |
| Perfil e biometria | Cadastro e acompanhamento de dados do corredor |
| Planejamento | Criação, organização e edição de sessões |
| Calendário | Organização de treinos planejados e executados |
| Execução com GPS | Registro de atividades e percursos |
| Performance | Métricas, histórico e resultados |
| Intelligence | Análise e comparação da evolução |
| Histórico de VO₂ | Registro e acompanhamento de avaliações aeróbicas |
| Atividades | Estrutura independente para atividades esportivas importadas |
| Importação FIT | Leitura e normalização de atividades FIT |
| Importação GPX | Planejada: leitura de trajetos e extensões esportivas |
| Importação TCX | Planejada: leitura de atividades e voltas |

## Tecnologias

| Camada | Tecnologias |
| --- | --- |
| Frontend | React 18, TypeScript, Vite |
| Estilização | CSS, Tailwind CSS |
| Backend | C#, .NET 8, ASP.NET Core |
| Persistência | Entity Framework Core, SQLite |
| Importação FIT | Garmin FIT SDK |
| Processamento XML | System.Xml, XmlReader (planejado para GPX/TCX) |
| Testes | xUnit |
| Automação | GitHub Actions |
| Infraestrutura futura | Oracle Cloud Infrastructure (OCI) |

## Arquitetura

O projeto utiliza separação em camadas, mantendo domínio, aplicação, infraestrutura e interface independentes.

```text
VOHUP/
├── .github/
│   └── workflows/
│       └── ci.yml
│
├── VOHUP.Api/
│   └── Endpoints REST, autenticação e middlewares
│
├── VOHUP.Api.Tests/
│   └── Testes da API
│
├── VOHUP.Application/
│   ├── DTOs/
│   ├── Interfaces/
│   ├── Services/
│   └── Validadores
│
├── VOHUP.Application.Tests/
│   └── Testes de aplicação
│
├── VOHUP.Domain/
│   └── Entities e regras de domínio
│
├── VOHUP.Infrastructure/
│   ├── Importers/
│   ├── Persistence/
│   └── Repositories
│
├── VOHUP.Infrastructure.Tests/
│   ├── Importers/
│   └── Persistence/
│
├── frontend/
│   └── vohup-web/
│
├── tools/
│   └── VOHUP.DbInspector/
│
└── VOHUP.sln
```

### Responsabilidades das camadas

| Camada | Responsabilidade |
| --- | --- |
| Domain | Entidades e regras fundamentais do negócio |
| Application | Casos de uso, contratos, DTOs e serviços |
| Infrastructure | Persistência, repositórios e integração com formatos externos |
| API | Exposição dos serviços por endpoints HTTP |
| Frontend | Interface e experiência do usuário |
| Tests | Validação automatizada das regras e implementações |

## Arquitetura de atividades esportivas

O VOHUP diferencia duas estruturas que possuem responsabilidades distintas:

### Workout

Representa o treino planejado pelo corredor ou treinador.

Contém a prescrição, organização dos exercícios, etapas e informações de planejamento.

### WorkoutSession

Representa a execução de um treino planejado.

Relaciona o planejamento à execução, permitindo comparar o que foi prescrito com o que foi realizado.

### Activity

Representa uma atividade esportiva efetivamente realizada e registrada por um dispositivo ou importada de um arquivo.

Uma atividade pode existir independentemente de um treino planejado.

Isso permite importar uma caminhada, corrida livre ou atividade esportiva sem exigir a existência prévia de um Workout ou WorkoutSession.

### Route

Representa os dados geográficos associados a uma atividade ou execução.

O relacionamento com Activity é opcional, permitindo reutilizar a estrutura de rotas sem tornar obrigatória a existência de uma sessão planejada.

## Modelo canônico VOHUP

O objetivo da arquitetura de importação é possuir um modelo canônico independente dos fabricantes.

Esse modelo será a representação central dos dados esportivos dentro do VOHUP.

O FIT será utilizado como referência de cobertura e riqueza de dados, mas não será o modelo interno obrigatório nem o único formato aceito.

### Categorias de informações previstas

| Categoria | Informações |
| --- | --- |
| Identificação | ID da atividade, origem e fabricante |
| Dispositivo | Fabricante, modelo e informações do equipamento |
| Atividade | Modalidade, data e horário |
| Desempenho | Distância, duração, ritmo e velocidade |
| GPS | Latitude, longitude, precisão e horário |
| Elevação | Altitude, ganho e perda acumulados |
| Frequência cardíaca | Média, máxima e séries temporais |
| Cadência | Cadência média e registros individuais |
| Potência | Potência média, máxima e séries temporais |
| Dinâmica de corrida | Métricas específicas disponibilizadas pelo dispositivo |
| Voltas | Splits, intervalos e informações de cada volta |
| Energia | Calorias e informações energéticas |
| Fisiologia | Métricas fisiológicas disponibilizadas pela fonte |
| Metadados | Identificadores externos e informações de origem |

A implementação dessas categorias será progressiva, respeitando a disponibilidade de cada informação nos arquivos de origem.

### Princípios do modelo

1. Independência de fabricante.
2. Preservação da informação original.
3. Normalização de unidades e formatos.
4. Campos opcionais para métricas não fornecidas.
5. Rastreabilidade da origem dos dados.
6. Compatibilidade com novos dispositivos e extensões.
7. Ausência de valores inventados ou estimados sem identificação explícita.

Quando um dispositivo não fornecer determinada métrica, ela permanecerá ausente.

Quando um fabricante fornecer informações adicionais ainda não contempladas pelo modelo canônico, a arquitetura deverá permitir sua preservação para futuras interpretações.

## Importação universal de atividades

O sistema de importação está sendo desenvolvido para receber arquivos esportivos de diferentes fabricantes e normalizá-los para o modelo interno do VOHUP.

### Formatos suportados e planejados

| Formato | Finalidade | Situação |
| --- | --- | --- |
| FIT | Dados esportivos estruturados, sessões, voltas, sensores e GPS | Parser implementado e testado |
| GPX | Trajetos, coordenadas, elevação e extensões esportivas | Em desenvolvimento |
| TCX | Atividades, voltas, métricas e registros temporais | Planejado |

### Arquitetura de importação

```text
Arquivo enviado
      |
      v
Validação de segurança
      |
      v
Identificação do formato
      |
      v
Parser específico
      |
      v
ParsedActivityData
      |
      v
Normalização para o modelo VOHUP
      |
      v
Verificação de duplicidade
      |
      v
Activity + Route
      |
      v
Persistência no banco de dados
```

Cada formato possui seu próprio parser, implementando o contrato `IActivityFileParser`.

Isso permite adicionar novos formatos sem acoplar as regras de negócio a bibliotecas ou fabricantes específicos.

### Implementações existentes

- Entidade `Activity`.
- Entidade `Route`.
- Repositório `IActivityRepository`.
- Implementação `ActivityRepository`.
- Interface `IActivityService`.
- Interface `IActivityFileParser`.
- DTOs de atividade, rota e importação.
- Persistência das atividades no SQLite.
- Relacionamento opcional entre Activity e Route.
- Índice único para hash do arquivo por usuário.
- Índice único para identificadores externos por usuário e origem.
- Parser FIT com Garmin FIT SDK.
- Testes de persistência e isolamento por usuário.

### Validação real do FIT

O parser FIT foi testado com um arquivo real exportado pelo Zepp, utilizando um Amazfit Balance.

Resultado do teste:

| Métrica | Resultado |
| --- | ---: |
| Modalidade | Walking |
| Duração | 59min14s |
| Distância | 3.423 metros |
| Frequência cardíaca média | 95 bpm |
| Frequência cardíaca máxima | 114 bpm |
| Cadência média | 46 |
| Elevação acumulada | 81 metros |
| Calorias | 421 |
| Dispositivo | Amazfit Balance |
| Coordenadas GPS | 3.397 |

Teste automatizado:

`VOHUP.Infrastructure.Tests.Importers.FitActivityParserTests.ParseAsync_ShouldReadRealZeppFitFile`

Resultado: aprovado.

Essa validação comprova a interpretação do arquivo utilizado, mas não representa garantia de compatibilidade com todas as variantes FIT de todos os fabricantes.

### Regras de normalização

Os parsers deverão:

- Converter horários para UTC.
- Validar coordenadas geográficas.
- Validar números e valores fora de faixa.
- Preservar métricas opcionais.
- Identificar corretamente modalidades esportivas.
- Preservar a origem e os metadados do dispositivo.
- Evitar perda de informações disponíveis no arquivo original.

### Segurança da importação

A importação deverá implementar:

- Limite de tamanho dos arquivos.
- Validação do conteúdo real, não somente da extensão.
- Validação de integridade quando aplicável.
- Processamento XML com DTD desabilitado.
- Desativação da resolução de entidades externas.
- Limites de processamento e profundidade XML.
- Isolamento dos dados por usuário autenticado.
- Deduplicação por hash SHA-256 e identificador externo.
- Armazenamento protegido dos arquivos originais.
- Tratamento controlado de arquivos inválidos.

A preservação dos arquivos originais permitirá reprocessamento futuro quando os parsers e o modelo canônico evoluírem.

## Integrações futuras

A arquitetura deverá permitir evolução para integrações diretas com plataformas e fabricantes, sem depender exclusivamente de exportação manual de arquivos.

### Fontes de dados previstas

| Plataforma ou fabricante | Possibilidade futura |
| --- | --- |
| Garmin | Garmin Connect e dispositivos Garmin |
| Amazfit | Zepp e dispositivos Amazfit |
| Strava | Sincronização de atividades |
| Polar | Dispositivos e serviços Polar |
| Suunto | Dispositivos e serviços Suunto |
| Apple | Integração com HealthKit |
| Android | Integração com Health Connect |

Essas integrações dependem de APIs, permissões, disponibilidade técnica e condições de acesso de cada fornecedor.

Não fazem parte da implementação atual.

### Envio de treinos para dispositivos

Além da importação de atividades realizadas, existe um segundo fluxo planejado: enviar treinos prescritos pelo VOHUP para dispositivos compatíveis.

Os dois fluxos são independentes:

- **Importação:** dispositivo ou plataforma → VOHUP.
- **Exportação:** VOHUP → dispositivo ou plataforma.

A disponibilidade de envio de treinos dependerá das capacidades e integrações oferecidas por cada fabricante.

## Segurança

A segurança é uma camada fundamental da arquitetura.

Diretrizes:

- Nunca versionar senhas, tokens, chaves privadas ou credenciais.
- Utilizar variáveis de ambiente e mecanismos seguros de armazenamento de segredos.
- Utilizar GitHub Actions Secrets para credenciais de automação.
- Validar autenticação e autorização nos endpoints.
- Garantir isolamento dos dados por usuário.
- Proteger arquivos originais e dados biométricos.
- Validar arquivos antes do processamento.
- Evitar XML External Entity (XXE) e outras vulnerabilidades de processamento de arquivos.
- Aplicar validação de integridade e deduplicação.
- Restringir permissões de acesso ao banco de dados e aos arquivos persistidos.

## Testes e qualidade

O projeto utiliza xUnit para testes automatizados.

A estratégia de testes contempla:

- Testes unitários das regras de negócio.
- Testes de serviços e validadores.
- Testes de persistência com Entity Framework Core.
- Testes de isolamento entre usuários.
- Testes de integridade e deduplicação.
- Testes dos parsers com arquivos esportivos reais.
- Validação de métricas e coordenadas.
- Testes de arquivos inválidos e malformados.

A cobertura de cada novo parser deverá incluir arquivos reais sempre que disponíveis.

## Executar localmente

### Requisitos

- .NET SDK 8
- Node.js 22 e npm
- Git

### Clonar

```bash
git clone https://github.com/th1eros/VOHUP.git
cd VOHUP
```

### Backend

```bash
dotnet restore VOHUP.sln
dotnet build VOHUP.sln
dotnet test VOHUP.sln
dotnet run --project VOHUP.Api
```

### Frontend

Em outro terminal, na raiz do repositório:

```bash
cd frontend/vohup-web
npm ci
npm run dev
```

> [!NOTE]
> Configure a URL da API conforme o ambiente do frontend.

## Integração contínua

O workflow `.github/workflows/ci.yml` valida o backend e compila o frontend.

A integração contínua deverá manter a validação automatizada das camadas e dos testes do projeto.

O deploy contínuo na Oracle Cloud Infrastructure (OCI) será documentado após a configuração definitiva.

## Roadmap

O desenvolvimento segue uma evolução progressiva, preservando a arquitetura existente.

| Etapa | Objetivo | Situação |
| --- | --- | --- |
| 1 | Estrutura de domínio e persistência de Activity | Concluído |
| 2 | Repositório e contratos de aplicação | Concluído |
| 3 | Parser FIT | Concluído e testado |
| 4 | Validação com arquivo real Amazfit | Concluído |
| 5 | Parser GPX com extensões esportivas | Em desenvolvimento |
| 6 | Parser TCX | Planejado |
| 7 | Evolução do modelo canônico de métricas | Planejado |
| 8 | Preservação segura dos arquivos originais | Planejado |
| 9 | Deduplicação e importação completa via API | Em evolução |
| 10 | Testes cruzados com arquivos Garmin | Pendente de amostras reais |
| 11 | Integrações diretas com fabricantes | Futuro |
| 12 | Envio de treinos para dispositivos | Futuro |

---

<p align="center">
  <strong>VOHUP — Sua evolução na corrida começa aqui.</strong>
</p>