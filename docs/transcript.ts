import type { Meta } from "@/lib/types";

const meta: Meta = {
  slug: "transcript",
  title: "Transcript",
  line: "A chat thread where the agent's work is drawn: plans you edit, live swarms, diffs, previews and tests. Drag a step's crew and the swarm it will start reshapes.",
  aka: ["chat", "thread", "messages", "agent log"],
  category: "Agent",
  tier: "free",
  files: [
    "registry/captain/ui/transcript.tsx",
    "registry/captain/ui/transcript-plan.tsx",
    "registry/captain/ui/transcript-blocks.tsx",
    "registry/captain/ui/transcript-core.ts",
    "registry/captain/ui/transcript-types.ts",
    "registry/captain/ui/transcript-marks.ts",
    "registry/captain/ui/transcript-ai-sdk.ts",
    "registry/captain/ui/transcript-fixtures.ts",
  ],
  deps: ["motion"],
  registryDeps: ["thinking"],
  props: [
    { name: "messages", type: "Message[]", note: "The thread, controlled. Give a message a new object only when it changes." },
    { name: "defaultMessages", type: "Message[]", note: "Uncontrolled start; add more with the ref's append and update." },
    { name: "onAction", type: "(e: ActionEvent) => void", note: "Approve, edit, answer, pick, accept, run, ship. Plan edits arrive as they happen." },
    { name: "renderers", type: "{ tool?, diff?, stream? }", note: "Swap the pieces inside blocks, e.g. Pro ToolCall, DiffReview and StreamingText. Defaults are plain and free." },
    { name: "blocks", type: "Record<string, ComponentType<BlockProps>>", note: "Your own block kinds (x-*), or replace a built-in one." },
    { name: "name", type: "string", default: '"Captain"', note: "The agent's name on its turns." },
    { name: "width", type: "number", default: "760", note: "Reading column in px." },
    { name: "theme", type: '"light" | "dark" | "system"', note: "Leave it out to follow the page." },
  ],
  keys: [["PageDown / PageUp", "Next and previous message"], ["1 to 9", "Answer a waiting block"], ["Enter", "Its main action"], ["Arrows on a crew", "Fewer or more agents"], ["Arrows on a grip", "Move a step"]],
  a11y: ["role=feed of articles, virtualised, with a polite log that reads state changes and finished replies, never word by word.", "Every crew is a slider and every grip moves its step from the keyboard.", "The before and after split is a slider with its value in words."],
  usage: `import { CaptainTranscript } from "@/components/ui/transcript"
import { fromUIMessages, toolOutputFor } from "@/components/ui/transcript-ai-sdk"

const { messages, status, addToolOutput } = useChat()

<div style={{ height: 600 }}>
  <CaptainTranscript
    messages={fromUIMessages(messages, { status })}
    onAction={(e) => { const out = toolOutputFor(e, messages); if (out) addToolOutput(out) }}
  />
</div>`,
  ref: { name: "Claude, ChatGPT and Cursor agent transcripts", url: "https://claude.ai" },
  stage: { height: 620 },
};

export default meta;
