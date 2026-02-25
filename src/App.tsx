import { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import LoginForm from './components/Auth/LoginForm';
import Sidebar from './components/Layout/Sidebar';
import Dashboard from './components/Dashboard/Dashboard';
import IncidentsView from './components/Incidents/IncidentsView';
import SiteInspectionsView from './components/Inspections/SiteInspectionsView';
import StatutoryComplianceView from './components/Compliance/StatutoryComplianceView';
import TrainingView from './components/Training/TrainingView';
import CustomerComplaintsView from './components/Complaints/CustomerComplaintsView';
import ActionItemsView from './components/Actions/ActionItemsView';

function AppContent() {
  const [activeView, setActiveView] = useState('dashboard');
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="text-gray-600">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return <LoginForm />;
  }

  const renderView = () => {
    switch (activeView) {
      case 'dashboard':
        return <Dashboard />;
      case 'incidents':
        return <IncidentsView />;
      case 'inspections':
        return <SiteInspectionsView />;
      case 'compliance':
        return <StatutoryComplianceView />;
      case 'training':
        return <TrainingView />;
      case 'complaints':
        return <CustomerComplaintsView />;
      case 'actions':
        return <ActionItemsView />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar activeView={activeView} onViewChange={setActiveView} />
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-7xl mx-auto p-8">
          {renderView()}
        </div>
      </main>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
