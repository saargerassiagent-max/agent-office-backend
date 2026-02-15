import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { agents, Agent, AgentMessage, AgentTask, SubTask, createSubTask, submitForReview, addReview, getSubTasks, createNestedSubAgent, updateNestedSubAgent } from './data/agents';
import { v4 as uuidv4 } from 'uuid';

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

app.use(cors());
app.use(express.json());

// GET /api/agents - List all agents with status
app.get('/api/agents', (req, res) => {
  res.json(agents.map(agent => ({
    id: agent.id,
    name: agent.name,
    role: agent.role,
    emoji: agent.emoji,
    status: agent.status,
    currentTask: agent.currentTask,
    subtasks: agent.subtasks.length
  })));
});

// GET /api/agents/:id - Single agent details
app.get('/api/agents/:id', (req, res) => {
  const agent = agents.find(a => a.id === req.params.id);
  if (!agent) {
    return res.status(404).json({ error: 'Agent not found' });
  }
  res.json(agent);
});

// GET /api/agents/:id/subtasks - Get subtasks for an agent
app.get('/api/agents/:id/subtasks', (req, res) => {
  const subtasks = getSubTasks(req.params.id);
  res.json(subtasks);
});

// POST /api/agents/:id/subtasks - CTO assigns task to agent (Backend, Frontend, DevOps)
app.post('/api/agents/:id/subtasks', (req, res) => {
  const agent = agents.find(a => a.id === req.params.id);
  if (!agent) {
    return res.status(404).json({ error: 'Agent not found' });
  }
  
  const { description, code, parentAgent } = req.body;
  const subtask = createSubTask(
    parentAgent || 'cto',  // CTO assigns by default
    req.params.id,
    description,
    code || ''
  );
  
  // Update agent status
  agent.status = 'busy';
  agent.currentTask = description;
  
  // Broadcast new task
  io.emit('subtask:created', subtask);
  
  res.json(subtask);
});

// PUT /api/subtasks/:id/submit - Sub-agent submits code for review
app.put('/api/subtasks/:id/submit', (req, res) => {
  const { code } = req.body;
  const subtask = submitForReview(req.params.id, code);
  
  if (!subtask) {
    return res.status(404).json({ error: 'Subtask not found' });
  }
  
  io.emit('subtask:review', subtask);
  res.json(subtask);
});

// POST /api/subtasks/:id/review - Parent agent reviews code
app.post('/api/subtasks/:id/review', (req, res) => {
  const { reviewer, comments, status } = req.body;
  const subtask = addReview(req.params.id, reviewer, comments || [], status);
  
  if (!subtask) {
    return res.status(404).json({ error: 'Subtask not found' });
  }
  
  io.emit('subtask:updated', subtask);
  res.json(subtask);
});

// POST /api/subtasks/:id/subagents - Agent spawns a nested sub-agent
app.post('/api/subtasks/:id/subagents', (req, res) => {
  const { name, role, description } = req.body;
  const nested = createNestedSubAgent(req.params.id, name, role, description || '');
  
  if (!nested) {
    return res.status(404).json({ error: 'Subtask not found' });
  }
  
  io.emit('subagent:created', nested);
  res.json(nested);
});

// PUT /api/subagents/:id - Update nested sub-agent
app.put('/api/subagents/:id', (req, res) => {
  const { code, status } = req.body;
  const nested = updateNestedSubAgent(req.params.id, code, status);
  
  if (!nested) {
    return res.status(404).json({ error: 'Sub-agent not found' });
  }
  
  io.emit('subagent:updated', nested);
  res.json(nested);
});

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  // Subscribe to agent updates
  socket.on('agent:subscribe', (agentId: string) => {
    socket.join(`agent:${agentId}`);
    console.log(`Client ${socket.id} subscribed to agent:${agentId}`);
  });

  // Handle agent status update
  socket.on('agent:status', (data: { agentId: string; status: Agent['status']; currentTask: string }) => {
    const agent = agents.find(a => a.id === data.agentId);
    if (agent) {
      agent.status = data.status;
      agent.currentTask = data.currentTask;
      
      // Broadcast to all clients
      io.emit('agent:status', {
        agentId: data.agentId,
        status: data.status,
        currentTask: data.currentTask
      });
    }
  });

  // Handle agent-to-agent messages
  socket.on('agent:message', (data: { from: string; to: string; content: string }) => {
    const fromAgent = agents.find(a => a.id === data.from);
    const toAgent = agents.find(a => a.id === data.to);
    
    if (fromAgent && toAgent) {
      const message: AgentMessage = {
        id: uuidv4(),
        from: data.from,
        to: data.to,
        content: data.content,
        timestamp: Date.now()
      };
      
      fromAgent.messages.push(message);
      toAgent.messages.push(message);
      
      // Emit to sender and receiver
      io.to(`agent:${data.from}`).emit('agent:message', message);
      io.to(`agent:${data.to}`).emit('agent:message', message);
    }
  });

  // Handle task started
  socket.on('agent:task', (data: { agentId: string; task: string; status: 'started' | 'completed' }) => {
    const agent = agents.find(a => a.id === data.agentId);
    if (agent) {
      if (data.status === 'started') {
        agent.currentTask = data.task;
        agent.status = 'busy';
      } else {
        agent.currentTask = '';
        agent.status = 'online';
      }
      
      const taskEvent: AgentTask = {
        id: uuidv4(),
        agentId: data.agentId,
        task: data.task,
        status: data.status,
        timestamp: Date.now()
      };
      
      // Broadcast task event to all clients
      io.emit('agent:task', taskEvent);
    }
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 3001;

httpServer.listen(PORT, () => {
  console.log(`🚀 Agent Office Backend running on port ${PORT}`);
  console.log(`📡 Socket.io ready for real-time connections`);
  console.log(`📋 API Endpoints:`);
  console.log(`   GET  /api/agents`);
  console.log(`   GET  /api/agents/:id`);
  console.log(`   GET  /api/agents/:id/subtasks`);
  console.log(`   POST /api/agents/:id/subtasks   # CTO assigns task`);
  console.log(`   PUT  /api/subtasks/:id/submit  # Submit code for review`);
  console.log(`   POST /api/subtasks/:id/review  # Code review`);
});
