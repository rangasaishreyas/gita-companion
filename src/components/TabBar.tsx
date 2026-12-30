import { NavLink } from 'react-router-dom';
import { Icon } from './Icon';

const tabs = [
  { to: '/', icon: 'home', label: 'Today', end: true },
  { to: '/read', icon: 'book', label: 'Read' },
  { to: '/explore', icon: 'compass', label: 'Explore' },
  { to: '/journal', icon: 'journal', label: 'Journal' },
  { to: '/library', icon: 'library', label: 'Library' },
];

export function TabBar() {
  return (
    <div className="tabbar">
      <nav>
        {tabs.map((t) => (
          <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => (isActive ? 'active' : '')}>
            <span className="tab-pill"><Icon name={t.icon} /></span>
            <span>{t.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
