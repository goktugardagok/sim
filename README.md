# Prompt-to-Simulation + Analysis MVP

Hybrid parser system that converts natural language prompts into a deterministic Scene DSL JSON, compiles the DSL into a Three.js scene, and returns geometric analysis.

## Architecture

- **client/**: Vite + Three.js viewer UI.
- **server/**: Express API with hybrid parsing endpoint (`/api/parse`), OpenAI key stays server-side.
- **shared/**: Scene DSL types, zod validation, compiler, analysis.

Flow:
1. User prompt -> `POST /api/parse`.
2. Server attempts **LLM parser** (OpenAI Responses API Structured Outputs strict schema).
3. If LLM fails/invalid/times out, fallback to **rule-based parser**.
4. Validated Scene DSL -> deterministic compiler applies constraints.
5. Analysis returns distances, distance-to-face, collisions, aisle checks.
6. Client renders 3D scene and JSON/report panels.

## Setup

```bash
npm install
cp .env.example .env
# put OPENAI_API_KEY in .env if using LLM parser
npm run dev
```

- Client: http://localhost:5173
- Server: http://localhost:4000

## Environment variables

- `OPENAI_API_KEY`
- `OPENAI_MODEL` (default `gpt-5.2`)
- `USE_LLM_PARSER` (default true if key exists)
- `LLM_TIMEOUT_MS` (default 15000)
- `LLM_CACHE` (default true)

## API

### POST `/api/parse`
Request:
```json
{ "prompt": "Create a workbench and place a fixture 1 meter away from the long side of the bench." }
```

Response:
```json
{
  "parserMode": "llm",
  "sceneDsl": { "version": "1.0", "units": "m", "objects": [], "constraints": [], "analysisConfig": {"minAisleWidth":0.8} },
  "assumptions": [],
  "warnings": [],
  "unresolvedQuestions": [],
  "analysis": {
    "pairDistances": [],
    "distanceToFace": [],
    "collisions": [],
    "aisleChecks": []
  }
}
```

## MVP object library and defaults

- workbench: `2.0 x 0.9 x 0.85`
- fixture: `0.6 x 0.6 x 1.2`
- wall: `3.0 x 0.1 x 2.5`

All units are meters.

## Included examples

### 1) "Create a workbench and place a fixture 1 meter away from the long side."
- Output includes `workbench` + `fixture`, `distance_to_face(long_side, 1.0)`, `parallel`, and `on_floor` constraints.
- Analysis includes fixture-to-bench face distance, pair distances, collision status.

### 2) "Add a wall behind the bench, 0.2m clearance."
- Output includes `wall` and `workbench` with `distance_to_face(face=back, distance=0.2)`.
- Assumption: behind = bench back face to wall front face.

### 3) "Ensure aisle clearance is at least 0.8m; warn if violated."
- Sets `analysisConfig.minAisleWidth` to 0.8.
- Analysis includes aisle checks; UI warning panel surfaces violations if any.

## Determinism guarantees

- Model never renders or places meshes directly.
- Model output is strict JSON schema + zod validation.
- Compiler and analysis are deterministic pure TypeScript routines.

## Scripts

- `npm run dev` - run server + client
- `npm run build` - build all workspaces
- `npm run typecheck` - typecheck all workspaces
