# Simulations Schema — 6 Tables

## Tables

| Table | Purpose | Owner Module |
|-------|---------|-------------|
| `simulations` | Simulation definitions | simulations |
| `simulation_steps` | Step screenshots + instructions | simulations |
| `simulation_hotspots` | Interactive click/type areas | simulations |
| `simulation_attempts` | Learner attempts | simulations |
| `simulation_step_results` | Per-step results | simulations |
| `simulation_unit_links` | Simulation ↔ Unit link | simulations |

## Key Columns — `simulations`

| Column | Type | Notes |
|--------|------|-------|
| `id` | serial PK | |
| `tenant_id` | uuid FK | |
| `title` | text | |
| `description` | text | |
| `mode` | text | `demo`, `practice`, `test` |
| `created_by` | integer FK | → `users.id` |

## Simulation Structure

```
simulations
  └── simulation_steps (ordered)
        └── simulation_hotspots
              ├── type: click | type_text | drag
              └── coordinates: x, y, width, height (precision floats)
```

## Attempt Tracking

```
simulation_attempts
  └── simulation_step_results
        ├── correct: boolean
        ├── user_action: jsonb
        └── time_spent_ms: integer
```

## Modes

| Mode | Behavior |
|------|----------|
| `demo` | Auto-play with voiceover, no interaction |
| `practice` | Interactive with hints, unlimited retries |
| `test` | Interactive, scored, limited attempts |

## Unit Integration

- `simulation_unit_links` connects a simulation to a `cms_learning_unit`
- Rendered inline within the unit viewer as a block type
