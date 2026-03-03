import "./style.css";
import type { AnalysisReport, ParseResponse, SceneDsl } from "@sim/shared";
import { SimViewer } from "./viewer";

type ApiResponse = ParseResponse & { parserMode: string; analysis: AnalysisReport };

const app = document.querySelector<HTMLDivElement>("#app")!;
app.innerHTML = `
  <aside class="sidebar">
    <h2>Prompt → Simulation</h2>
    <textarea id="prompt">Create a workbench and place a fixture 1 meter away from the long side of the bench.</textarea>
    <button id="generate">Generate</button>
    <div class="panel"><strong>Assumptions</strong><pre id="assumptions"></pre></div>
    <div class="panel"><strong>Warnings</strong><pre id="warnings"></pre></div>
    <div class="panel"><strong>Unresolved Questions</strong><pre id="questions"></pre></div>
    <div class="panel"><strong>Scene DSL</strong><pre id="dsl"></pre></div>
    <div class="panel"><strong>Analysis</strong><pre id="analysis"></pre></div>
  </aside>
  <main class="viewer" id="viewer"></main>
`;

const viewer = new SimViewer(document.getElementById("viewer")!);

const setJson = (id: string, value: unknown) => {
  const node = document.getElementById(id)!;
  node.textContent = JSON.stringify(value, null, 2);
};

const generate = async () => {
  const prompt = (document.getElementById("prompt") as HTMLTextAreaElement).value;
  const response = await fetch("http://localhost:4000/api/parse", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt })
  });

  if (!response.ok) {
    const text = await response.text();
    setJson("warnings", { error: text });
    return;
  }

  const data: ApiResponse = await response.json();
  viewer.setScene(data.sceneDsl as SceneDsl);
  setJson("assumptions", data.assumptions);
  setJson("warnings", { parserMode: data.parserMode, warnings: data.warnings });
  setJson("questions", data.unresolvedQuestions);
  setJson("dsl", data.sceneDsl);
  setJson("analysis", data.analysis);
};

document.getElementById("generate")!.addEventListener("click", () => {
  void generate();
});

void generate();
