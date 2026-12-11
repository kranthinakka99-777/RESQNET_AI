export type IncidentPriority = 'Critical' | 'High' | 'Moderate' | 'Low';
export type IncidentStatus = 'Units responding' | 'Assigned' | 'In review' | 'Resolved';

export interface Incident {
  id: string;
  title: string;
  location: string;
  category: string;
  priority: IncidentPriority;
  status: IncidentStatus;
  assignedUnits: string[];
  updated: string;
  description: string;
}

export interface ResourceUnit {
  id: string;
  name: string;
  type: string;
  location: string;
  assignment: string;
  status: 'Responding' | 'Available' | 'Assigned';
  incidentId?: string;
}

export interface RouteRecommendation {
  unit: string;
  destination: string;
  origin: string;
  eta: number | null;
  route: string;
  hazard: string;
  status: 'Recommended' | 'Caution';
}

export interface AgentStatus {
  id: string;
  name: string;
  latestOutput: string;
  state: 'Complete' | 'Review';
}

export interface AnalyticsMeasure {
  name: string;
  current: string;
  previous: string;
  direction: string;
  currentValue: number;
  previousValue: number;
  scale: number;
}

export interface IncidentInput {
  category: string;
  description: string;
  location: string;
  contact?: string;
}

export interface IncidentPatch {
  priority?: IncidentPriority;
  status?: IncidentStatus;
  unitIds?: string[];
}

export interface ResourcePatch {
  status?: ResourceUnit['status'];
  incidentId?: string;
}

export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  role: string;
  initials: string;
}

export interface Credentials {
  email: string;
  password: string;
}

export interface CreateAccountInput extends Credentials {
  name: string;
}

export interface ApiClient {
  getHealth(): Promise<{ status: string; services: string[] }>;
  listIncidents(filters?: { status?: IncidentStatus; priority?: IncidentPriority }): Promise<{ items: Incident[]; total: number }>;
  createIncident(input: IncidentInput): Promise<{ incident: Incident }>;
  updateIncident(incidentId: string, input: IncidentPatch): Promise<{ incident: Incident }>;
  listResources(): Promise<{ items: ResourceUnit[]; total: number }>;
  updateResource(unitId: string, input: ResourcePatch): Promise<{ unit: ResourceUnit }>;
  getRouteRecommendations(incidentId?: string): Promise<{ recommendations: RouteRecommendation[] }>;
  listAgents(): Promise<{ agents: AgentStatus[] }>;
  runAgent(agentId: string, input: { incidentId: string }): Promise<{ assessment: string; confidence: number | null; evidence: string[] }>;
  getAnalyticsSummary(from?: string, to?: string): Promise<{ measures: AnalyticsMeasure[]; period: string }>;
  getCurrentUser(): Promise<CurrentUser | null>;
  login(credentials: Credentials): Promise<CurrentUser>;
  logout(): Promise<void>;
  createAccount(input: CreateAccountInput): Promise<CurrentUser>;
}