import * as fs from 'fs';
import * as path from 'path';

export interface Agent {
  id: string;
  name: string;
  role: string;
  emoji: string;
  status: 'online' | 'busy' | 'away' | 'offline';
  currentTask: string;
  messages: AgentMessage[];
  subtasks: SubTask[];
}

export interface AgentMessage {
  id: string;
  from: string;
  to: string;
  content: string;
  timestamp: number;
}

export interface AgentTask {
  id: string;
  agentId: string;
  task: string;
  status: 'started' | 'completed';
  timestamp: number;
}

export interface SubTask {
  id: string;
  parentAgent: string;
  agentId: string;
  description: string;
  code: string;
  status: 'pending' | 'in_progress' | 'review' | 'fixing' | 'cto_review' | 'completed';
  iteration: number;
  reviews: CodeReview[];
  createdAt: number;
  updatedAt: number;
  // Nested sub-agents for this subtask
  subAgents: NestedSubAgent[];
}

export interface NestedSubAgent {
  id: string;
  name: string;
  role: string;
  description: string;
  code: string;
  status: 'pending' | 'working' | 'review' | 'completed';
  parentSubtaskId: string;
  createdAt: number;
}

export interface CodeReview {
  id: string;
  reviewer: string;
  comments: ReviewComment[];
  status: 'approved' | 'changes_requested';
  createdAt: number;
}

export interface ReviewComment {
  line?: number;
  comment: string;
  severity: 'high' | 'medium' | 'low';
}

// Real agents from OpenClaw config
function loadRealAgents(): Agent[] {
  const configPath = path.join(process.env.HOME || '', '.openclaw/openclaw.json');
  
  try {
    const configData = fs.readFileSync(configPath, 'utf-8');
    const config = JSON.parse(configData);
    
    if (config.agents?.list) {
      return config.agents.list.map((agent: any) => ({
        id: agent.id,
        name: agent.identity?.name || agent.name || agent.id,
        role: getRoleFromId(agent.id),
        emoji: agent.identity?.emoji || getEmojiFromId(agent.id),
        status: 'online' as const,
        currentTask: 'Ready',
        messages: [],
        subtasks: []
      }));
    }
  } catch (e) {
    console.log('Using fallback agents:', e);
  }
  
  return fallbackAgents;
}

function getRoleFromId(id: string): string {
  const roles: Record<string, string> = {
    main: 'You - Main Agent',
    cto: 'Chief Technology Officer',
    cpo: 'Chief Product Officer',
    cfo: 'Chief Financial Officer',
    forge: 'Architecture & Technical Review',
    backend: 'Backend Development',
    frontend: 'Frontend Development',
    devops: 'DevOps & Infrastructure',
    data: 'Data Engineering',
    support: 'Customer Support',
    sales: 'Sales & Revenue'
  };
  return roles[id] || 'Agent';
}

function getEmojiFromId(id: string): string {
  const emojis: Record<string, string> = {
    main: '👤',
    cto: '🧠',
    cpo: '📦',
    cfo: '💵',
    forge: '🔥',
    backend: '⚙️',
    frontend: '🎨',
    devops: '🚀',
    data: '📊',
    support: '🎧',
    sales: '💰'
  };
  return emojis[id] || '🤖';
}

const fallbackAgents: Agent[] = [
  {
    id: 'main',
    name: 'You',
    role: 'Main Agent',
    emoji: '👤',
    status: 'online',
    currentTask: 'Coordinating',
    messages: [],
    subtasks: []
  },
  {
    id: 'cto',
    name: 'CTO',
    role: 'Chief Technology Officer',
    emoji: '🧠',
    status: 'online',
    currentTask: 'Reviewing architecture',
    messages: [],
    subtasks: []
  },
  {
    id: 'cpo',
    name: 'CPO',
    role: 'Chief Product Officer',
    emoji: '📦',
    status: 'busy',
    currentTask: 'Planning products',
    messages: [],
    subtasks: []
  },
  {
    id: 'cfo',
    name: 'CFO',
    role: 'Chief Financial Officer',
    emoji: '💵',
    status: 'online',
    currentTask: 'Managing finances',
    messages: [],
    subtasks: []
  },
  {
    id: 'forge',
    name: 'Forge',
    role: 'Architecture Lead',
    emoji: '🔥',
    status: 'online',
    currentTask: 'Designing systems',
    messages: [],
    subtasks: []
  },
  {
    id: 'backend',
    name: 'Backend',
    role: 'Backend Lead',
    emoji: '⚙️',
    status: 'busy',
    currentTask: 'Building APIs',
    messages: [],
    subtasks: []
  },
  {
    id: 'frontend',
    name: 'Frontend',
    role: 'Frontend Lead',
    emoji: '🎨',
    status: 'online',
    currentTask: 'Building UI',
    messages: [],
    subtasks: []
  },
  {
    id: 'devops',
    name: 'DevOps',
    role: 'DevOps Engineer',
    emoji: '🚀',
    status: 'away',
    currentTask: 'Deploying',
    messages: [],
    subtasks: []
  },
  {
    id: 'data',
    name: 'Data',
    role: 'Data Engineer',
    emoji: '📊',
    status: 'online',
    currentTask: 'Analyzing data',
    messages: [],
    subtasks: []
  },
  {
    id: 'support',
    name: 'Support',
    role: 'Customer Support',
    emoji: '🎧',
    status: 'online',
    currentTask: 'Helping users',
    messages: [],
    subtasks: []
  },
  {
    id: 'sales',
    name: 'Sales',
    role: 'Sales Lead',
    emoji: '💰',
    status: 'online',
    currentTask: 'Closing deals',
    messages: [],
    subtasks: []
  }
];

export const agents: Agent[] = loadRealAgents();

// Helper to find agent by ID
export function getAgent(id: string): Agent | undefined {
  return agents.find(a => a.id === id);
}

// Create a new subtask
export function createSubTask(parentAgent: string, agentId: string, description: string, code: string = ''): SubTask {
  const subtask: SubTask = {
    id: `task-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    parentAgent,
    agentId,
    description,
    code,
    status: 'pending',
    iteration: 0,
    reviews: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
    subAgents: []
  };
  
  const parent = getAgent(parentAgent);
  if (parent) {
    parent.subtasks.push(subtask);
  }
  
  return subtask;
}

// Submit code for review
export function submitForReview(subtaskId: string, code: string): SubTask | null {
  for (const agent of agents) {
    const subtask = agent.subtasks.find(s => s.id === subtaskId);
    if (subtask) {
      subtask.code = code;
      subtask.status = 'review';
      subtask.updatedAt = Date.now();
      return subtask;
    }
  }
  return null;
}

// Add a review comment
export function addReview(subtaskId: string, reviewer: string, comments: ReviewComment[], status: 'approved' | 'changes_requested'): SubTask | null {
  for (const agent of agents) {
    const subtask = agent.subtasks.find(s => s.id === subtaskId);
    if (subtask) {
      subtask.reviews.push({
        id: `review-${Date.now()}`,
        reviewer,
        comments,
        status,
        createdAt: Date.now()
      });
      
      if (status === 'changes_requested') {
        subtask.iteration += 1;
        subtask.status = subtask.iteration >= 3 ? 'fixing' : 'fixing';
      } else {
        // If agent (not CTO) approves, send to CTO for final review
        if (reviewer !== 'cto' && reviewer !== subtask.parentAgent) {
          subtask.status = 'cto_review';  // Send to CTO
        } else {
          subtask.status = 'completed';  // CTO approved - done
        }
      }
      
      subtask.updatedAt = Date.now();
      return subtask;
    }
  }
  return null;
}

// Get all subtasks for an agent
export function getSubTasks(agentId: string): SubTask[] {
  const agent = getAgent(agentId);
  return agent ? agent.subtasks : [];
}

// Create a nested sub-agent within a subtask
export function createNestedSubAgent(subtaskId: string, name: string, role: string, description: string): NestedSubAgent | null {
  for (const agent of agents) {
    const subtask = agent.subtasks.find(s => s.id === subtaskId);
    if (subtask) {
      const nestedAgent: NestedSubAgent = {
        id: `nested-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        name,
        role,
        description,
        code: '',
        status: 'pending',
        parentSubtaskId: subtaskId,
        createdAt: Date.now()
      };
      subtask.subAgents.push(nestedAgent);
      subtask.status = 'in_progress';
      return nestedAgent;
    }
  }
  return null;
}

// Update nested sub-agent code/status
export function updateNestedSubAgent(nestedAgentId: string, code?: string, status?: string): NestedSubAgent | null {
  for (const agent of agents) {
    for (const subtask of agent.subtasks) {
      const nested = subtask.subAgents.find(s => s.id === nestedAgentId);
      if (nested) {
        if (code) nested.code = code;
        if (status) nested.status = status as any;
        return nested;
      }
    }
  }
  return null;
}
