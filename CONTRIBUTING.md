# Contributing to DashAds ULBRA

Welcome to the **DashAds ULBRA** project! This project uses the **Synkra AIOS** framework for AI-orchestrated development.

## 🤖 Working with AI Agents

This project is designed to be managed and extended by AI agents. You can interact with specialized agents using `@mentions`:

- `@pm`: Use for planning, requirements, and product strategy.
- `@dev`: Use for implementing features and fixing bugs.
- `@gaia`: Specialized Creative Intelligence for ad performance analysis.
- `@architect`: Use for technical design and architectural decisions.
- `@qa`: Use for testing and quality auditing.

### Commands
All agents support standard commands prefixed with `*`:
- `*help`: Show available commands for the active agent.
- `*task {name}`: Execute a specific task.
- `*exit`: Return to the default AntiGravity mode.

## 🛠️ Development Workflow

1.  **Requirement Elicitation**: Use `@pm` to define new features or epics.
2.  **Implementation**: Use `@dev` to write code based on common patterns found in `src/`.
3.  **Validation**: Use `@qa` to run `npm run test` and `npm run lint`.
4.  **Deployment**: Follow the instructions in `DOCKER_DEPLOY.md`.

## 📝 Commit Standards

We follow [Conventional Commits](https://www.conventionalcommits.org/):
- `feat:` for new features.
- `fix:` for bug fixes.
- `docs:` for documentation changes.
- `chore:` for maintenance.

Example: `feat: add pacing visualization to budget dashboard`

---
*Powered by Synkra AIOS & AntiGravity*
