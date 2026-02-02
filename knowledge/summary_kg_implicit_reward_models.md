# Knowledge Graphs are Implicit Reward Models: Path-Derived Signals Enable Compositional Reasoning

## Resumen Ejecutivo

Este paper de Princeton University (Yuval Kansal y Niraj K. Jha) presenta una innovadora metodología para mejorar el razonamiento composicional de LLMs usando **Knowledge Graphs (KGs) como modelos de recompensa implícitos**. La idea central es que en lugar de depender de feedback humano costoso, podemos derivar señales de recompensa directamente de las rutas (paths) del grafo de conocimiento para entrenar modelos que compongan hechos axiomáticos de manera verificable.

---

## Problema que Resuelve

Los LLMs actuales tienen dificultades con el **razonamiento composicional multi-hop** en dominios especializados (como medicina). Aunque funcionan bien en matemáticas y programación donde hay datos curados de alta calidad, fallan cuando necesitan:

1. Combinar múltiples hechos axiomáticos para resolver problemas complejos
2. Generalizar de tareas simples (1-3 hops) a tareas complejas (4-5 hops)
3. Mantener consistencia lógica sin memorizar patrones superficiales

---

## Arquitectura Propuesta

### Pipeline de Post-Training

```
Base Model → SFT (LoRA) → RL (GRPO)
```

1. **SFT (Supervised Fine-Tuning)**: Entrena el modelo con 19,660 ejemplos de QA derivados del KG para establecer conocimiento de dominio
2. **RL (GRPO)**: Afina con 5,000 ejemplos usando recompensas derivadas del KG

### Función de Recompensa (Core Innovation)

La recompensa total combina dos señales:

```
R_total(y) = R_bin(â, a*) + R_path(r, P)
```

#### 1. Binary Correctness Reward (R_bin)
```
R_bin = α si respuesta correcta, -β si incorrecta
(α=0.1, β=1.0 - penaliza más los errores)
```

#### 2. Path Alignment Reward (R_path) - INNOVACIÓN CLAVE
```
coverage(r, P) = |T(r) ∩ T(P)| / |T(P)|

R_path = min(γ₁ · coverage + γ₂ · I(hits ≥ 2), R_max) × φ_rep
```

Donde:
- `T(r)` = tokens del razonamiento del modelo
- `T(P)` = entidades del path ground-truth del KG
- `γ₁=1.2`, `γ₂=0.3`, `R_max=1.5`
- `φ_rep` = penalización por repetición

---

## Resultados Clave

### Generalización Composicional

| Modelo | 2-hop | 3-hop | 4-hop | 5-hop |
|--------|-------|-------|-------|-------|
| Base 14B | 72% | 68% | 63% | 58% |
| SFT-Only | 82% | 77% | 72% | 67% |
| **SFT+RL (propuesto)** | **88%** | **84%** | **80%** | **89%** |

**El modelo mejora +7.5% en 4-hop y +11.1% en 5-hop vs SFT-only**

### Comparación con Modelos Frontier

El modelo de 14B con este método **supera a GPT-5.2 y Gemini 3 Pro** en tareas de razonamiento multi-hop en el dominio médico.

---

## Zonas de Profundización

### Si te interesa RL para LLMs:
- **Sección 4.4** (Reward Design Exploration): Ablation studies de diferentes señales de recompensa
- **Apéndice A y B**: Estudios detallados de Zero-RL vs SFT+RL
- **Apéndice E**: Hiperparámetros de GRPO

### Si te interesa Knowledge Graphs:
- **Sección 3.3** (Medical KG: UMLS): Cómo se estructura el grafo médico
- **Sección 4.1** (Data Construction): Cómo generar datos de training desde KGs
- **Apéndice D**: Análisis de overlap train/test en paths del KG

### Si te interesa evaluar modelos de razonamiento:
- **Sección 5** (Results): Métricas por hop-length, dificultad, y categoría ICD-10
- **Sección 5.4** (Robustness): Tests de perturbación de formato

### Si te interesa aplicar esto a otros dominios:
- **Sección 6** (Discussion): Escalabilidad a otros dominios con KGs estructurados
- El paper sugiere que cualquier campo con KG puede usar este pipeline

---

## Implementación Técnica

### Componentes Necesarios

1. **Knowledge Graph**: Estructura de triples (head, relation, tail)
2. **Generador de datos**: Pipeline para crear QA desde paths del KG
3. **Función de recompensa**: Path alignment + binary correctness
4. **GRPO trainer**: Para el RL stage

### Hiperparámetros Clave

```yaml
SFT:
  lora_rank: 16
  lora_alpha: 16
  learning_rate: 2e-4

GRPO:
  num_generations: 2
  learning_rate: 8e-6
  temperature: 0.6
  top_p: 0.9
  max_completion_length: 1792
  repetition_penalty: 1.15
```

---

## Limitaciones y Trabajo Futuro

1. **Solo validado en dominio médico**: Necesita validación en otros dominios
2. **Requiere KG de alta calidad**: Depende de la cobertura del grafo
3. **Escala moderada**: Probado en modelos de 8B-14B parámetros

---

## Aplicación Potencial para este Proyecto

### Para implementar un PoC:

1. **Crear un KG simple** con PostgreSQL + Apache AGE para almacenar triples
2. **Generar datos de QA** a partir de paths del grafo
3. **Implementar la función de recompensa** en TypeScript
4. **Comparar rendimiento** de un modelo base vs el modelo con path-aligned rewards

### Métricas a medir:
- Accuracy por número de hops
- Cobertura de paths del KG en las respuestas
- Robustez a perturbaciones de formato

---

## Referencias Importantes del Paper

- UMLS (Unified Medical Language System) como KG médico
- GRPO (Group Relative Policy Optimization) para RL
- ICD-Bench como benchmark de evaluación
- LoRA para fine-tuning eficiente
