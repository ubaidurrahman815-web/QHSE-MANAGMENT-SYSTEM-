import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import {
  AlertTriangle,
  CheckCircle,
  Clock,
  TrendingUp,
  AlertCircle,
  FileText,
  Users,
  ClipboardCheck,
  Filter,
  Download,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { PDFGenerator } from '../../utils/pdfGenerator';

type Stats = {
  openIncidents: number;
  criticalIncidents: number;
  pendingActions: number;
  overdueActions: number;
  upcomingAudits: number;
  expiringCompliance: number;
  expiringTraining: number;
  openInspections: number;
  openComplaints: number;
  activeEmployees: number;
};

type Filters = {
  startDate: string;
  endDate: string;
  site: string;
  department: string;
  category: string;
};

type IncidentByType = {
  type: string;
  count: number;
};

type ComplianceStatus = {
  status: string;
  count: number;
};

type MonthlyTrend = {
  month: string;
  incidents: number;
  compliance: number;
  training: number;
};

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export default function Dashboard() {
  const [stats, setStats] = useState<Stats>({
    openIncidents: 0,
    criticalIncidents: 0,
    pendingActions: 0,
    overdueActions: 0,
    upcomingAudits: 0,
    expiringCompliance: 0,
    expiringTraining: 0,
    openInspections: 0,
    openComplaints: 0,
    activeEmployees: 0,
  });

  const [filters, setFilters] = useState<Filters>({
    startDate: new Date(new Date().setMonth(new Date().getMonth() - 6)).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    site: 'all',
    department: 'all',
    category: 'all',
  });

  const [showFilters, setShowFilters] = useState(false);
  const [loading, setLoading] = useState(true);
  const [incidentsByType, setIncidentsByType] = useState<IncidentByType[]>([]);
  const [complianceStatus, setComplianceStatus] = useState<ComplianceStatus[]>([]);
  const [monthlyTrends, setMonthlyTrends] = useState<MonthlyTrend[]>([]);
  const [sites, setSites] = useState<string[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);

  useEffect(() => {
    loadDashboardData();
    loadFilterOptions();
  }, [filters]);

  const loadFilterOptions = async () => {
    try {
      const [sitesRes, deptsRes] = await Promise.all([
        supabase.from('site_inspections').select('site').limit(100),
        supabase.from('profiles').select('department').limit(100),
      ]);

      if (sitesRes.data) {
        const uniqueSites = [...new Set(sitesRes.data.map(s => s.site).filter(Boolean))];
        setSites(uniqueSites);
      }

      if (deptsRes.data) {
        const uniqueDepts = [...new Set(deptsRes.data.map(d => d.department).filter(Boolean))];
        setDepartments(uniqueDepts);
      }
    } catch (error) {
      console.error('Error loading filter options:', error);
    }
  };

  const loadDashboardData = async () => {
    try {
      setLoading(true);

      const [
        incidentsRes,
        actionsRes,
        auditsRes,
        complianceRes,
        trainingRes,
        inspectionsRes,
        complaintsRes,
        employeesRes,
      ] = await Promise.all([
        supabase.from('incidents').select('*'),
        supabase.from('action_items').select('*'),
        supabase.from('audits').select('*'),
        supabase.from('statutory_compliance').select('*'),
        supabase.from('training_records').select('*'),
        supabase.from('site_inspections').select('*'),
        supabase.from('customer_complaints').select('*'),
        supabase.from('employees').select('*'),
      ]);

      if (incidentsRes.data) {
        const filteredIncidents = filterByDateAndContext(incidentsRes.data, 'date_occurred');
        const openIncidents = filteredIncidents.filter(
          (i) => i.status === 'open' || i.status === 'investigating'
        );
        const criticalIncidents = filteredIncidents.filter(
          (i) => i.severity === 'critical' && i.status !== 'closed'
        );

        setStats((prev) => ({
          ...prev,
          openIncidents: openIncidents.length,
          criticalIncidents: criticalIncidents.length,
        }));

        const typeCount: Record<string, number> = {};
        filteredIncidents.forEach((i) => {
          typeCount[i.incident_type] = (typeCount[i.incident_type] || 0) + 1;
        });

        setIncidentsByType(
          Object.entries(typeCount).map(([type, count]) => ({
            type: type.replace(/_/g, ' ').toUpperCase(),
            count,
          }))
        );
      }

      if (actionsRes.data) {
        const pending = actionsRes.data.filter((a) => a.status === 'open' || a.status === 'in_progress');
        const overdue = actionsRes.data.filter(
          (a) => a.status !== 'completed' && new Date(a.due_date) < new Date()
        );

        setStats((prev) => ({
          ...prev,
          pendingActions: pending.length,
          overdueActions: overdue.length,
        }));
      }

      if (auditsRes.data) {
        const upcoming = auditsRes.data.filter((a) => a.status === 'scheduled');
        setStats((prev) => ({
          ...prev,
          upcomingAudits: upcoming.length,
        }));
      }

      if (complianceRes.data) {
        const expiringSoon = complianceRes.data.filter(
          (c) => c.status === 'expiring_soon' || c.status === 'expired'
        );
        setStats((prev) => ({
          ...prev,
          expiringCompliance: expiringSoon.length,
        }));

        const statusCount: Record<string, number> = {};
        complianceRes.data.forEach((c) => {
          statusCount[c.status] = (statusCount[c.status] || 0) + 1;
        });

        setComplianceStatus(
          Object.entries(statusCount).map(([status, count]) => ({
            status: status.replace(/_/g, ' ').toUpperCase(),
            count,
          }))
        );
      }

      if (trainingRes.data) {
        const expiring = trainingRes.data.filter(
          (t) => t.status === 'expiring_soon' || t.status === 'expired'
        );
        setStats((prev) => ({
          ...prev,
          expiringTraining: expiring.length,
        }));
      }

      if (inspectionsRes.data) {
        const open = inspectionsRes.data.filter(
          (i) => i.status === 'scheduled' || i.status === 'in_progress'
        );
        setStats((prev) => ({
          ...prev,
          openInspections: open.length,
        }));
      }

      if (complaintsRes.data) {
        const open = complaintsRes.data.filter(
          (c) => c.status === 'open' || c.status === 'investigating'
        );
        setStats((prev) => ({
          ...prev,
          openComplaints: open.length,
        }));
      }

      if (employeesRes.data) {
        const active = employeesRes.data.filter((e) => e.status === 'active');
        setStats((prev) => ({
          ...prev,
          activeEmployees: active.length,
        }));
      }

      generateMonthlyTrends(incidentsRes.data || [], complianceRes.data || [], trainingRes.data || []);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterByDateAndContext = (data: any[], dateField: string) => {
    return data.filter((item) => {
      const itemDate = new Date(item[dateField]);
      const startDate = new Date(filters.startDate);
      const endDate = new Date(filters.endDate);

      const dateMatch = itemDate >= startDate && itemDate <= endDate;
      const siteMatch = filters.site === 'all' || item.site === filters.site;
      const deptMatch = filters.department === 'all' || item.department === filters.department;

      return dateMatch && siteMatch && deptMatch;
    });
  };

  const generateMonthlyTrends = (incidents: any[], compliance: any[], training: any[]) => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentMonth = new Date().getMonth();
    const trends: MonthlyTrend[] = [];

    for (let i = 5; i >= 0; i--) {
      const monthIndex = (currentMonth - i + 12) % 12;
      const monthName = months[monthIndex];

      const incidentCount = incidents.filter((inc) => {
        const incDate = new Date(inc.date_occurred);
        return incDate.getMonth() === monthIndex;
      }).length;

      const complianceCount = compliance.filter((comp) => {
        const compDate = new Date(comp.created_at);
        return compDate.getMonth() === monthIndex && comp.status === 'valid';
      }).length;

      const trainingCount = training.filter((tr) => {
        const trDate = new Date(tr.completed_date);
        return trDate.getMonth() === monthIndex;
      }).length;

      trends.push({
        month: monthName,
        incidents: incidentCount,
        compliance: complianceCount,
        training: trainingCount,
      });
    }

    setMonthlyTrends(trends);
  };

  const exportDashboardPDF = () => {
    const pdf = new PDFGenerator({
      companyName: 'Marina Facilities Management LLC',
      moduleName: 'QHSE Management System',
      reportTitle: 'Management Dashboard Summary',
      reportSubtitle: `Period: ${filters.startDate} to ${filters.endDate}`,
    });

    let yPos = pdf.addSection('Key Performance Indicators', 50);

    pdf.addKeyValuePairs(
      [
        { label: 'Open Incidents', value: stats.openIncidents },
        { label: 'Critical Incidents', value: stats.criticalIncidents },
        { label: 'Pending Actions', value: stats.pendingActions },
        { label: 'Overdue Actions', value: stats.overdueActions },
        { label: 'Upcoming Audits', value: stats.upcomingAudits },
        { label: 'Expiring Compliance Items', value: stats.expiringCompliance },
        { label: 'Expiring Training', value: stats.expiringTraining },
        { label: 'Open Inspections', value: stats.openInspections },
        { label: 'Open Complaints', value: stats.openComplaints },
        { label: 'Active Employees', value: stats.activeEmployees },
      ],
      yPos
    );

    pdf.save('QHSE-Dashboard-Report.pdf');
  };

  const StatCard = ({
    icon: Icon,
    title,
    value,
    color,
    description,
  }: {
    icon: React.ComponentType<{ className?: string }>;
    title: string;
    value: number;
    color: string;
    description: string;
  }) => (
    <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between">
        <div className={`w-12 h-12 rounded-lg ${color} flex items-center justify-center`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
        <span className="text-3xl font-bold text-gray-900">{value}</span>
      </div>
      <h3 className="mt-4 text-sm font-medium text-gray-600">{title}</h3>
      <p className="text-xs text-gray-500 mt-1">{description}</p>
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-gray-500">Loading dashboard...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">QHSE Management System</h1>
          <p className="text-gray-600 mt-1">Comprehensive overview of your integrated management system</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <Filter className="w-4 h-4" />
            Filters
          </button>
          <button
            onClick={exportDashboardPDF}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Download className="w-4 h-4" />
            Export PDF
          </button>
        </div>
      </div>

      {showFilters && (
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <h3 className="text-lg font-semibold mb-4">Filter Dashboard Data</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
              <input
                type="date"
                value={filters.startDate}
                onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
              <input
                type="date"
                value={filters.endDate}
                onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Site</label>
              <select
                value={filters.site}
                onChange={(e) => setFilters({ ...filters, site: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Sites</option>
                {sites.map((site) => (
                  <option key={site} value={site}>
                    {site}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
              <select
                value={filters.department}
                onChange={(e) => setFilters({ ...filters, department: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Departments</option>
                {departments.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
              <select
                value={filters.category}
                onChange={(e) => setFilters({ ...filters, category: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Categories</option>
                <option value="safety">Safety</option>
                <option value="quality">Quality</option>
                <option value="environmental">Environmental</option>
                <option value="health">Health</option>
              </select>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          icon={AlertTriangle}
          title="Open Incidents"
          value={stats.openIncidents}
          color="bg-orange-500"
          description="Under investigation"
        />
        <StatCard
          icon={AlertCircle}
          title="Critical Incidents"
          value={stats.criticalIncidents}
          color="bg-red-500"
          description="Immediate attention"
        />
        <StatCard
          icon={CheckCircle}
          title="Pending Actions"
          value={stats.pendingActions}
          color="bg-blue-500"
          description="In progress"
        />
        <StatCard
          icon={Clock}
          title="Overdue Actions"
          value={stats.overdueActions}
          color="bg-red-600"
          description="Past due date"
        />
        <StatCard
          icon={TrendingUp}
          title="Upcoming Audits"
          value={stats.upcomingAudits}
          color="bg-green-500"
          description="Scheduled"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          icon={FileText}
          title="Expiring Compliance"
          value={stats.expiringCompliance}
          color="bg-yellow-500"
          description="Needs renewal"
        />
        <StatCard
          icon={AlertTriangle}
          title="Expiring Training"
          value={stats.expiringTraining}
          color="bg-yellow-600"
          description="Certificates expiring"
        />
        <StatCard
          icon={ClipboardCheck}
          title="Open Inspections"
          value={stats.openInspections}
          color="bg-blue-600"
          description="Pending completion"
        />
        <StatCard
          icon={AlertCircle}
          title="Open Complaints"
          value={stats.openComplaints}
          color="bg-orange-600"
          description="Under review"
        />
        <StatCard
          icon={Users}
          title="Active Employees"
          value={stats.activeEmployees}
          color="bg-green-600"
          description="Current workforce"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Incidents by Type</h2>
          {incidentsByType.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={incidentsByType}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="type" angle={-45} textAnchor="end" height={100} fontSize={10} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-64 flex items-center justify-center text-gray-500">No incident data available</div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Compliance Status</h2>
          {complianceStatus.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={complianceStatus}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  label
                >
                  {complianceStatus.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-64 flex items-center justify-center text-gray-500">No compliance data available</div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
        <h2 className="text-xl font-bold text-gray-900 mb-4">6-Month Trends</h2>
        {monthlyTrends.length > 0 ? (
          <ResponsiveContainer width="100%" height={350}>
            <LineChart data={monthlyTrends}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="incidents" stroke="#ef4444" name="Incidents" strokeWidth={2} />
              <Line type="monotone" dataKey="compliance" stroke="#10b981" name="Compliance" strokeWidth={2} />
              <Line type="monotone" dataKey="training" stroke="#3b82f6" name="Training" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-64 flex items-center justify-center text-gray-500">No trend data available</div>
        )}
      </div>
    </div>
  );
}
