import { useState, useEffect } from 'react';
import { supabase, Employee } from '../../lib/supabase';
import { Plus, Edit2, Trash2, Download, X, Save, Users } from 'lucide-react';
import { PDFGenerator, formatDate } from '../../utils/pdfGenerator';
import { useAuth } from '../../contexts/AuthContext';

export default function HRManagementView() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const { profile } = useAuth();

  const [formData, setFormData] = useState({
    employee_number: '',
    full_name: '',
    email: '',
    phone: '',
    designation: '',
    department: '',
    site: '',
    employment_type: 'permanent' as 'permanent' | 'contract' | 'temporary' | 'intern',
    date_of_joining: new Date().toISOString().split('T')[0],
    status: 'active' as 'active' | 'inactive' | 'on_leave' | 'terminated',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    blood_group: '' as '' | 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-',
  });

  useEffect(() => {
    loadEmployees();
  }, []);

  const loadEmployees = async () => {
    try {
      const { data, error } = await supabase
        .from('employees')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setEmployees(data || []);
    } catch (error) {
      console.error('Error loading employees:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateEmployeeNumber = () => {
    const year = new Date().getFullYear();
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    return `EMP-${year}-${random}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (editingId) {
        const { error } = await supabase
          .from('employees')
          .update({
            ...formData,
            blood_group: formData.blood_group || null,
            modified_by: profile?.id,
            updated_at: new Date().toISOString(),
          })
          .eq('id', editingId);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('employees')
          .insert([{
            ...formData,
            employee_number: formData.employee_number || generateEmployeeNumber(),
            blood_group: formData.blood_group || null,
            created_by: profile?.id,
          }]);

        if (error) throw error;
      }

      resetForm();
      loadEmployees();
    } catch (error) {
      console.error('Error saving employee:', error);
      alert('Error saving employee');
    }
  };

  const handleEdit = (employee: Employee) => {
    setFormData({
      employee_number: employee.employee_number,
      full_name: employee.full_name,
      email: employee.email || '',
      phone: employee.phone || '',
      designation: employee.designation,
      department: employee.department,
      site: employee.site,
      employment_type: employee.employment_type,
      date_of_joining: employee.date_of_joining,
      status: employee.status,
      emergency_contact_name: employee.emergency_contact_name || '',
      emergency_contact_phone: employee.emergency_contact_phone || '',
      blood_group: employee.blood_group as any || '',
    });
    setEditingId(employee.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this employee?')) return;

    try {
      const { error } = await supabase
        .from('employees')
        .delete()
        .eq('id', id);

      if (error) throw error;
      loadEmployees();
    } catch (error) {
      console.error('Error deleting employee:', error);
      alert('Error deleting employee');
    }
  };

  const resetForm = () => {
    setFormData({
      employee_number: '',
      full_name: '',
      email: '',
      phone: '',
      designation: '',
      department: '',
      site: '',
      employment_type: 'permanent',
      date_of_joining: new Date().toISOString().split('T')[0],
      status: 'active',
      emergency_contact_name: '',
      emergency_contact_phone: '',
      blood_group: '',
    });
    setEditingId(null);
    setShowForm(false);
  };

  const exportWorkforceReport = () => {
    const pdf = new PDFGenerator({
      companyName: 'Marina Facilities Management LLC',
      moduleName: 'HR & Workforce Management',
      reportTitle: 'Workforce Summary Report',
    });

    let yPos = pdf.addSection('Workforce Statistics', 50);

    const activeEmployees = employees.filter(e => e.status === 'active').length;
    const totalEmployees = employees.length;
    const byDepartment: Record<string, number> = {};
    const byEmploymentType: Record<string, number> = {};

    employees.forEach(emp => {
      byDepartment[emp.department] = (byDepartment[emp.department] || 0) + 1;
      byEmploymentType[emp.employment_type] = (byEmploymentType[emp.employment_type] || 0) + 1;
    });

    yPos = pdf.addKeyValuePairs([
      { label: 'Total Employees', value: totalEmployees },
      { label: 'Active Employees', value: activeEmployees },
      { label: 'Report Generated', value: formatDate(new Date().toISOString()) },
    ], yPos);

    yPos = pdf.addSection('Department Distribution', yPos);
    const deptData = Object.entries(byDepartment).map(([dept, count]) => ({
      department: dept,
      count: count.toString(),
    }));
    yPos = pdf.addTable(
      [
        { header: 'Department', dataKey: 'department' },
        { header: 'Employee Count', dataKey: 'count' },
      ],
      deptData,
      yPos
    );

    pdf.save('Workforce-Summary-Report.pdf');
  };

  const exportEmployeePDF = (employee: Employee) => {
    const pdf = new PDFGenerator({
      companyName: 'Marina Facilities Management LLC',
      moduleName: 'HR & Workforce Management',
      reportTitle: 'Employee Record',
      reportSubtitle: employee.employee_number,
    });

    let yPos = pdf.addSection('Employee Details', 50);

    yPos = pdf.addKeyValuePairs([
      { label: 'Employee Number', value: employee.employee_number },
      { label: 'Full Name', value: employee.full_name },
      { label: 'Email', value: employee.email || 'N/A' },
      { label: 'Phone', value: employee.phone || 'N/A' },
      { label: 'Designation', value: employee.designation },
      { label: 'Department', value: employee.department },
      { label: 'Site', value: employee.site },
      { label: 'Employment Type', value: employee.employment_type.toUpperCase() },
      { label: 'Date of Joining', value: formatDate(employee.date_of_joining) },
      { label: 'Status', value: employee.status.toUpperCase() },
      { label: 'Blood Group', value: employee.blood_group || 'N/A' },
    ], yPos);

    yPos = pdf.addSection('Emergency Contact', yPos);
    yPos = pdf.addKeyValuePairs([
      { label: 'Name', value: employee.emergency_contact_name || 'N/A' },
      { label: 'Phone', value: employee.emergency_contact_phone || 'N/A' },
    ], yPos);

    pdf.save(`Employee-${employee.employee_number}.pdf`);
  };

  if (loading) {
    return <div className="flex items-center justify-center h-full">Loading...</div>;
  }

  const activeCount = employees.filter(e => e.status === 'active').length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">HR & Workforce Management</h1>
          <p className="text-gray-600 mt-1">Manage employee records and workforce data</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={exportWorkforceReport}
            className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            <Download className="w-4 h-4" />
            Export Report
          </button>
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" />
            New Employee
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex items-center justify-between">
            <div className="w-12 h-12 rounded-lg bg-blue-500 flex items-center justify-center">
              <Users className="w-6 h-6 text-white" />
            </div>
            <span className="text-3xl font-bold text-gray-900">{employees.length}</span>
          </div>
          <h3 className="mt-4 text-sm font-medium text-gray-600">Total Employees</h3>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex items-center justify-between">
            <div className="w-12 h-12 rounded-lg bg-green-500 flex items-center justify-center">
              <Users className="w-6 h-6 text-white" />
            </div>
            <span className="text-3xl font-bold text-gray-900">{activeCount}</span>
          </div>
          <h3 className="mt-4 text-sm font-medium text-gray-600">Active Employees</h3>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex items-center justify-between">
            <div className="w-12 h-12 rounded-lg bg-orange-500 flex items-center justify-center">
              <Users className="w-6 h-6 text-white" />
            </div>
            <span className="text-3xl font-bold text-gray-900">
              {employees.filter(e => e.employment_type === 'permanent').length}
            </span>
          </div>
          <h3 className="mt-4 text-sm font-medium text-gray-600">Permanent Staff</h3>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex items-center justify-between">
            <div className="w-12 h-12 rounded-lg bg-yellow-500 flex items-center justify-center">
              <Users className="w-6 h-6 text-white" />
            </div>
            <span className="text-3xl font-bold text-gray-900">
              {employees.filter(e => e.employment_type !== 'permanent').length}
            </span>
          </div>
          <h3 className="mt-4 text-sm font-medium text-gray-600">Contract/Temp Staff</h3>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-xl font-bold">
                {editingId ? 'Edit Employee' : 'New Employee'}
              </h2>
              <button onClick={resetForm} className="text-gray-500 hover:text-gray-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Employee Number
                  </label>
                  <input
                    type="text"
                    value={formData.employee_number}
                    onChange={(e) => setFormData({ ...formData, employee_number: e.target.value })}
                    placeholder="Auto-generated if left empty"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.full_name}
                    onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Designation *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.designation}
                    onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Department *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Site *</label>
                  <input
                    type="text"
                    required
                    value={formData.site}
                    onChange={(e) => setFormData({ ...formData, site: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Employment Type *
                  </label>
                  <select
                    required
                    value={formData.employment_type}
                    onChange={(e) => setFormData({ ...formData, employment_type: e.target.value as any })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="permanent">Permanent</option>
                    <option value="contract">Contract</option>
                    <option value="temporary">Temporary</option>
                    <option value="intern">Intern</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Status *</label>
                  <select
                    required
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="on_leave">On Leave</option>
                    <option value="terminated">Terminated</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Date of Joining *
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.date_of_joining}
                    onChange={(e) => setFormData({ ...formData, date_of_joining: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Blood Group</label>
                  <select
                    value={formData.blood_group}
                    onChange={(e) => setFormData({ ...formData, blood_group: e.target.value as any })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select...</option>
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                  </select>
                </div>
              </div>

              <div className="border-t border-gray-200 pt-4">
                <h3 className="text-lg font-semibold mb-3">Emergency Contact</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Contact Name
                    </label>
                    <input
                      type="text"
                      value={formData.emergency_contact_name}
                      onChange={(e) => setFormData({ ...formData, emergency_contact_name: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Contact Phone
                    </label>
                    <input
                      type="text"
                      value={formData.emergency_contact_phone}
                      onChange={(e) => setFormData({ ...formData, emergency_contact_phone: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  <Save className="w-4 h-4" />
                  {editingId ? 'Update' : 'Create'}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Emp No</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Designation</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Department</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Site</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {employees.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-8 text-center text-gray-500">
                    No employees found. Create your first employee record to get started.
                  </td>
                </tr>
              ) : (
                employees.map((employee) => (
                  <tr key={employee.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">
                      {employee.employee_number}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">{employee.full_name}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{employee.designation}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{employee.department}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{employee.site}</td>
                    <td className="px-6 py-4 text-sm text-gray-600 capitalize">
                      {employee.employment_type}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        employee.status === 'active' ? 'bg-green-100 text-green-700' :
                        employee.status === 'on_leave' ? 'bg-yellow-100 text-yellow-700' :
                        employee.status === 'terminated' ? 'bg-red-100 text-red-700' :
                        'bg-gray-100 text-gray-700'
                      }`}>
                        {employee.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => exportEmployeePDF(employee)}
                          className="p-1 text-green-600 hover:bg-green-50 rounded"
                          title="Export PDF"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleEdit(employee)}
                          className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                          title="Edit"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(employee.id)}
                          className="p-1 text-red-600 hover:bg-red-50 rounded"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
