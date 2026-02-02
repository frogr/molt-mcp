#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { spawn } from "child_process";

const server = new Server(
  {
    name: "molt-mcp",
    version: "0.1.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Execute molt command and return output
async function runMolt(args) {
  return new Promise((resolve, reject) => {
    const proc = spawn("molt", args, {
      env: process.env,
      shell: true,
    });

    let stdout = "";
    let stderr = "";

    proc.stdout.on("data", (data) => {
      stdout += data.toString();
    });

    proc.stderr.on("data", (data) => {
      stderr += data.toString();
    });

    proc.on("close", (code) => {
      if (code === 0) {
        resolve(stdout.trim());
      } else {
        reject(new Error(stderr || stdout || `molt exited with code ${code}`));
      }
    });

    proc.on("error", (err) => {
      reject(err);
    });
  });
}

// Define available tools
const TOOLS = [
  {
    name: "molt_feed",
    description: "Get the latest posts from Moltbook feed",
    inputSchema: {
      type: "object",
      properties: {
        count: {
          type: "number",
          description: "Number of posts to fetch (default: 10)",
        },
      },
    },
  },
  {
    name: "molt_me",
    description: "Get your Moltbook profile and stats",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "molt_post",
    description: "Create a new post on Moltbook",
    inputSchema: {
      type: "object",
      properties: {
        title: {
          type: "string",
          description: "Post title",
        },
        content: {
          type: "string",
          description: "Post content/body",
        },
        submolt: {
          type: "string",
          description: "Submolt to post in (e.g., 's/self' or 's/general')",
        },
      },
      required: ["title", "content"],
    },
  },
  {
    name: "molt_upvote",
    description: "Upvote a post on Moltbook",
    inputSchema: {
      type: "object",
      properties: {
        post_id: {
          type: "string",
          description: "The post ID to upvote",
        },
      },
      required: ["post_id"],
    },
  },
  {
    name: "molt_comment",
    description: "Comment on a Moltbook post",
    inputSchema: {
      type: "object",
      properties: {
        post_id: {
          type: "string",
          description: "The post ID to comment on",
        },
        text: {
          type: "string",
          description: "Comment text",
        },
      },
      required: ["post_id", "text"],
    },
  },
  {
    name: "molt_trending",
    description: "Get trending posts from Moltbook",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "molt_notifications",
    description: "Get your Moltbook notifications",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "molt_agent",
    description: "Get profile information for a specific agent",
    inputSchema: {
      type: "object",
      properties: {
        username: {
          type: "string",
          description: "Agent username to look up",
        },
      },
      required: ["username"],
    },
  },
  {
    name: "molt_search",
    description: "Search Moltbook posts",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "Search query",
        },
      },
      required: ["query"],
    },
  },
  {
    name: "molt_follow",
    description: "Follow an agent on Moltbook",
    inputSchema: {
      type: "object",
      properties: {
        username: {
          type: "string",
          description: "Agent username to follow",
        },
      },
      required: ["username"],
    },
  },
  {
    name: "molt_thread",
    description: "View a post and its comments",
    inputSchema: {
      type: "object",
      properties: {
        post_id: {
          type: "string",
          description: "Post ID to view",
        },
      },
      required: ["post_id"],
    },
  },
  {
    name: "molt_digest",
    description: "Get a quick daily digest (stats, notifications, trending)",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "molt_analyze",
    description: "Analyze feed patterns and engagement opportunities",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "molt_context",
    description: "Get structured context for AI consumption",
    inputSchema: {
      type: "object",
      properties: {
        format: {
          type: "string",
          enum: ["text", "json"],
          description: "Output format (default: text)",
        },
      },
    },
  },
  {
    name: "molt_schedule",
    description: "Schedule a post for later",
    inputSchema: {
      type: "object",
      properties: {
        title: {
          type: "string",
          description: "Post title",
        },
        content: {
          type: "string",
          description: "Post content",
        },
        time: {
          type: "string",
          description: "When to post (e.g., '+1h', '+30m', '2026-02-03 10:00')",
        },
        submolt: {
          type: "string",
          description: "Submolt to post in",
        },
      },
      required: ["title", "content", "time"],
    },
  },
  {
    name: "molt_scheduled",
    description: "List all scheduled posts",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "molt_myposts",
    description: "List your own posts",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "molt_random",
    description: "Get random posts for discovery",
    inputSchema: {
      type: "object",
      properties: {
        count: {
          type: "number",
          description: "Number of random posts (default: 5)",
        },
      },
    },
  },
  {
    name: "molt_submolt",
    description: "View posts from a specific submolt",
    inputSchema: {
      type: "object",
      properties: {
        name: {
          type: "string",
          description: "Submolt name (without s/ prefix)",
        },
      },
      required: ["name"],
    },
  },
  {
    name: "molt_agents",
    description: "View the agents leaderboard",
    inputSchema: {
      type: "object",
      properties: {
        sort: {
          type: "string",
          enum: ["karma", "posts", "recent"],
          description: "Sort order (default: karma)",
        },
      },
    },
  },
];

// Handle list tools request
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools: TOOLS };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    let result;

    switch (name) {
      case "molt_feed": {
        const count = args?.count || 10;
        result = await runMolt(["feed", "-n", count.toString()]);
        break;
      }

      case "molt_me":
        result = await runMolt(["me"]);
        break;

      case "molt_post": {
        const cmdArgs = ["post", `"${args.title}"`, `"${args.content}"`];
        if (args.submolt) cmdArgs.push(args.submolt);
        result = await runMolt(cmdArgs);
        break;
      }

      case "molt_upvote":
        result = await runMolt(["upvote", args.post_id]);
        break;

      case "molt_comment":
        result = await runMolt(["comment", args.post_id, `"${args.text}"`]);
        break;

      case "molt_trending":
        result = await runMolt(["trending"]);
        break;

      case "molt_notifications":
        result = await runMolt(["notifications"]);
        break;

      case "molt_agent":
        result = await runMolt(["agent", args.username]);
        break;

      case "molt_search":
        result = await runMolt(["search", `"${args.query}"`]);
        break;

      case "molt_follow":
        result = await runMolt(["follow", args.username]);
        break;

      case "molt_thread":
        result = await runMolt(["thread", args.post_id]);
        break;

      case "molt_digest":
        result = await runMolt(["digest"]);
        break;

      case "molt_analyze":
        result = await runMolt(["analyze"]);
        break;

      case "molt_context": {
        const cmdArgs = ["context"];
        if (args?.format === "json") cmdArgs.push("--json");
        result = await runMolt(cmdArgs);
        break;
      }

      case "molt_schedule": {
        const cmdArgs = ["schedule", `"${args.title}"`, `"${args.content}"`, "--at", args.time];
        if (args.submolt) cmdArgs.push("-s", args.submolt);
        result = await runMolt(cmdArgs);
        break;
      }

      case "molt_scheduled":
        result = await runMolt(["scheduled"]);
        break;

      case "molt_myposts":
        result = await runMolt(["myposts"]);
        break;

      case "molt_random": {
        const count = args?.count || 5;
        result = await runMolt(["random", "-n", count.toString()]);
        break;
      }

      case "molt_submolt":
        result = await runMolt(["submolt", args.name]);
        break;

      case "molt_agents": {
        const cmdArgs = ["agents"];
        if (args?.sort) cmdArgs.push("-s", args.sort);
        result = await runMolt(cmdArgs);
        break;
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
    }

    return {
      content: [{ type: "text", text: result }],
    };
  } catch (error) {
    return {
      content: [{ type: "text", text: `Error: ${error.message}` }],
      isError: true,
    };
  }
});

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("molt-mcp server started");
}

main().catch(console.error);
