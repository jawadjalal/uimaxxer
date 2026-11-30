import type { Meta } from "@/lib/types";

// A Captain family piece, now built here on the Captain theme. Back-port target: github.com/jawadjalal/sidebar.
const meta: Meta = {
  slug: "captain-sidebar",
  title: "Captain sidebar",
  line: "A sidebar for one Captain that runs swarms. The questions that need you sit on top as a deck; answer one in place and your answer flies into its mission.",
  aka: ["agent sidebar", "swarm", "missions", "approvals", "queue"],
  category: "Agent",
  tier: "free",
  files: [
    "registry/captain/ui/captain-sidebar.tsx",
    "registry/captain/ui/captain-sidebar-core.ts",
    "registry/captain/ui/captain-sidebar-marks.tsx",
  ],
  deps: ["motion"],
  props: [
    { name: "captain", type: "{ state, line?, since?, name? }", note: "The Captain's state and the one line it is saying." },
    { name: "missions", type: "Mission[]", note: "Swarms with their agents. Each mission's agents show as a tray of cells." },
    { name: "queue", type: "QueueItem[]", note: "Questions, approvals and conflicts waiting on you, dealt as a deck." },
    { name: "onResolve", type: "(item, answer) => void", note: "Runs once the answer has landed in its mission, 260 ms after the tap." },
    { name: "history", type: "HistoryItem[]", note: "Finished missions, folded by default." },
    { name: "budget", type: "{ spent, cap }", note: "Spend against the cap, with a menu to change the cap." },
    { name: "autonomy", type: '"ask" | "risk" | "full"', note: "How much the Captain may do without you." },
    { name: "selected", type: "string", note: "'captain', a mission id or a history id; that row is raised." },
    { name: "layout", type: '"auto" | "panel" | "rail" | "sheet"', default: '"auto"', note: "A panel, the 56 px rail, or a bottom sheet on phones." },
    { name: "onMissionAction", type: "(id, action) => void", note: "Pause, resume, stop or add agents." },
  ],
  keys: [["⌘J", "Open the Captain"], ["⌘K", "Search"], ["⌘\\", "Collapse"], ["↑ ↓", "Move between rows"], ["← →", "Fold a mission"]],
  a11y: [
    "A nav landmark with labelled sections; every row is a real button.",
    "Arrow keys move through rows, Left and Right fold missions, and the deck's next card is a button.",
    "A polite live region says what changed: new questions, finished missions, the Captain's state.",
    "Swarms over 30 agents render only the rows in view.",
  ],
  usage: `import { CaptainSidebar } from "@/components/ui/captain-sidebar"

<CaptainSidebar
  captain={captain}
  missions={missions}
  queue={queue}
  budget={{ spent: 8.4, cap: 50 }}
  onResolve={(item, answer) => captain.answer(item.id, answer)}
/>`,
  ref: { name: "Linear sidebar", url: "https://linear.app" },
  stage: { height: 520 },
};

export default meta;
