"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.agents = void 0;
exports.getAgent = getAgent;
exports.createSubTask = createSubTask;
exports.submitForReview = submitForReview;
exports.addReview = addReview;
exports.getSubTasks = getSubTasks;
exports.createNestedSubAgent = createNestedSubAgent;
exports.updateNestedSubAgent = updateNestedSubAgent;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
// Real agents from OpenClaw config
function loadRealAgents() {
    const configPath = path.join(process.env.HOME || '', '.openclaw/openclaw.json');
    try {
        const configData = fs.readFileSync(configPath, 'utf-8');
        const config = JSON.parse(configData);
        if (config.agents?.list) {
            return config.agents.list.map((agent) => ({
                id: agent.id,
                name: agent.identity?.name || agent.name || agent.id,
                role: getRoleFromId(agent.id),
                emoji: agent.identity?.emoji || getEmojiFromId(agent.id),
                status: 'online',
                currentTask: 'Ready',
                messages: [],
                subtasks: []
            }));
        }
    }
    catch (e) {
        console.log('Using fallback agents:', e);
    }
    return fallbackAgents;
}
function getRoleFromId(id) {
    const roles = {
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
function getEmojiFromId(id) {
    const emojis = {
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
const fallbackAgents = [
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
exports.agents = loadRealAgents();
// Helper to find agent by ID
function getAgent(id) {
    return exports.agents.find(a => a.id === id);
}
// Create a new subtask
function createSubTask(parentAgent, agentId, description, code = '') {
    const subtask = {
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
function submitForReview(subtaskId, code) {
    for (const agent of exports.agents) {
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
function addReview(subtaskId, reviewer, comments, status) {
    for (const agent of exports.agents) {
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
            }
            else {
                // If agent (not CTO) approves, send to CTO for final review
                if (reviewer !== 'cto' && reviewer !== subtask.parentAgent) {
                    subtask.status = 'cto_review'; // Send to CTO
                }
                else {
                    subtask.status = 'completed'; // CTO approved - done
                }
            }
            subtask.updatedAt = Date.now();
            return subtask;
        }
    }
    return null;
}
// Get all subtasks for an agent
function getSubTasks(agentId) {
    const agent = getAgent(agentId);
    return agent ? agent.subtasks : [];
}
// Create a nested sub-agent within a subtask
function createNestedSubAgent(subtaskId, name, role, description) {
    for (const agent of exports.agents) {
        const subtask = agent.subtasks.find(s => s.id === subtaskId);
        if (subtask) {
            const nestedAgent = {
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
function updateNestedSubAgent(nestedAgentId, code, status) {
    for (const agent of exports.agents) {
        for (const subtask of agent.subtasks) {
            const nested = subtask.subAgents.find(s => s.id === nestedAgentId);
            if (nested) {
                if (code)
                    nested.code = code;
                if (status)
                    nested.status = status;
                return nested;
            }
        }
    }
    return null;
}
//# sourceMappingURL=agents.js.map