import { sql } from "./index";
import type { MockState } from "@/lib/data/mock-db";

let tableInitialized = false;

export async function ensureWorkspaceTable(): Promise<boolean> {
  if (!sql) return false;
  if (tableInitialized) return true;
  try {
    await sql`
      CREATE TABLE IF NOT EXISTS crm_workspaces (
        workspace_id TEXT PRIMARY KEY,
        state_json JSONB NOT NULL,
        updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
      )
    `;
    tableInitialized = true;
    return true;
  } catch (err) {
    console.warn("Could not ensure crm_workspaces table:", err);
    return false;
  }
}

export async function loadWorkspaceState(workspaceId = "default"): Promise<MockState | null> {
  const ready = await ensureWorkspaceTable();
  if (!ready || !sql) return null;
  try {
    const rows = await sql`
      SELECT state_json FROM crm_workspaces WHERE workspace_id = ${workspaceId} LIMIT 1
    `;
    if (rows && rows.length > 0 && rows[0].state_json) {
      return rows[0].state_json as MockState;
    }
    return null;
  } catch (err) {
    console.warn("Failed to load workspace state from Neon DB:", err);
    return null;
  }
}

export async function saveWorkspaceState(workspaceId = "default", state: MockState): Promise<boolean> {
  const ready = await ensureWorkspaceTable();
  if (!ready || !sql) return false;
  try {
    const jsonPayload = JSON.stringify(state);
    await sql`
      INSERT INTO crm_workspaces (workspace_id, state_json, updated_at)
      VALUES (${workspaceId}, ${jsonPayload}::jsonb, NOW())
      ON CONFLICT (workspace_id)
      DO UPDATE SET state_json = EXCLUDED.state_json, updated_at = NOW()
    `;
    return true;
  } catch (err) {
    console.warn("Failed to save workspace state to Neon DB:", err);
    return false;
  }
}
