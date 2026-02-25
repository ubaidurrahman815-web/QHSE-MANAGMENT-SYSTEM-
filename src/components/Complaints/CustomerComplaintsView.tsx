import { useState, useEffect } from 'react';
import { supabase, CustomerComplaint } from '../../lib/supabase';
import { Plus, Edit2, Trash2, Download, X, Save } from 'lucide-react';
import { PDFGenerator, formatDate } from '../../utils/pdfGenerator';
import { useAuth } from '../../contexts/AuthContext';

export default function CustomerComplaintsView() {
  const [complaints, setComplaints] = useState<CustomerComplaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const { profile } = useAuth();

  const [formData, setFormData] = useState({
    complaint_number: '',
    customer_name: '',
    customer_contact: '',
    complaint_date: new Date().toISOString().split('T')[0],
    complaint_category: 'product_quality' as 'product_quality' | 'service' | 'delivery' | 'documentation' | 'other',
    complaint_description: '',
    severity: 'medium' as 'low' | 'medium' | 'high' | 'critical',
    status: 'open' as 'open' | 'investigating' | 'action_taken' | 'closed' | 'verified',
    site: '',
    department: '',
  });

  useEffect(() => {
    loadComplaints();
  }, []);

  const loadComplaints = async () => {
    try {
      const { data, error } = await supabase
        .from('customer_complaints')
        .select('*')
        .order('complaint_date', { ascending: false });

      if (error) throw error;
      setComplaints(data || []);
    } catch (error) {
      console.error('Error loading complaints:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateComplaintNumber = () => {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `CC-${year}${month}-${random}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (editingId) {
        const { error } = await supabase
          .from('customer_complaints')
          .update({
            ...formData,
            modified_by: profile?.id,
            updated_at: new Date().toISOString(),
          })
          .eq('id', editingId);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('customer_complaints')
          .insert([{
            ...formData,
            complaint_number: formData.complaint_number || generateComplaintNumber(),
            received_by: profile?.id || '',
            created_by: profile?.id || '',
          }]);

        if (error) throw error;
      }

      resetForm();
      loadComplaints();
    } catch (error) {
      console.error('Error saving complaint:', error);
      alert('Error saving complaint');
    }
  };

  const handleEdit = (complaint: CustomerComplaint) => {
    setFormData({
      complaint_number: complaint.complaint_number,
      customer_name: complaint.customer_name,
      customer_contact: complaint.customer_contact || '',
      complaint_date: complaint.complaint_date,
      complaint_category: complaint.complaint_category,
      complaint_description: complaint.complaint_description,
      severity: complaint.severity,
      status: complaint.status,
      site: complaint.site || '',
      department: complaint.department || '',
    });
    setEditingId(complaint.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this complaint?')) return;

    try {
      const { error } = await supabase
        .from('customer_complaints')
        .delete()
        .eq('id', id);

      if (error) throw error;
      loadComplaints();
    } catch (error) {
      console.error('Error deleting complaint:', error);
      alert('Error deleting complaint');
    }
  };

  const resetForm = () => {
    setFormData({
      complaint_number: '',
      customer_name: '',
      customer_contact: '',
      complaint_date: new Date().toISOString().split('T')[0],
      complaint_category: 'product_quality',
      complaint_description: '',
      severity: 'medium',
      status: 'open',
      site: '',
      department: '',
    });
    setEditingId(null);
    setShowForm(false);
  };

  const exportPDF = (complaint: CustomerComplaint) => {
    const pdf = new PDFGenerator({
      companyName: 'Marina Facilities Management LLC',
      moduleName: 'Customer Complaints',
      reportTitle: 'Customer Complaint Report',
      reportSubtitle: complaint.complaint_number,
    });

    let yPos = pdf.addSection('Complaint Details', 50);

    yPos = pdf.addKeyValuePairs([
      { label: 'Complaint Number', value: complaint.complaint_number },
      { label: 'Customer Name', value: complaint.customer_name },
      { label: 'Contact', value: complaint.customer_contact || 'N/A' },
      { label: 'Complaint Date', value: formatDate(complaint.complaint_date) },
      { label: 'Category', value: complaint.complaint_category.replace('_', ' ').toUpperCase() },
      { label: 'Severity', value: complaint.severity.toUpperCase() },
      { label: 'Status', value: complaint.status.replace('_', ' ').toUpperCase() },
      { label: 'Site', value: complaint.site || 'N/A' },
      { label: 'Department', value: complaint.department || 'N/A' },
    ], yPos);

    yPos = pdf.addSection('Complaint Description', yPos);
    yPos = pdf.addParagraph(complaint.complaint_description, yPos);

    pdf.save(`Customer-Complaint-${complaint.complaint_number}.pdf`);
  };

  if (loading) {
    return <div className="flex items-center justify-center h-full">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Customer Complaints</h1>
          <p className="text-gray-600 mt-1">Manage customer complaints and corrective actions</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" />
          New Complaint
        </button>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-xl font-bold">
                {editingId ? 'Edit Complaint' : 'New Complaint'}
              </h2>
              <button onClick={resetForm} className="text-gray-500 hover:text-gray-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Complaint Number
                </label>
                <input
                  type="text"
                  value={formData.complaint_number}
                  onChange={(e) => setFormData({ ...formData, complaint_number: e.target.value })}
                  placeholder="Auto-generated if left empty"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Customer Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.customer_name}
                    onChange={(e) => setFormData({ ...formData, customer_name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Customer Contact
                  </label>
                  <input
                    type="text"
                    value={formData.customer_contact}
                    onChange={(e) => setFormData({ ...formData, customer_contact: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Complaint Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.complaint_date}
                    onChange={(e) => setFormData({ ...formData, complaint_date: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Category *</label>
                  <select
                    required
                    value={formData.complaint_category}
                    onChange={(e) => setFormData({ ...formData, complaint_category: e.target.value as any })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="product_quality">Product Quality</option>
                    <option value="service">Service</option>
                    <option value="delivery">Delivery</option>
                    <option value="documentation">Documentation</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Complaint Description *
                </label>
                <textarea
                  required
                  rows={4}
                  value={formData.complaint_description}
                  onChange={(e) => setFormData({ ...formData, complaint_description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Severity *</label>
                  <select
                    required
                    value={formData.severity}
                    onChange={(e) => setFormData({ ...formData, severity: e.target.value as any })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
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
                    <option value="open">Open</option>
                    <option value="investigating">Investigating</option>
                    <option value="action_taken">Action Taken</option>
                    <option value="closed">Closed</option>
                    <option value="verified">Verified</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Site</label>
                  <input
                    type="text"
                    value={formData.site}
                    onChange={(e) => setFormData({ ...formData, site: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
                  <input
                    type="text"
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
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
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Number</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Customer</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Category</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Severity</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {complaints.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                    No complaints found. Create your first complaint record to get started.
                  </td>
                </tr>
              ) : (
                complaints.map((complaint) => (
                  <tr key={complaint.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">
                      {complaint.complaint_number}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {complaint.customer_name}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600 capitalize">
                      {complaint.complaint_category.replace('_', ' ')}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {formatDate(complaint.complaint_date)}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        complaint.severity === 'critical' ? 'bg-red-100 text-red-700' :
                        complaint.severity === 'high' ? 'bg-orange-100 text-orange-700' :
                        complaint.severity === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                        'bg-blue-100 text-blue-700'
                      }`}>
                        {complaint.severity}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        complaint.status === 'closed' || complaint.status === 'verified' ? 'bg-green-100 text-green-700' :
                        complaint.status === 'action_taken' ? 'bg-blue-100 text-blue-700' :
                        complaint.status === 'investigating' ? 'bg-yellow-100 text-yellow-700' :
                        'bg-orange-100 text-orange-700'
                      }`}>
                        {complaint.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => exportPDF(complaint)}
                          className="p-1 text-green-600 hover:bg-green-50 rounded"
                          title="Export PDF"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleEdit(complaint)}
                          className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                          title="Edit"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(complaint.id)}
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
