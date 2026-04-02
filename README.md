# DashAds ULBRA 📊

![DashAds Hero Banner](./assets/hero-banner.png)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![React](https://img.shields.io/badge/React-20232A?style=flat&logo=react&logoColor=61DAFB)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=flat&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=flat&logo=supabase&logoColor=white)](https://supabase.com/)
[![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat&logo=vite&logoColor=white)](https://vitejs.dev/)

> **DashAds ULBRA** é uma plataforma de Business Intelligence de alta performance para monitoramento de campanhas de mídia digital, controle de budget e análise de criativos via IA.

---

## ✨ Funcionalidades Principais

- 💰 **Controle de Budget**: Planejado vs. Realizado por unidade, curso e plataforma.
- ⚡ **Pacing Dinâmico**: Lógica inteligente de ritmo de gasto com tolerância temporal.
- 📈 **Performance de Captação**: Funil completo de leads, CPL e CTR.
- 🌳 **Matriz de Investimento**: Visão hierárquica (EAD > Branding > Conversão).
- 🤖 **Gaia AI Assistant**: Análise proativa de criativos e consultoria de performance.

## 🛠️ Stack Tecnológica

### Frontend
- **Framework:** React 18 + Vite
- **Estilização:** Tailwind CSS + shadcn/ui
- **Gráficos:** Recharts
- **Estado:** TanStack Query (React Query)

### Backend
- **Banco de Dados:** PostgreSQL (Supabase)
- **Integração:** n8n (ETL & Orquestração)
- **Engine de IA:** Gemini Pro (via Edge Functions)

## 🚀 Como Começar

### Pré-requisitos
- Node.js 18+
- Docker (opcional)

### Instalação Local
```bash
# Instalar dependências
npm install

# Configurar variáveis de ambiente
cp .env.example .env.local

# Iniciar servidor de desenvolvimento
npm run dev
```

### Docker
```bash
docker build -t dashads-ulbra .
docker run -p 8080:80 dashads-ulbra
```

## 🤖 Ecossistema de IA (Synkra AIOS)

Este projeto é orquestrado via agentes especializados:
- `@pm`: Requisitos e Estratégia.
- `@dev`: Implementação e Refactoring.
- `@gaia`: Inteligência Criativa.

Para saber mais, veja nosso [Guia de Contribuição](./CONTRIBUTING.md).

## 📖 Documentação Detalhada

Acesse a [Base de Conhecimento](./docs/README.md) para:
- [Especificações Técnicas (PRD)](./docs/PRD.md)
- [Arquitetura de Sistema](./docs/architecture/system-architecture.md)
- [Manuais de ETL](./docs/ETL_n8n_Blueprint.md)

---
*Desenvolvido para DashAds ULBRA | 2026*
