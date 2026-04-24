const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

// ─── CHANGE THESE TO YOUR DETAILS ───────────────────────────────────────────
const USER_ID = "johndoe_17091999";          // fullname_ddmmyyyy
const EMAIL_ID = "john.doe@srmist.edu.in";   // your college email
const COLLEGE_ROLL = "RA2111003010001";       // your roll number
// ─────────────────────────────────────────────────────────────────────────────

// ── 1. Validate a single entry ────────────────────────────────────────────────
function isValidEntry(raw) {
  const s = raw.trim();
  // must be exactly X->Y where X and Y are single uppercase letters
  return /^[A-Z]->[A-Z]$/.test(s);
}

// ── 2. Parse and classify entries ────────────────────────────────────────────
function parseEntries(data) {
  const validEdges = [];       // {parent, child} objects (first occurrences only)
  const invalidEntries = [];
  const duplicateEdges = [];
  const seenEdges = new Set(); // "A->B" keys

  for (const raw of data) {
    const s = typeof raw === "string" ? raw.trim() : String(raw).trim();

    if (!isValidEntry(s)) {
      invalidEntries.push(raw); // push original (trimmed is fine too)
      continue;
    }

    // Valid format
    if (seenEdges.has(s)) {
      // Only add to duplicates ONCE even if appears 3+ times
      if (!duplicateEdges.includes(s)) {
        duplicateEdges.push(s);
      }
    } else {
      seenEdges.add(s);
      const [parent, child] = s.split("->");
      validEdges.push({ parent, child, label: s });
    }
  }

  return { validEdges, invalidEntries, duplicateEdges };
}

// ── 3. Build adjacency list, detect multi-parent (diamond), group nodes ───────
function buildGraph(validEdges) {
  // childParent: child -> first parent (diamond rule)
  const childParent = {};
  const childrenOf = {};   // parent -> [children]
  const allNodes = new Set();
  const usedEdges = [];

  for (const { parent, child } of validEdges) {
    allNodes.add(parent);
    allNodes.add(child);

    if (childParent[child] !== undefined) {
      // Multi-parent: discard this edge silently (not invalid, not duplicate)
      continue;
    }
    childParent[child] = parent;
    if (!childrenOf[parent]) childrenOf[parent] = [];
    childrenOf[parent].push(child);
    usedEdges.push({ parent, child });
  }

  return { childParent, childrenOf, allNodes, usedEdges };
}

// ── 4. Find connected components ──────────────────────────────────────────────
function findComponents(allNodes, childrenOf, childParent) {
  const visited = new Set();
  const components = [];

  // Build undirected adjacency for component grouping
  const adj = {};
  for (const n of allNodes) adj[n] = new Set();
  for (const [parent, children] of Object.entries(childrenOf)) {
    for (const child of children) {
      adj[parent].add(child);
      adj[child].add(parent);
    }
  }

  function bfs(start) {
    const comp = new Set();
    const queue = [start];
    comp.add(start);
    while (queue.length) {
      const cur = queue.shift();
      for (const nb of (adj[cur] || [])) {
        if (!comp.has(nb)) {
          comp.add(nb);
          queue.push(nb);
        }
      }
    }
    return comp;
  }

  for (const node of allNodes) {
    if (!visited.has(node)) {
      const comp = bfs(node);
      for (const n of comp) visited.add(n);
      components.push(comp);
    }
  }

  return components;
}

// ── 5. Detect cycle in a directed graph (DFS) ────────────────────────────────
function hasCycle(nodes, childrenOf) {
  const WHITE = 0, GRAY = 1, BLACK = 2;
  const color = {};
  for (const n of nodes) color[n] = WHITE;

  function dfs(u) {
    color[u] = GRAY;
    for (const v of (childrenOf[u] || [])) {
      if (color[v] === GRAY) return true;
      if (color[v] === WHITE && dfs(v)) return true;
    }
    color[u] = BLACK;
    return false;
  }

  for (const n of nodes) {
    if (color[n] === WHITE && dfs(n)) return true;
  }
  return false;
}

// ── 6. Calculate depth (longest root-to-leaf path in node count) ───────────────
function calcDepth(node, childrenOf, memo = {}) {
  if (memo[node] !== undefined) return memo[node];
  const children = childrenOf[node] || [];
  if (children.length === 0) {
    memo[node] = 1;
    return 1;
  }
  let max = 0;
  for (const child of children) {
    const d = calcDepth(child, childrenOf, memo);
    if (d > max) max = d;
  }
  memo[node] = 1 + max;
  return memo[node];
}

// ── 7. Build nested tree object ───────────────────────────────────────────────
function buildTree(node, childrenOf) {
  const children = childrenOf[node] || [];
  const obj = {};
  for (const child of children) {
    obj[child] = buildTree(child, childrenOf);
  }
  return obj;
}

// ── 8. Main processing function ───────────────────────────────────────────────
function processData(data) {
  const { validEdges, invalidEntries, duplicateEdges } = parseEntries(data);
  const { childParent, childrenOf, allNodes } = buildGraph(validEdges);

  const components = findComponents(allNodes, childrenOf, childParent);
  const hierarchies = [];

  for (const comp of components) {
    const nodes = [...comp];

    // Find roots: nodes that never appear as a child
    const roots = nodes.filter((n) => childParent[n] === undefined);

    const cyclic = hasCycle(nodes, childrenOf);

    if (cyclic) {
      // Pure cycle: use lexicographically smallest node as root
      const root = roots.length > 0
        ? roots.sort()[0]
        : nodes.sort()[0];

      hierarchies.push({
        root,
        tree: {},
        has_cycle: true,
      });
    } else {
      // One or more roots in a non-cyclic component
      // Usually one root, but handle multiple just in case
      const sortedRoots = roots.sort();
      for (const root of sortedRoots) {
        const treeContent = buildTree(root, childrenOf);
        const depth = calcDepth(root, childrenOf);
        hierarchies.push({
          root,
          tree: { [root]: treeContent },
          depth,
        });
      }
    }
  }

  // ── Summary ──
  const nonCyclic = hierarchies.filter((h) => !h.has_cycle);
  const cyclic = hierarchies.filter((h) => h.has_cycle);

  let largestRoot = "";
  if (nonCyclic.length > 0) {
    // Sort by depth desc, then root label asc (tiebreaker)
    const sorted = [...nonCyclic].sort((a, b) => {
      if (b.depth !== a.depth) return b.depth - a.depth;
      return a.root.localeCompare(b.root);
    });
    largestRoot = sorted[0].root;
  }

  const summary = {
    total_trees: nonCyclic.length,
    total_cycles: cyclic.length,
    largest_tree_root: largestRoot,
  };

  return {
    user_id: USER_ID,
    email_id: EMAIL_ID,
    college_roll_number: COLLEGE_ROLL,
    hierarchies,
    invalid_entries: invalidEntries,
    duplicate_edges: duplicateEdges,
    summary,
  };
}

// ── Route ─────────────────────────────────────────────────────────────────────
app.post("/bfhl", (req, res) => {
  try {
    const { data } = req.body;

    if (!Array.isArray(data)) {
      return res.status(400).json({ error: "data must be an array of strings" });
    }

    const result = processData(data);
    return res.status(200).json(result);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

app.get("/", (req, res) => res.send("BFHL API is running. POST to /bfhl"));

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
