---
description: Execute Brownfield Discovery Workflow in Autonomous Engine Mode
---

# `*brown-disc` Automation Script

**Description:** This task acts as a single-command shortcut to execute the complete `brownfield-discovery` workflow in fully autonomous `engine` mode, bypassing manual agent handoffs.

## Task Definition (AIOS Task Format V1.0)

```yaml
task: runBrownfieldDiscoveryEngine()
responsavel: Orion (Commander)
responsavel_type: Agente
atomic_layer: Orchestration

**Entrada:**
- campo: action
  tipo: string
  origem: User Input
  obrigatório: false
  validação: Must be "start", "continue", "status", "skip", or "abort". Default: "start"

**Saída:**
- campo: workflow_state
  tipo: object
  destino: File system (.aios/{instance-id}-engine-state.yaml)
  persistido: true
```

## Execution

This task delegates directly to the AIOS Workflow Engine.

**If action is "start" or not provided:**
Run the following command internally to kick off the engine loop:
`*run-workflow brownfield-discovery start --mode=engine`

**If action is "continue":**
Run the following command internally:
`*run-workflow brownfield-discovery continue --mode=engine`

**If action is "status":**
Run the following command internally:
`*run-workflow brownfield-discovery status --mode=engine`

## End of Script
