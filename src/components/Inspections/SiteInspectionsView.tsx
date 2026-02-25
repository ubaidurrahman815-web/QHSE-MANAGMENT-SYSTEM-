import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Plus, Edit2, Trash2, Download, X, Save, Image as ImageIcon } from 'lucide-react';
import { PDFGenerator, formatDate } from '../../utils/pdfGenerator';
import { useAuth } from '../../contexts/AuthContext';

type InspectionEntry = {
  id: string;
  s_no: number;
  photo_url: string | null;
  project: string;
  description: string;
  location: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  ncr: 'yes' | 'no';
  closeout_date: string | null;
  status: 'open' | 'in_progress' | 'completed' | 'closed';
  site_actions: string | null;
  responsibility: string | null;
  qc_remarks: string | null;
  site_remarks: string | null;
  inspection_id: string;
  created_at: string;
};

type Inspection = {
  id: string;
  inspection_title: string;
  inspection_date: string;
  site: string;
  created_by: string;
  created_at: string;
};

export default function SiteInspectionsView() {
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [selectedInspection, setSelectedInspection] = useState<Inspection | null>(null);
  const [entries, setEntries] = useState<InspectionEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [showInspectionForm, setShowInspectionForm] = useState(false);
  const [showEntryForm, setShowEntryForm] = useState(false);
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const { profile } = useAuth();

  const [inspectionFormData, setInspectionFormData] = useState({
    inspection_title: '',
    inspection_date: new Date().toISOString().split('T')[0],
    site: '',
  });

  const [entryFormData, setEntryFormData] = useState({
    project: '',
    description: '',
    location: '',
    priority: 'medium' as 'low' | 'medium' | 'high' | 'critical',
    ncr: 'no' as 'yes' | 'no',
    closeout_date: '',
    status: 'open' as 'open' | 'in_progress' | 'completed' | 'closed',
    site_actions: '',
    responsibility: '',
    qc_remarks: '',
    site_remarks: '',
    photo_url: '',
  });

  useEffect(() => {
    loadInspections();
  }, []);

  useEffect(() => {
    if (selectedInspection) {
      loadEntries(selectedInspection.id);
    }
  }, [selectedInspection]);

  const loadInspections = async () => {
    try {
      const { data, error } = await supabase
        .from('site_inspections')
        .select('id, inspection_title, inspection_date, site, created_by, created_at')
        .order('inspection_date', { ascending: false });

      if (error) throw error;
      setInspections(data || []);
      if (data && data.length > 0 && !selectedInspection) {
        setSelectedInspection(data[0]);
      }
    } catch (error) {
      console.error('Error loading inspections:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadEntries = async (inspectionId: string) => {
    try {
      const { data, error } = await supabase
        .from('inspection_checklist_items')
        .select('*')
        .eq('inspection_id', inspectionId)
        .order('created_at', { ascending: true });

      if (error) throw error;

      const formattedEntries: InspectionEntry[] = (data || []).map((item, index) => ({
        id: item.id,
        s_no: index + 1,
        photo_url: item.photo_url,
        project: item.checkpoint || '',
        description: item.observation || '',
        location: item.requirement || '',
        priority: (item.remarks || 'medium') as any,
        ncr: item.status === 'non_conformance' ? 'yes' : 'no',
        closeout_date: null,
        status: item.status === 'conformance' ? 'completed' : item.status === 'non_conformance' ? 'open' : 'open',
        site_actions: item.remarks || null,
        responsibility: null,
        qc_remarks: null,
        site_remarks: null,
        inspection_id: item.inspection_id,
        created_at: item.created_at,
      }));

      setEntries(formattedEntries);
    } catch (error) {
      console.error('Error loading entries:', error);
    }
  };

  const handleCreateInspection = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data, error } = await supabase
        .from('site_inspections')
        .insert([{
          inspection_title: inspectionFormData.inspection_title,
          inspection_date: inspectionFormData.inspection_date,
          site: inspectionFormData.site,
          inspection_type: 'general',
          department: 'General',
          inspector_id: profile?.id || '',
          status: 'in_progress',
          created_by: profile?.id || '',
        }])
        .select()
        .single();

      if (error) throw error;

      resetInspectionForm();
      loadInspections();
      if (data) setSelectedInspection(data);
    } catch (error) {
      console.error('Error creating inspection:', error);
      alert('Error creating inspection');
    }
  };

  const handleSaveEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInspection) return;

    try {
      const entryData = {
        inspection_id: selectedInspection.id,
        checkpoint: entryFormData.project,
        observation: entryFormData.description,
        requirement: entryFormData.location,
        status: entryFormData.ncr === 'yes' ? 'non_conformance' : 'conformance',
        remarks: entryFormData.site_actions,
        photo_url: entryFormData.photo_url || null,
      };

      if (editingEntryId) {
        const { error } = await supabase
          .from('inspection_checklist_items')
          .update(entryData)
          .eq('id', editingEntryId);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('inspection_checklist_items')
          .insert([entryData]);

        if (error) throw error;
      }

      resetEntryForm();
      loadEntries(selectedInspection.id);
    } catch (error) {
      console.error('Error saving entry:', error);
      alert('Error saving entry');
    }
  };

  const handleEditEntry = (entry: InspectionEntry) => {
    setEntryFormData({
      project: entry.project,
      description: entry.description,
      location: entry.location,
      priority: entry.priority,
      ncr: entry.ncr,
      closeout_date: entry.closeout_date || '',
      status: entry.status,
      site_actions: entry.site_actions || '',
      responsibility: entry.responsibility || '',
      qc_remarks: entry.qc_remarks || '',
      site_remarks: entry.site_remarks || '',
      photo_url: entry.photo_url || '',
    });
    setEditingEntryId(entry.id);
    setShowEntryForm(true);
  };

  const handleDeleteEntry = async (id: string) => {
    if (!confirm('Are you sure you want to delete this entry?')) return;

    try {
      const { error } = await supabase
        .from('inspection_checklist_items')
        .delete()
        .eq('id', id);

      if (error) throw error;
      if (selectedInspection) loadEntries(selectedInspection.id);
    } catch (error) {
      console.error('Error deleting entry:', error);
      alert('Error deleting entry');
    }
  };

  const resetInspectionForm = () => {
    setInspectionFormData({
      inspection_title: '',
      inspection_date: new Date().toISOString().split('T')[0],
      site: '',
    });
    setShowInspectionForm(false);
  };

  const resetEntryForm = () => {
    setEntryFormData({
      project: '',
      description: '',
      location: '',
      priority: 'medium',
      ncr: 'no',
      closeout_date: '',
      status: 'open',
      site_actions: '',
      responsibility: '',
      qc_remarks: '',
      site_remarks: '',
      photo_url: '',
    });
    setEditingEntryId(null);
    setShowEntryForm(false);
  };

  const exportPDF = () => {
    if (!selectedInspection) return;

    const pdf = new PDFGenerator({
      companyName: 'Marina Facilities Management LLC',
      moduleName: 'Site Inspection',
      reportTitle: selectedInspection.inspection_title,
      reportSubtitle: `Date: ${formatDate(selectedInspection.inspection_date)} | Site: ${selectedInspection.site}`,
    });

    let yPos = pdf.addSection('Inspection Entries', 50);

    const tableData = entries.map((entry) => ({
      s_no: entry.s_no.toString(),
      project: entry.project,
      description: entry.description,
      location: entry.location,
      priority: entry.priority.toUpperCase(),
      ncr: entry.ncr.toUpperCase(),
      status: entry.status.replace('_', ' ').toUpperCase(),
      responsibility: entry.responsibility || 'N/A',
    }));

    pdf.addTable(
      [
        { header: 'S.No', dataKey: 's_no' },
        { header: 'Project', dataKey: 'project' },
        { header: 'Description', dataKey: 'description' },
        { header: 'Location', dataKey: 'location' },
        { header: 'Priority', dataKey: 'priority' },
        { header: 'NCR', dataKey: 'ncr' },
        { header: 'Status', dataKey: 'status' },
        { header: 'Responsibility', dataKey: 'responsibility' },
      ],
      tableData,
      yPos
    );

    pdf.save(`Site-Inspection-${selectedInspection.inspection_title.replace(/\s+/g, '-')}.pdf`);
  };

  if (loading) {
    return <div className="flex items-center justify-center h-full">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Site Inspections</h1>
          <p className="text-gray-600 mt-1">Manage site inspection records with detailed entries</p>
        </div>
        <div className="flex gap-3">
          {selectedInspection && (
            <>
              <button
                onClick={() => setShowEntryForm(true)}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
              >
                <Plus className="w-4 h-4" />
                Add Entry
              </button>
              <button
                onClick={exportPDF}
                className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                <Download className="w-4 h-4" />
                Download PDF
              </button>
            </>
          )}
          <button
            onClick={() => setShowInspectionForm(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" />
            New Inspection
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <h2 className="text-lg font-bold mb-4">Inspections</h2>
          <div className="space-y-2 max-h-[calc(100vh-300px)] overflow-y-auto">
            {inspections.map((inspection) => (
              <button
                key={inspection.id}
                onClick={() => setSelectedInspection(inspection)}
                className={`w-full text-left p-3 rounded-lg transition-colors ${
                  selectedInspection?.id === inspection.id
                    ? 'bg-blue-50 border-2 border-blue-500'
                    : 'bg-gray-50 hover:bg-gray-100 border-2 border-transparent'
                }`}
              >
                <div className="font-medium text-sm">{inspection.inspection_title}</div>
                <div className="text-xs text-gray-500 mt-1">
                  {formatDate(inspection.inspection_date)} | {inspection.site}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-3">
          {selectedInspection ? (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-4 bg-gray-50 border-b border-gray-200">
                <h2 className="text-xl font-bold">{selectedInspection.inspection_title}</h2>
                <p className="text-sm text-gray-600">
                  {formatDate(selectedInspection.inspection_date)} | {selectedInspection.site}
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">S.No</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Photo</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Project</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Location</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Priority</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">NCR</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {entries.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="px-4 py-8 text-center text-gray-500">
                          No entries found. Add your first entry to get started.
                        </td>
                      </tr>
                    ) : (
                      entries.map((entry) => (
                        <tr key={entry.id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 text-sm">{entry.s_no}</td>
                          <td className="px-4 py-3">
                            {entry.photo_url ? (
                              <img src={entry.photo_url} alt="Inspection" className="w-12 h-12 object-cover rounded" />
                            ) : (
                              <div className="w-12 h-12 bg-gray-100 rounded flex items-center justify-center">
                                <ImageIcon className="w-6 h-6 text-gray-400" />
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3 text-sm">{entry.project}</td>
                          <td className="px-4 py-3 text-sm">{entry.description}</td>
                          <td className="px-4 py-3 text-sm">{entry.location}</td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-1 text-xs rounded-full ${
                              entry.priority === 'critical' ? 'bg-red-100 text-red-700' :
                              entry.priority === 'high' ? 'bg-orange-100 text-orange-700' :
                              entry.priority === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                              'bg-blue-100 text-blue-700'
                            }`}>
                              {entry.priority}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-1 text-xs rounded-full ${
                              entry.ncr === 'yes' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
                            }`}>
                              {entry.ncr.toUpperCase()}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-1 text-xs rounded-full ${
                              entry.status === 'completed' ? 'bg-green-100 text-green-700' :
                              entry.status === 'in_progress' ? 'bg-blue-100 text-blue-700' :
                              entry.status === 'closed' ? 'bg-gray-100 text-gray-700' :
                              'bg-yellow-100 text-yellow-700'
                            }`}>
                              {entry.status.replace('_', ' ')}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => handleEditEntry(entry)}
                                className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                                title="Edit"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteEntry(entry.id)}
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
          ) : (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
              <p className="text-gray-500">Select an inspection to view entries or create a new one</p>
            </div>
          )}
        </div>
      </div>

      {showInspectionForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-xl font-bold">New Inspection</h2>
              <button onClick={resetInspectionForm} className="text-gray-500 hover:text-gray-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateInspection} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Inspection Title *</label>
                <input
                  type="text"
                  required
                  value={inspectionFormData.inspection_title}
                  onChange={(e) => setInspectionFormData({ ...inspectionFormData, inspection_title: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Inspection Date *</label>
                  <input
                    type="date"
                    required
                    value={inspectionFormData.inspection_date}
                    onChange={(e) => setInspectionFormData({ ...inspectionFormData, inspection_date: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Site *</label>
                  <input
                    type="text"
                    required
                    value={inspectionFormData.site}
                    onChange={(e) => setInspectionFormData({ ...inspectionFormData, site: e.target.value })}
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
                  Create Inspection
                </button>
                <button
                  type="button"
                  onClick={resetInspectionForm}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEntryForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-xl font-bold">{editingEntryId ? 'Edit Entry' : 'New Entry'}</h2>
              <button onClick={resetEntryForm} className="text-gray-500 hover:text-gray-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEntry} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Project *</label>
                  <input
                    type="text"
                    required
                    value={entryFormData.project}
                    onChange={(e) => setEntryFormData({ ...entryFormData, project: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Location *</label>
                  <input
                    type="text"
                    required
                    value={entryFormData.location}
                    onChange={(e) => setEntryFormData({ ...entryFormData, location: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description *</label>
                <textarea
                  required
                  rows={3}
                  value={entryFormData.description}
                  onChange={(e) => setEntryFormData({ ...entryFormData, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Priority *</label>
                  <select
                    required
                    value={entryFormData.priority}
                    onChange={(e) => setEntryFormData({ ...entryFormData, priority: e.target.value as any })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">NCR *</label>
                  <select
                    required
                    value={entryFormData.ncr}
                    onChange={(e) => setEntryFormData({ ...entryFormData, ncr: e.target.value as any })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="no">No</option>
                    <option value="yes">Yes</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Status *</label>
                  <select
                    required
                    value={entryFormData.status}
                    onChange={(e) => setEntryFormData({ ...entryFormData, status: e.target.value as any })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="open">Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Close-out Date</label>
                  <input
                    type="date"
                    value={entryFormData.closeout_date}
                    onChange={(e) => setEntryFormData({ ...entryFormData, closeout_date: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Responsibility</label>
                  <input
                    type="text"
                    value={entryFormData.responsibility}
                    onChange={(e) => setEntryFormData({ ...entryFormData, responsibility: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Site Actions</label>
                <textarea
                  rows={2}
                  value={entryFormData.site_actions}
                  onChange={(e) => setEntryFormData({ ...entryFormData, site_actions: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">QC Remarks</label>
                  <textarea
                    rows={2}
                    value={entryFormData.qc_remarks}
                    onChange={(e) => setEntryFormData({ ...entryFormData, qc_remarks: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Site Remarks</label>
                  <textarea
                    rows={2}
                    value={entryFormData.site_remarks}
                    onChange={(e) => setEntryFormData({ ...entryFormData, site_remarks: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Photo URL</label>
                <input
                  type="url"
                  value={entryFormData.photo_url}
                  onChange={(e) => setEntryFormData({ ...entryFormData, photo_url: e.target.value })}
                  placeholder="https://example.com/photo.jpg"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
                <p className="text-xs text-gray-500 mt-1">Enter image URL or leave blank</p>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  <Save className="w-4 h-4" />
                  {editingEntryId ? 'Update Entry' : 'Save Entry'}
                </button>
                <button
                  type="button"
                  onClick={resetEntryForm}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
