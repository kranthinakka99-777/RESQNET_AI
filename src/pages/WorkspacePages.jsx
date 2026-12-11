import { useState } from 'react';
import { Badge, Button, Card, CardHeader, Field, Input, MessageBar, MessageBarBody, MessageBarTitle, ProgressBar, Select, Tab, TabList, Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow, Textarea, Title1, Title2, Title3, Toolbar, ToolbarButton } from '@fluentui/react-components';
import { AddRegular, AlertRegular, ArrowRightRegular, CheckmarkCircleRegular, ClockRegular, DataBarVerticalRegular, DocumentBulletListRegular, GridRegular, HeartPulseRegular, HomeRegular, MailInboxRegular, LightbulbRegular, MapRegular, NavigationRegular, PersonRegular, SendRegular, ShieldCheckmarkRegular, SparkleRegular, VehicleTruckRegular, WarningRegular } from '@fluentui/react-icons';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/index.js';
import { DataState } from '../components/DataState.jsx';
import { useApiData } from '../components/useApiData.js';

function PageFrame({ title, icon: Icon, hint, children }) {
  return <motion.main className="page-main" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}>
    <div className="page-heading"><div className="page-heading__title"><Icon /><Title1>{title}</Title1></div>{hint && <span className="page-hint">{hint}</span>}</div>
    {children}
  </motion.main>;
}

function SectionHeading({ title, icon: Icon, hint, action }) {
  return <div className="section-heading"><h2><Icon />{title}</h2><div className="section-heading__tools">{hint && <span>{hint}</span>}{action}</div></div>;
}

function StatusBadge({ children }) {
  const normalized = String(children).toLowerCase();
  const color = normalized.includes('critical') || normalized.includes('responding') ? 'danger' : normalized.includes('high') || normalized.includes('caution') || normalized.includes('review') || normalized.includes('assigned') ? 'warning' : normalized.includes('improving') || normalized.includes('available') || normalized.includes('corroborated') || normalized.includes('recommended') ? 'success' : 'informative';
  return <Badge appearance="tint" color={color}>{children}</Badge>;
}

function Metric({ label, value, note, icon: Icon, tone }) {
  return <Card className="metric-card">
    <div className="metric-card__label"><Icon /><span>{label}</span></div>
    <strong className="metric-card__value">{value}</strong>
    <span className={`metric-card__note${tone ? ` metric-card__note--${tone}` : ''}`}>{note}</span>
  </Card>;
}

function ActionRow({ children }) {
  return <Toolbar className="action-row" aria-label="Page actions">{children}</Toolbar>;
}

function RecordsState({ state, onRetry, onEmptyAction, emptyLabel, emptyMessage }) {
  if (state.status === 'data' && state.value?.items?.length === 0) return <DataState state={{ status: 'empty' }} onEmptyAction={onEmptyAction} emptyLabel={emptyLabel} emptyMessage={emptyMessage} />;
  return <DataState state={state} onRetry={onRetry} onEmptyAction={onEmptyAction} emptyLabel={emptyLabel} emptyMessage={emptyMessage} />;
}

export function HomePage() {
  const navigate = useNavigate();
  const incidentState = useApiData('listIncidents');
  const routeState = useApiData('getRouteRecommendations');
  const incidents = incidentState.status === 'data' ? incidentState.value.items : [];
  const routes = routeState.status === 'data' ? routeState.value.recommendations : [];
  const liveValue = (state, value) => state.status === 'data' ? value : '—';
  return <PageFrame title="RESQNET Home" icon={HomeRegular}>
    <Card className="hero-panel">
      <svg className="hero-mesh" aria-hidden="true" viewBox="0 0 800 400" preserveAspectRatio="none"><defs><radialGradient id="mesh-accent" cx="0%" cy="0%" r="80%"><stop offset="0%" stopColor="var(--brand-accent)" stopOpacity="0.55" /><stop offset="100%" stopColor="var(--brand-accent)" stopOpacity="0" /></radialGradient><radialGradient id="mesh-primary" cx="100%" cy="100%" r="80%"><stop offset="0%" stopColor="var(--brand-primary)" stopOpacity="0.55" /><stop offset="100%" stopColor="var(--brand-primary)" stopOpacity="0" /></radialGradient></defs><rect width="800" height="400" fill="url(#mesh-accent)" /><rect width="800" height="400" fill="url(#mesh-primary)" /></svg>
      <span className="hero-eyebrow"><i /> Response workspace</span>
      <Title1>One response workspace. Clear next steps.</Title1>
      <p>Welcome to RESQNET AI. Citizens can share an incident report while dispatch teams coordinate incidents, units, and safe routes from one place.</p>
      <div className="hero-actions"><Button appearance="primary" icon={<AddRegular />} onClick={() => navigate('/citizen')}>Report an emergency</Button><Button appearance="secondary" icon={<GridRegular />} onClick={() => navigate('/command')}>Open command dashboard</Button></div>
    </Card>
    <section>
      <SectionHeading title="Choose a destination" icon={GridRegular} hint="Current service data" />
      <div className="destination-grid">
        <DestinationCard icon={GridRegular} title="Command Dashboard" body="A consolidated view for dispatch decisions and incident priorities." value={`Active incidents: ${liveValue(incidentState, incidents.filter((incident) => incident.status !== 'Resolved').length)}`} route="/command" />
        <DestinationCard icon={PersonRegular} title="Citizen Portal" body="Submit an incident report to response teams." value={`Incidents awaiting review: ${liveValue(incidentState, incidents.filter((incident) => incident.status === 'In review').length)}`} route="/citizen" />
        <DestinationCard icon={MapRegular} title="Route Intelligence" body="Review road conditions and coordinate response routes." value={`Route cautions: ${liveValue(routeState, routes.filter((route) => route.status === 'Caution').length)}`} route="/routes" />
      </div>
    </section>
  </PageFrame>;
}

function DestinationCard({ icon: Icon, title, body, value, route }) {
  return <Card className="destination-card">
    <div className="destination-card__icon"><Icon fontSize={25} /></div>
    <CardHeader header={<Link to={route} className="card-title-link">{title}</Link>} description={body} />
    <div className="destination-card__meta"><AlertRegular />{value}</div>
    <Link className="destination-card__open" to={route} aria-label={`Open ${title}`}><ArrowRightRegular /></Link>
  </Card>;
}

export function CitizenPage() {
  const navigate = useNavigate();
  const [formError, setFormError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  async function submitReport(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const input = { category: String(form.get('category')), location: String(form.get('location')).trim(), description: String(form.get('description')).trim(), contact: String(form.get('contact')).trim() };
    if (!input.category || !input.location || input.description.length < 10) {
      setFormError('Choose a category, add a location, and describe the situation in at least 10 characters.');
      return;
    }
    setFormError('');
    setSuccess('');
    setBusy(true);
    try {
      const { incident } = await api.createIncident(input);
      setSuccess(`Incident ${incident.id} was submitted with status ${incident.status}.`);
      formElement.reset();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'The report could not be sent.');
    } finally {
      setBusy(false);
    }
  }

  return <PageFrame title="Citizen Portal" icon={ShieldCheckmarkRegular}>
    <p className="page-description">Report an incident to RESQNET response teams and follow updates as they become available.</p>
    <section>
      <SectionHeading title="Report an incident" icon={WarningRegular} hint="Share the details responders need" />
      {formError && <MessageBar intent="error"><MessageBarBody><MessageBarTitle>Review the report details</MessageBarTitle>{formError}</MessageBarBody></MessageBar>}
      {success && <MessageBar intent="success"><MessageBarBody><MessageBarTitle>Incident report received</MessageBarTitle>{success}</MessageBarBody></MessageBar>}
      <Card className="form-card">
        <form className="incident-form" onSubmit={submitReport}>
          <Field label="Incident category" required><Select name="category" required defaultValue=""><option value="" disabled>Select a category</option><option>Fire or smoke</option><option>Medical assistance</option><option>Road or access hazard</option><option>Other emergency</option></Select></Field>
          <Field label="Incident location" required hint="Add a nearby landmark or marker when an address is unavailable."><Input name="location" placeholder="Street address, intersection, or landmark" required /></Field>
          <Field label="What is happening?" required><Textarea name="description" placeholder="Describe the situation and any immediate hazards." rows={4} required /></Field>
          <Field label="Contact information" validationState="warning" validationMessage="Optional. Leave blank to submit anonymously."><Input name="contact" placeholder="Phone number or email address" autoComplete="email" /></Field>
          <div className="form-actions"><Button appearance="secondary" type="reset" onClick={() => { setFormError(''); setSuccess(''); }}>Clear form</Button><Button appearance="primary" type="submit" icon={<SendRegular />} disabled={busy}>{busy ? 'Sending report…' : 'Submit incident report'}</Button></div>
        </form>
      </Card>
    </section>
  </PageFrame>;
}

export function CommandPage() {
  const state = useApiData('listIncidents');
  const routeState = useApiData('getRouteRecommendations');
  const incidents = state.status === 'data' ? state.value.items : [];
  const routes = routeState.status === 'data' ? routeState.value.recommendations : [];
  const liveValue = (loaded, value) => loaded ? value : '—';
  return <PageFrame title="Command Dashboard" icon={GridRegular} hint="Operational picture">
    <div className="metric-grid" aria-label="Current operational indicators"><Metric label="Active incidents" value={liveValue(state.status === 'data', incidents.filter((incident) => incident.status !== 'Resolved').length)} note="Current queue" icon={WarningRegular} tone="danger" /><Metric label="Awaiting review" value={liveValue(state.status === 'data', incidents.filter((incident) => incident.status === 'In review').length)} note="Current queue" icon={MailInboxRegular} /><Metric label="Route cautions" value={liveValue(routeState.status === 'data', routes.filter((route) => route.status === 'Caution').length)} note="Current recommendations" icon={MapRegular} tone="warning" /></div>
    <div className="content-split">
      <section><SectionHeading title="Priority incident queue" icon={MailInboxRegular} />
        <RecordsState state={state} onRetry={state.retry} emptyMessage="There are no priority incidents to review." />
        {state.status === 'data' && <DataTable columns={['Incident', 'Priority', 'Units', 'Updated']} rows={incidents.map((incident) => [<strong key="title">{incident.title}</strong>, <StatusBadge key="priority">{incident.priority}</StatusBadge>, incident.assignedUnits.join(', '), incident.updated])} />}
      </section>
      <section><SectionHeading title="Incident coordination" icon={VehicleTruckRegular} /><div className="record-stack">{incidents.map((incident) => <Card className="incident-card" key={incident.id}><div className="incident-card__top"><strong>{incident.title.split(',')[0]}</strong><StatusBadge>{incident.priority}</StatusBadge></div><p>{incident.location} · {incident.assignedUnits.join(', ') || 'Unassigned'}</p><small>Updated {incident.updated}</small></Card>)}</div></section>
    </div>
    <ActionRow><ToolbarButton icon={<VehicleTruckRegular />} onClick={() => window.location.assign('/resources')}>Open resource board</ToolbarButton><ToolbarButton appearance="primary" icon={<MailInboxRegular />} onClick={() => window.location.assign('/incidents')}>Review priority queue</ToolbarButton></ActionRow>
  </PageFrame>;
}

export function IncidentsPage() {
  const state = useApiData('listIncidents');
  const [tab, setTab] = useState('active');
  const filtered = state.status === 'data' ? state.value.items.filter((incident) => tab === 'review' ? incident.status === 'In review' : tab === 'resolved' ? incident.status === 'Resolved' : incident.status !== 'Resolved') : [];
  return <PageFrame title="Incident Management" icon={WarningRegular}>
    <p className="page-description">Triage, assign, and track incoming and active incidents across the response area.</p>
    <section><SectionHeading title="Incident queue" icon={MailInboxRegular} />
      <TabList selectedValue={tab} onTabSelect={(_, data) => setTab(data.value)} aria-label="Incident queues"><Tab value="active">Active {state.status === 'data' && <Badge appearance="tint" color="danger">{state.value.items.filter((incident) => incident.status !== 'Resolved').length}</Badge>}</Tab><Tab value="review">Needs review {state.status === 'data' && <Badge appearance="tint" color="warning">{state.value.items.filter((incident) => incident.status === 'In review').length}</Badge>}</Tab><Tab value="resolved">Resolved</Tab></TabList>
      <RecordsState state={state} onRetry={state.retry} emptyMessage="No incidents match this queue." />
      {state.status === 'data' && <DataTable columns={['Incident ID', 'Location', 'Category', 'Status']} rows={filtered.map((incident) => [<strong key="id">{incident.id}</strong>, incident.location, incident.category, <StatusBadge key="status">{incident.status}</StatusBadge>])} />}
    </section>
    <ActionRow><ToolbarButton icon={<DocumentBulletListRegular />}>Export queue</ToolbarButton><ToolbarButton appearance="primary" icon={<AddRegular />} onClick={() => window.location.assign('/citizen')}>Create incident report</ToolbarButton></ActionRow>
  </PageFrame>;
}

export function IntelligencePage() {
  const agentState = useApiData('listAgents');
  const incidentState = useApiData('listIncidents');
  const [selectedIncidentId, setSelectedIncidentId] = useState('');
  const [agentNotice, setAgentNotice] = useState('');
  const agents = agentState.status === 'data' ? agentState.value.agents : [];
  const incidents = incidentState.status === 'data' ? incidentState.value.items : [];
  const incidentId = selectedIncidentId || incidents[0]?.id || '';

  async function runAgent(agentId, targetIncidentId = incidentId) {
    if (!targetIncidentId) {
      setAgentNotice('Select an incident before running an assessment.');
      return;
    }
    try {
      const result = await api.runAgent(agentId, { incidentId: targetIncidentId });
      setAgentNotice(result.confidence === null ? result.assessment : `${result.assessment} · Confidence ${result.confidence.toFixed(2)}`);
      agentState.retry();
    } catch (error) {
      setAgentNotice(error instanceof Error ? error.message : 'The agent assessment could not be run.');
    }
  }

  return <PageFrame title="AI Intelligence Center" icon={LightbulbRegular}>
    <p className="page-description">Review AI-generated situational briefs and confidence-qualified signals. Signals are operator-reviewable decision support, not unquestioned facts.</p>
    <Card className="hero-panel">
      <span className="hero-eyebrow"><i /> Decision support, not autonomous dispatch</span>
      <Title2>Six agents surface evidence for human review.</Title2>
      <p>Run agent assessments against an incident and review each result before acting on it.</p>
      <div className="hero-actions"><Button appearance="primary" icon={<SparkleRegular />} disabled={!incidentId} onClick={() => agents.filter((agent) => agent.state === 'Review').forEach((agent) => runAgent(agent.id))}>Review flagged assessments</Button><Button appearance="secondary" icon={<MailInboxRegular />} onClick={() => window.location.assign('/incidents')}>Open incident queue</Button></div>
    </Card>
    <div className="content-split">
      <section><SectionHeading title="Agent register" icon={DataBarVerticalRegular} /><Field label="Incident for assessment"><Select value={incidentId} onChange={(event) => setSelectedIncidentId(event.target.value)} disabled={incidentState.status !== 'data' || incidents.length === 0}><option value="">Select an incident</option>{incidents.map((incident) => <option key={incident.id} value={incident.id}>{incident.id} · {incident.title}</option>)}</Select></Field><RecordsState state={agentState} onRetry={agentState.retry} emptyMessage="No agents are available." />{incidentState.status === 'error' && <DataState state={incidentState} onRetry={incidentState.retry} />}{agentNotice && <MessageBar intent="info"><MessageBarBody>{agentNotice}</MessageBarBody></MessageBar>}{agentState.status === 'data' && <DataTable columns={['Agent', 'Latest output', 'State', 'Action']} rows={agents.map((agent) => [<strong key="name">{agent.name}</strong>, agent.latestOutput, <StatusBadge key="state">{agent.state}</StatusBadge>, <Button key="run" size="small" disabled={!incidentId} onClick={() => runAgent(agent.id)}>Run assessment</Button>])} />}</section>
    </div>
    <ActionRow><ToolbarButton icon={<DataBarVerticalRegular />}>Open signal register</ToolbarButton><ToolbarButton appearance="primary" icon={<ShieldCheckmarkRegular />}>Review selected brief</ToolbarButton></ActionRow>
  </PageFrame>;
}

export function ResourcesPage() {
  const state = useApiData('listResources');
  const units = state.status === 'data' ? state.value.items : [];
  const liveValue = (value) => state.status === 'data' ? value : '—';
  return <PageFrame title="Resource Management" icon={VehicleTruckRegular} hint="Field operations">
    <div className="metric-grid"><Metric label="Units assigned" value={liveValue(units.filter((unit) => unit.status !== 'Available').length)} note="Current roster" icon={VehicleTruckRegular} /><Metric label="Available to dispatch" value={liveValue(units.filter((unit) => unit.status === 'Available').length)} note="Current roster" icon={CheckmarkCircleRegular} tone="success" /><Metric label="Responding" value={liveValue(units.filter((unit) => unit.status === 'Responding').length)} note="Current roster" icon={ClockRegular} tone="warning" /></div>
    <section><SectionHeading title="Field unit roster" icon={DocumentBulletListRegular} /><RecordsState state={state} onRetry={state.retry} emptyMessage="No field units are available in this view." />{state.status === 'data' && <DataTable columns={['Unit', 'Type', 'Location', 'Current assignment', 'Field status']} rows={units.map((unit) => [<strong key="unit">{unit.name}</strong>, unit.type, unit.location, unit.assignment, <StatusBadge key="status">{unit.status}</StatusBadge>])} />}</section>
    <ActionRow><ToolbarButton icon={<DocumentBulletListRegular />}>Export roster</ToolbarButton><ToolbarButton appearance="primary" icon={<AddRegular />}>Update unit status</ToolbarButton></ActionRow>
  </PageFrame>;
}

export function RoutesPage() {
  const state = useApiData('getRouteRecommendations');
  const recommendations = state.status === 'data' ? state.value.recommendations : [];
  const liveValue = (value) => state.status === 'data' ? value : '—';
  const knownEtas = recommendations.map((route) => route.eta).filter((eta) => eta !== null);
  const fastestEta = knownEtas.length ? `${Math.min(...knownEtas)} min` : '—';
  return <PageFrame title="Route Intelligence" icon={MapRegular} hint="Current recommendations">
    <div className="metric-grid"><Metric label="Units routed" value={liveValue(recommendations.length)} note="Current recommendations" icon={NavigationRegular} /><Metric label="Fastest response" value={liveValue(fastestEta)} note="Current recommendations" icon={ClockRegular} /><Metric label="Route cautions" value={liveValue(recommendations.filter((route) => route.status === 'Caution').length)} note="Current recommendations" icon={WarningRegular} tone="warning" /></div>
    <div className="content-split">
      <section><SectionHeading title="Dispatch recommendations" icon={NavigationRegular} hint="Manual route review required" /><RecordsState state={state} onRetry={state.retry} emptyMessage="No active incidents have available units to assess." />{state.status === 'data' && <div className="record-stack">{recommendations.map((route) => <Card className="route-card" key={`${route.unit}-${route.destination}`}><div className="route-card__top"><strong>{route.unit}</strong><StatusBadge>{route.status}</StatusBadge></div><p>From {route.origin}. {route.route}</p><div className="route-card__meta"><span>ETA <strong>{route.eta === null ? 'Not available' : `${route.eta} min`}</strong></span><span>{route.destination}</span></div><p>{route.hazard}</p></Card>)}</div>}</section>
      <section><SectionHeading title="Route comparison" icon={MapRegular} hint="ETA · route · hazard" />{state.status === 'data' && <DataTable columns={['Unit / origin', 'ETA', 'Recommended route', 'Hazard']} rows={recommendations.map((route) => [<><strong>{route.unit}</strong><br />{route.destination}</>, `${route.eta} min`, route.route, <StatusBadge key="hazard">{route.hazard}</StatusBadge>])} />}</section>
    </div>
    <ActionRow><ToolbarButton icon={<MapRegular />}>Review route inputs</ToolbarButton><ToolbarButton appearance="primary" icon={<CheckmarkCircleRegular />}>Confirm recommendations</ToolbarButton></ActionRow>
  </PageFrame>;
}

export function AnalyticsPage() {
  const state = useApiData('getAnalyticsSummary');
  const measures = state.status === 'data' ? state.value.measures : [];
  const icons = [ClockRegular, CheckmarkCircleRegular, VehicleTruckRegular];
  return <PageFrame title="Response performance" icon={DataBarVerticalRegular} hint="Current vs previous period">
    <p className="page-description">Inspect dispatch speed, target resolution, and active-unit workload across the response operation.</p>
    <RecordsState state={state} onRetry={state.retry} emptyMessage="Performance measures are not available for this period." />
    {state.status === 'data' && <>
      <div className="metric-grid">{measures.map((measure, index) => <Metric key={measure.name} label={measure.name} value={measure.current} note={`${measure.direction} · previous: ${measure.previous}`} icon={icons[index % icons.length]} tone={measure.direction === 'Higher workload' ? 'warning' : 'success'} />)}</div>
      <section><SectionHeading title="Period trend" icon={DataBarVerticalRegular} hint="Bars use a consistent chart scale per measure" /><div className="trend-grid">{measures.map((measure) => <Card className="trend-card" key={measure.name}><strong>{measure.name}</strong><span>Previous period · {measure.previous}</span><ProgressBar value={measure.previousValue / measure.scale} max={1} /><span>Current period · {measure.current}</span><ProgressBar value={measure.currentValue / measure.scale} max={1} /><p>{measure.direction === 'Higher workload' ? 'More active assignments indicate higher workload.' : 'Current trend is improving.'}</p></Card>)}</div></section>
      <section><SectionHeading title="Measure detail" icon={DocumentBulletListRegular} hint={`${measures.length} tracked measures`} /><DataTable columns={['Measure', 'Current', 'Previous', 'Direction']} rows={measures.map((measure) => [measure.name, measure.current, measure.previous, <StatusBadge key="direction">{measure.direction}</StatusBadge>])} /></section>
    </>}
  </PageFrame>;
}

function DataTable({ columns, rows }) {
  return <Card className="table-card"><div className="table-scroll"><Table aria-label={columns.join(', ')}>
    <TableHeader><TableRow>{columns.map((column) => <TableHeaderCell key={column}>{column}</TableHeaderCell>)}</TableRow></TableHeader>
    <TableBody>{rows.map((row, rowIndex) => <TableRow key={rowIndex}>{row.map((cell, cellIndex) => <TableCell key={cellIndex}>{cell}</TableCell>)}</TableRow>)}</TableBody>
  </Table></div></Card>;
}