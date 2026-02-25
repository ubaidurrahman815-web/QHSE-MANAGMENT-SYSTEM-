import { LayoutDashboard, AlertTriangle, FileWarning, ClipboardCheck, GraduationCap, FileText, CheckSquare, Shield, LogOut, Search, MessageSquare, Users } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

type NavItem = {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  id: string;
};

const navItems: NavItem[] = [
  { icon: LayoutDashboard, label: 'Dashboard', id: 'dashboard' },
  { icon: AlertTriangle, label: 'Incidents', id: 'incidents' },
  { icon: Search, label: 'Site Inspections', id: 'inspections' },
  { icon: Shield, label: 'Statutory Compliance', id: 'compliance' },
  { icon: GraduationCap, label: 'Training', id: 'training' },
  { icon: MessageSquare, label: 'Customer Complaints', id: 'complaints' },
  { icon: CheckSquare, label: 'Action Items', id: 'actions' },
];

type SidebarProps = {
  activeView: string;
  onViewChange: (view: string) => void;
};

export default function Sidebar({ activeView, onViewChange }: SidebarProps) {
  const { profile, signOut } = useAuth();

  return (
    <div className="h-screen w-64 bg-slate-900 text-white flex flex-col">
      <div className="p-6 border-b border-slate-800">
        <div className="flex flex-col items-center space-y-2">
          <img
            src="/picture1.jpg"
            alt="Marina Facilities Management"
            className="h-16"
          />
          <div className="text-center">
            <h1 className="font-bold text-sm">Marina Facilities Managment LLC</h1>
            <p className="text-xs text-slate-400">QHSE Management System</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 py-6">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => onViewChange(item.id)}
              className={`w-full flex items-center space-x-3 px-6 py-3 transition-colors ${
                activeView === item.id
                  ? 'bg-marina-600 text-white border-r-4 border-marina-400'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="font-medium">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="border-t border-slate-800 p-6 space-y-4">
        <div className="text-sm">
          <p className="text-slate-400">Logged in as</p>
          <p className="font-medium truncate">{profile?.full_name}</p>
          <p className="text-xs text-slate-400 capitalize">{profile?.role}</p>
        </div>
        <button
          onClick={() => signOut()}
          className="w-full flex items-center space-x-3 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );
}
