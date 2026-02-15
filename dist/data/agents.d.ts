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
export declare const agents: Agent[];
export declare function getAgent(id: string): Agent | undefined;
export declare function createSubTask(parentAgent: string, agentId: string, description: string, code?: string): SubTask;
export declare function submitForReview(subtaskId: string, code: string): SubTask | null;
export declare function addReview(subtaskId: string, reviewer: string, comments: ReviewComment[], status: 'approved' | 'changes_requested'): SubTask | null;
export declare function getSubTasks(agentId: string): SubTask[];
export declare function createNestedSubAgent(subtaskId: string, name: string, role: string, description: string): NestedSubAgent | null;
export declare function updateNestedSubAgent(nestedAgentId: string, code?: string, status?: string): NestedSubAgent | null;
//# sourceMappingURL=agents.d.ts.map