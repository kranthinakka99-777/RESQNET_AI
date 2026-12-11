import { Avatar, Button, Divider, Tab, TabList, Toolbar, Tooltip } from '@fluentui/react-components';
import { AlertRegular, DataBarVerticalRegular, GridRegular, HomeRegular, LightbulbRegular, MapRegular, PersonRegular, SignOutRegular, VehicleTruckRegular, WarningRegular } from '@fluentui/react-icons';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './AuthProvider.jsx';
import { ThemeModeControl } from './ThemeModeControl.jsx';

const navItems = [
  { path: '/', label: 'RESQNET Home', icon: HomeRegular },
  { path: '/citizen', label: 'Citizen Portal', icon: PersonRegular },
  { path: '/command', label: 'Command Dashboard', icon: GridRegular },
  { path: '/incidents', label: 'Incident Management', icon: WarningRegular },
  { path: '/intelligence', label: 'AI Intelligence Center', icon: LightbulbRegular },
  { path: '/resources', label: 'Resource Management', icon: VehicleTruckRegular },
  { path: '/routes', label: 'Route Intelligence', icon: MapRegular },
  { path: '/analytics', label: 'Analytics', icon: DataBarVerticalRegular },
];

export function AppShell({ mode, onThemeChange }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const homeMode = location.pathname === '/' || location.pathname === '/citizen';

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return <div className={`app-frame ${homeMode ? 'app-frame--public' : ''}`}>
    <header className="app-header">
      <Link to="/" className="brand-lockup" aria-label="RESQNET AI home">
        <span className="brand-mark">R</span>
        <span className="brand-name">RESQNET <span>AI</span></span>
      </Link>
      <Toolbar className="header-tools" aria-label="Workspace controls">
        <Tooltip content="Open citizen incident report" relationship="label">
          <Button appearance="subtle" icon={<AlertRegular />} onClick={() => navigate('/citizen')} aria-label="Open citizen portal" />
        </Tooltip>
        <ThemeModeControl mode={mode} onChange={onThemeChange} />
        <Divider vertical />
        <Avatar name={user?.name || 'User'} initials={user?.initials || 'U'} size={28} color="brand" />
        <span className="user-name">{user?.name || 'User'}</span>
        <Tooltip content="Sign out of RESQNET" relationship="label">
          <Button appearance="subtle" icon={<SignOutRegular />} onClick={handleLogout} aria-label="Sign out" />
        </Tooltip>
      </Toolbar>
    </header>

    {homeMode ? <nav className="top-navigation" aria-label="Response workspaces">
      <TabList selectedValue={location.pathname}>
        {navItems.map(({ path, label, icon: Icon }) => <Tab key={path} value={path} icon={<Icon />} as="span" onClick={() => navigate(path)}>{label}</Tab>)}
      </TabList>
    </nav> : <div className="workspace-layout">
      <aside className="sidebar">
        <div className="sidebar-label">Response operations</div>
        <nav className="sidebar-nav" aria-label="Primary navigation">
          {navItems.map(({ path, label, icon: Icon }) => <NavLink key={path} to={path} className={({ isActive }) => `sidebar-link${isActive ? ' sidebar-link--active' : ''}`} end={path === '/'}>
            <Icon /> <span>{label}</span>
          </NavLink>)}
        </nav>
      </aside>
      <div className="workspace-content"><Outlet /></div>
    </div>}
    {homeMode && <div className="public-content"><Outlet /></div>}
    <footer className="app-footer"><span>RESQNET AI</span><span>Citizen and operator workspaces</span></footer>
  </div>;
}
