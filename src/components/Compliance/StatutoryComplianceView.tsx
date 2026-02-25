import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Plus, Edit2, Trash2, Download, X, Save } from 'lucide-react';
import { PDFGenerator, formatDate } from '../../utils/pdfGenerator';
import { useAuth } from '../../contexts/AuthContext';

type ComplianceRecord = {
  id: string;
  employee_id: string;
  employee_name: string;
  department: string;
  job_title: string;
  competency_name: string;
  training_provider: string;
  certification_date: string;
  expiry_date: string;
  status: 'valid' | 'expiring_soon' | 'expired';
  remarks: string | null;
  certificate_url: string | null;
  created_at: string;
};

export default function StatutoryComplianceView() {
  const [records, setRecords] = useState<ComplianceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const { profile } = useAuth();

  const [formData, setFormData] = useState({
    employee_id: '',
    employee_name: '',
    department: 'license',
    job_title: '',
    competency_name: '',
    training_provider: '',
    certification_date: new Date().toISOString().split('T')[0],
    expiry_date: '',
    remarks: '',
    certificate_url: '',
  });

  useEffect(() => {
    loadRecords();
  }, []);

  const calculateStatus = (expiryDate: string): 'valid' | 'expiring_soon' | 'expired' => {
    const today = new Date();
    const expiry = new Date(expiryDate);
    const daysUntilExpiry = Math.floor((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    if (daysUntilExpiry < 0) return 'expired';
    if (daysUntilExpiry <= 30) return 'expiring_soon';
    return 'valid';
  };

  const loadRecords = async () => {
    try {
      const { data, error } = await supabase
        .from('statutory_compliance')
        .select('*')
        .order('expiry_date', { ascending: true });

      if (error) throw error;

      const formattedRecords: ComplianceRecord[] = (data || []).map((item) => ({
        id: item.id,
        employee_id: item.certificate_number || '',
        employee_name: item.certificate_name,
        department: item.category,
        job_title: item.issuing_authority,
        competency_name: item.certificate_name,
        training_provider: item.issuing_authority,
        certification_date: item.issue_date,
        expiry_date: item.expiry_date,
        status: item.status,
        remarks: item.notes,
        certificate_url: item.certificate_file_url,
        created_at: item.created_at,
      }));

      setRecords(formattedRecords);
    } catch (error) {
      console.error('Error loading records:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const status = calculateStatus(formData.expiry_date);
    const dataToSave = {
      certificate_name: formData.competency_name,
      certificate_number: formData.employee_id,
      issuing_authority: formData.training_provider,
      issue_date: formData.certification_date,
      expiry_date: formData.expiry_date,
      status,
      category: formData.department as any,
      notes: formData.remarks || null,
      certificate_file_url: formData.certificate_url || null,
    };

    try {
      if (editingId) {
        const { error } = await supabase
          .from('statutory_compliance')
          .update(dataToSave)
          .eq('id', editingId);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('statutory_compliance')
          .insert([dataToSave]);

        if (error) throw error;
      }

      resetForm();
      loadRecords();
    } catch (error) {
      console.error('Error saving record:', error);
      alert('Error saving record');
    }
  };

  const handleEdit = (record: ComplianceRecord) => {
    setFormData({
      employee_id: record.employee_id,
      employee_name: record.employee_name,
      department: record.department,
      job_title: record.job_title,
      competency_name: record.competency_name,
      training_provider: record.training_provider,
      certification_date: record.certification_date,
      expiry_date: record.expiry_date,
      remarks: record.remarks || '',
      certificate_url: record.certificate_url || '',
    });
    setEditingId(record.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this record?')) return;

    try {
      const { error } = await supabase
        .from('statutory_compliance')
        .delete()
        .eq('id', id);

      if (error) throw error;
      loadRecords();
    } catch (error) {
      console.error('Error deleting record:', error);
      alert('Error deleting record');
    }
  };

  const resetForm = () => {
    setFormData({
      employee_id: '',
      employee_name: '',
      department: 'license',
      job_title: '',
      competency_name: '',
      training_provider: '',
      certification_date: new Date().toISOString().split('T')[0],
      expiry_date: '',
      remarks: '',
      certificate_url: '',
    });
    setEditingId(null);
    setShowForm(false);
  };

  const exportPDF = () => {
    const pdf = new PDFGenerator({
      companyName: 'Marina Facilities Management LLC',
      moduleName: 'Statutory Compliance Tracker',
      reportTitle: 'Competency & Training Compliance Report',
    });

    let yPos = pdf.addSection('Compliance Records', 50);

    const tableData = records.map((record, index) => ({
      s_no: (index + 1).toString(),
      emp_id: record.employee_id,
      emp_name: record.employee_name,
      department: record.department,
      competency: record.competency_name,
      cert_date: formatDate(record.certification_date),
      exp_date: formatDate(record.expiry_date),
      status: record.status.replace('_', ' ').toUpperCase(),
    }));

    pdf.addTable(
      [
        { header: 'S.No', dataKey: 's_no' },
        { header: 'Emp ID', dataKey: 'emp_id' },
        { header: 'Name', dataKey: 'emp_name' },
        { header: 'Department', dataKey: 'department' },
        { header: 'Competency', dataKey: 'competency' },
        { header: 'Cert Date', dataKey: 'cert_date' },
        { header: 'Exp Date', dataKey: 'exp_date' },
        { header: 'Status', dataKey: 'status' },
      ],
      tableData,
      yPos
    );

    pdf.save('Compliance-Tracker-Report.pdf');
  };

  if (loading) {
    return <div className="flex items-center justify-center h-full">Loading...</div>;
  }

  const validCount = records.filter(r => r.status === 'valid').length;
  const expiringSoonCount = records.filter(r => r.status === 'expiring_soon').length;
  const expiredCount = records.filter(r => r.status === 'expired').length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Statutory Compliance Tracker</h1>
          <p className="text-gray-600 mt-1">Manage employee competency and training compliance</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={exportPDF}
            className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            <Download className="w-4 h-4" />
            Download PDF
          </button>
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" />
            New Record
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="text-3xl font-bold text-gray-900">{records.length}</div>
          <div className="text-sm text-gray-600 mt-1">Total Records</div>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="text-3xl font-bold text-green-600">{validCount}</div>
          <div className="text-sm text-gray-600 mt-1">Valid</div>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="text-3xl font-bold text-yellow-600">{expiringSoonCount}</div>
          <div className="text-sm text-gray-600 mt-1">Expiring Soon</div>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="text-3xl font-bold text-red-600">{expiredCount}</div>
          <div className="text-sm text-gray-600 mt-1">Expired</div>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-xl font-bold">{editingId ? 'Edit Record' : 'New Record'}</h2>
              <button onClick={resetForm} className="text-gray-500 hover:text-gray-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Employee ID *</label>
                  <input
                    type="text"
                    required
                    value={formData.employee_id}
                    onChange={(e) => setFormData({ ...formData, employee_id: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Employee Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.employee_name}
                    onChange={(e) => setFormData({ ...formData, employee_name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Department *</label>
                  <select
                    required
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="license">License</option>
                    <option value="permit">Permit</option>
                    <option value="certificate">Certificate</option>
                    <option value="registration">Registration</option>
                    <option value="insurance">Insurance</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Job Title</label>
                  <input
                    type="text"
                    value={formData.job_title}
                    onChange={(e) => setFormData({ ...formData, job_title: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Competency / Training Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.competency_name}
                    onChange={(e) => setFormData({ ...formData, competency_name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Training Provider *</label>
                  <input
                    type="text"
                    required
                    value={formData.training_provider}
                    onChange={(e) => setFormData({ ...formData, training_provider: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Certification Date *</label>
                  <input
                    type="date"
                    required
                    value={formData.certification_date}
                    onChange={(e) => setFormData({ ...formData, certification_date: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Expiry Date *</label>
                  <input
                    type="date"
                    required
                    value={formData.expiry_date}
                    onChange={(e) => setFormData({ ...formData, expiry_date: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Certificate URL</label>
                <input
                  type="url"
                  value={formData.certificate_url}
                  onChange={(e) => setFormData({ ...formData, certificate_url: e.target.value })}
                  placeholder="https://example.com/certificate.pdf"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Remarks</label>
                <textarea
                  rows={3}
                  value={formData.remarks}
                  onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  <Save className="w-4 h-4" />
                  {editingId ? 'Update' : 'Save'}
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
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">S.No</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Emp ID</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Department</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Competency</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Provider</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Cert Date</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Exp Date</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Validity</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {records.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-gray-500">
                    No records found. Click "New Record" to add your first compliance record.
                  </td>
                </tr>
              ) : (
                records.map((record, index) => (
                  <tr key={record.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm">{index + 1}</td>
                    <td className="px-4 py-3 text-sm font-medium">{record.employee_id}</td>
                    <td className="px-4 py-3 text-sm">{record.employee_name}</td>
                    <td className="px-4 py-3 text-sm capitalize">{record.department}</td>
                    <td className="px-4 py-3 text-sm">{record.competency_name}</td>
                    <td className="px-4 py-3 text-sm">{record.training_provider}</td>
                    <td className="px-4 py-3 text-sm">{formatDate(record.certification_date)}</td>
                    <td className="px-4 py-3 text-sm">{formatDate(record.expiry_date)}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        record.status === 'valid' ? 'bg-green-100 text-green-700' :
                        record.status === 'expiring_soon' ? 'bg-yellow-100 text-yellow-700' :
                        'bg-red-100 text-red-700'
                      }`}>
                        {record.status.replace('_', ' ').toUpperCase()}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleEdit(record)}
                          className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                          title="Edit"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(record.id)}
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
